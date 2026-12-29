import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import type {
  CampaignBrief,
  CampaignRecord,
  SimulationSnapshot,
} from './src/types.ts';
import { getMLEngine, retrainMLEngine } from './server/ml/engine.ts';
import { runTrendScoutAgent } from './server/agents/trendScout.ts';
import { runInfluencerIntelAgent } from './server/agents/influencerIntel.ts';
import { runCampaignAuditorAgent } from './server/agents/campaignAuditor.ts';
import { orchestrateCampaignAnalysis } from './server/agents/orchestrator.ts';
import { computeSimulationDiff, optimizeCampaignBudget } from './server/services/optimizer.ts';
import { parseCampaignBriefWithAI, parseWhatIfInstruction } from './server/services/gemini.ts';
import {
  getCampaignById,
  getSettings,
  listCampaigns,
  updateSettings,
  upsertCampaign,
} from './server/store.ts';

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Boot ML engine once so the trained model artifact is loaded before requests arrive
const mlEngine = getMLEngine();

// Validation schemas
const CategoryEnum = z.enum([
  'Skincare & Beauty',
  'College Lifestyle',
  'Tech & Gadgets',
  'Fitness & Sports',
  'Travel & Outdoors',
  'Finance & Study',
]);

const PlatformEnum = z.enum(['Instagram Reels', 'YouTube Shorts', 'YouTube Long-form']);
const ObjectiveEnum = z.enum(['Balanced', 'Reach', 'Engagement', 'Cost Efficiency']);
const RiskEnum = z.enum(['Conservative', 'Balanced', 'Aggressive']);

const BriefSchema = z.object({
  title: z.string().min(2).max(160),
  rawPrompt: z.string().min(5).max(2500),
  productCategory: CategoryEnum,
  productName: z.string().min(2).max(120),
  targetAudience: z.string().min(2).max(300),
  ageRange: z.string().min(2).max(40),
  geography: z.string().min(2).max(160),
  objective: ObjectiveEnum,
  budgetInr: z.number().min(50000).max(100000000),
  preferredPlatforms: z.array(PlatformEnum).min(1),
  preferredCategories: z.array(CategoryEnum).min(1),
  relevantTopics: z.array(z.string().min(1).max(80)),
  brandSafetyConstraints: z.array(z.string().min(1).max(240)),
  riskTolerance: RiskEnum,
  assumptions: z.array(z.string().max(300)),
  missingInformation: z.array(z.string().max(300)),
  clarificationQuestions: z.array(z.string().max(300)),
  parserMode: z.enum(['gemini', 'deterministic']).default('deterministic'),
});

const WeightsSchema = z.object({
  predictedReach: z.number().min(0).max(1),
  engagementRate: z.number().min(0).max(1),
  audienceRelevance: z.number().min(0).max(1),
  trendAlignment: z.number().min(0).max(1),
  costEfficiency: z.number().min(0).max(1),
  auditSafety: z.number().min(0).max(1),
});

const SimulationParamsSchema = z.object({
  label: z.string().max(120).optional(),
  commandText: z.string().max(600).optional(),
  budgetInr: z.number().min(50000).max(100000000).optional(),
  objective: ObjectiveEnum.optional(),
  riskTolerance: RiskEnum.optional(),
  excludedCreatorIds: z.array(z.string().max(20)).optional(),
  forcedIncludeCreatorIds: z.array(z.string().max(20)).optional(),
  targetAudience: z.string().max(300).optional(),
  singleCreatorCapPct: z.number().min(15).max(80).optional(),
});

// ---- Health & Governance ----
app.get('/api/health', (_req: Request, res: Response) => {
  const evalReport = mlEngine.getEvaluation();
  res.json({
    status: 'ok',
    service: 'SpendWise AI API',
    modelLoaded: evalReport.temporalEvaluation.selectedModel,
    trainedAt: evalReport.trainedAt,
    creatorsIndexed: mlEngine.getCreators().length,
    postsIndexed: evalReport.datasetSummary.totalPosts,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// ---- Creators & Trends ----
app.get('/api/creators', (_req: Request, res: Response) => {
  const creators = mlEngine.getCreators();
  const enriched = creators.map((creator) => ({
    creator,
    prediction: mlEngine.predictForCreator(creator, true),
    audit: mlEngine.auditCreator(creator),
  }));
  res.json(enriched);
});

app.get('/api/creators/:id', (req: Request, res: Response) => {
  const creator = mlEngine.getCreatorById(String(req.params.id));
  if (!creator) {
    res.status(404).json({ error: 'Creator not found' });
    return;
  }
  const prediction = mlEngine.predictForCreator(creator, true);
  const audit = mlEngine.auditCreator(creator);
  const posts = mlEngine.getPostsForCreator(creator.creatorId).slice(-24);
  res.json({ creator, prediction, audit, posts });
});

app.get('/api/trends', (req: Request, res: Response) => {
  const catParam = typeof req.query.category === 'string' ? req.query.category : '';
  const cats = catParam && CategoryEnum.safeParse(catParam).success
    ? [catParam as z.infer<typeof CategoryEnum>]
    : ['Skincare & Beauty', 'College Lifestyle', 'Fitness & Sports', 'Tech & Gadgets', 'Travel & Outdoors', 'Finance & Study'] as const;
  res.json(mlEngine.forecastTrends([...cats], []));
});

// ---- Campaigns CRUD & Analysis ----
app.get('/api/campaigns', (_req: Request, res: Response) => {
  res.json(listCampaigns());
});

app.get('/api/campaigns/:id', (req: Request, res: Response) => {
  const campaign = getCampaignById(String(req.params.id));
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  res.json(campaign);
});

app.post('/api/campaigns/parse-brief', async (req: Request, res: Response) => {
  const schema = z.object({ prompt: z.string().min(8).max(2500) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a campaign goal description (at least 8 characters).' });
    return;
  }
  const brief = await parseCampaignBriefWithAI(parsed.data.prompt);
  res.json(brief);
});

app.post('/api/campaigns', async (req: Request, res: Response) => {
  const settings = getSettings();
  const bodySchema = z.object({
    prompt: z.string().min(8).max(2500).optional(),
    brief: BriefSchema.optional(),
    weights: WeightsSchema.optional(),
    singleCreatorCapPct: z.number().min(15).max(80).optional(),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success || (!parsed.data.prompt && !parsed.data.brief)) {
    res.status(400).json({ error: 'Provide either a natural-language prompt or a structured campaign brief.' });
    return;
  }

  const brief: CampaignBrief = parsed.data.brief
    ? parsed.data.brief
    : await parseCampaignBriefWithAI(parsed.data.prompt!);

  const run = orchestrateCampaignAnalysis(brief, {
    weights: parsed.data.weights,
    singleCreatorCapPct: parsed.data.singleCreatorCapPct ?? settings.defaultSingleCreatorCapPct,
  });

  const existing = listCampaigns();
  const nextSeq = existing.length + 1;
  const now = new Date().toISOString();
  const record: CampaignRecord = {
    id: `CMP-2027-${String(nextSeq).padStart(2, '0')}-${Math.floor(Math.random() * 90 + 10)}`,
    createdAt: now,
    updatedAt: now,
    status: 'Analyzed',
    brief,
    scoringWeights: run.scoringWeights,
    agents: run.agents,
    recommendations: run.recommendations,
    budgetPlan: run.budgetPlan,
    originalBudgetPlan: run.budgetPlan,
    originalRecommendations: run.recommendations,
    simulations: [],
  };

  upsertCampaign(record);
  res.status(201).json(record);
});

app.post('/api/campaigns/analyze', (req: Request, res: Response) => {
  const parsed = z
    .object({
      brief: BriefSchema,
      weights: WeightsSchema.optional(),
      singleCreatorCapPct: z.number().min(15).max(80).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid campaign brief payload.' });
    return;
  }

  const run = orchestrateCampaignAnalysis(parsed.data.brief, {
    weights: parsed.data.weights,
    singleCreatorCapPct: parsed.data.singleCreatorCapPct ?? getSettings().defaultSingleCreatorCapPct,
  });
  res.json(run);
});

app.patch('/api/campaigns/:id/brief', (req: Request, res: Response) => {
  const existing = getCampaignById(String(req.params.id));
  if (!existing) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  const parsed = z
    .object({
      brief: BriefSchema,
      weights: WeightsSchema.optional(),
      singleCreatorCapPct: z.number().min(15).max(80).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid brief update payload.' });
    return;
  }

  const run = orchestrateCampaignAnalysis(parsed.data.brief, {
    weights: parsed.data.weights,
    singleCreatorCapPct: parsed.data.singleCreatorCapPct ?? existing.budgetPlan.singleCreatorCapPct,
  });

  const updated: CampaignRecord = {
    ...existing,
    updatedAt: new Date().toISOString(),
    status: 'Analyzed',
    brief: parsed.data.brief,
    scoringWeights: run.scoringWeights,
    agents: run.agents,
    recommendations: run.recommendations,
    budgetPlan: run.budgetPlan,
    originalBudgetPlan: run.budgetPlan,
    originalRecommendations: run.recommendations,
    approval: undefined,
  };
  upsertCampaign(updated);
  res.json(updated);
});

// ---- Specialist Agents & Engines ----
app.post('/api/agents/trend-scout', (req: Request, res: Response) => {
  const parsed = BriefSchema.pick({
    productCategory: true,
    preferredCategories: true,
    relevantTopics: true,
    rawPrompt: true,
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid Trend Scout request.' });
    return;
  }
  res.json(runTrendScoutAgent(parsed.data));
});

app.post('/api/agents/influencer-intel', (req: Request, res: Response) => {
  const creatorIds = Array.isArray(req.body?.creatorIds)
    ? req.body.creatorIds.filter((x: unknown): x is string => typeof x === 'string')
    : undefined;
  const creators = creatorIds
    ? mlEngine.getCreators().filter((c) => creatorIds.includes(c.creatorId))
    : mlEngine.getCreators();
  res.json(runInfluencerIntelAgent(creators));
});

app.post('/api/agents/campaign-auditor', (req: Request, res: Response) => {
  const creatorIds = Array.isArray(req.body?.creatorIds)
    ? req.body.creatorIds.filter((x: unknown): x is string => typeof x === 'string')
    : undefined;
  const creators = creatorIds
    ? mlEngine.getCreators().filter((c) => creatorIds.includes(c.creatorId))
    : mlEngine.getCreators();
  res.json(runCampaignAuditorAgent(creators));
});

app.post('/api/recommendations', (req: Request, res: Response) => {
  const parsed = z
    .object({
      brief: BriefSchema,
      weights: WeightsSchema.optional(),
      excludedCreatorIds: z.array(z.string()).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recommendations request.' });
    return;
  }
  const run = orchestrateCampaignAnalysis(parsed.data.brief, {
    weights: parsed.data.weights,
    excludedCreatorIds: parsed.data.excludedCreatorIds,
  });
  res.json(run.recommendations);
});

app.post('/api/budget/optimize', (req: Request, res: Response) => {
  const parsed = z
    .object({
      campaignId: z.string(),
      totalBudgetInr: z.number().min(50000).max(100000000),
      objective: ObjectiveEnum.optional(),
      riskTolerance: RiskEnum.optional(),
      singleCreatorCapPct: z.number().min(15).max(80).optional(),
      excludedCreatorIds: z.array(z.string()).optional(),
      forcedIncludeCreatorIds: z.array(z.string()).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid optimization request.' });
    return;
  }
  const campaign = getCampaignById(parsed.data.campaignId);
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  const updatedBrief = {
    ...campaign.brief,
    budgetInr: parsed.data.totalBudgetInr,
    objective: parsed.data.objective ?? campaign.brief.objective,
    riskTolerance: parsed.data.riskTolerance ?? campaign.brief.riskTolerance,
  };
  const run = orchestrateCampaignAnalysis(updatedBrief, {
    excludedCreatorIds: parsed.data.excludedCreatorIds,
    forcedIncludeCreatorIds: parsed.data.forcedIncludeCreatorIds,
    singleCreatorCapPct: parsed.data.singleCreatorCapPct ?? campaign.budgetPlan.singleCreatorCapPct,
  });
  res.json(run.budgetPlan);
});

// ---- What-If Simulator ----
function applySimulation(
  campaign: CampaignRecord,
  params: z.infer<typeof SimulationParamsSchema>,
  commandLabel: string
): CampaignRecord {
  const simBrief: CampaignBrief = {
    ...campaign.brief,
    budgetInr: params.budgetInr ?? campaign.budgetPlan.totalBudgetInr,
    objective: params.objective ?? campaign.budgetPlan.objectiveUsed,
    riskTolerance: params.riskTolerance ?? campaign.budgetPlan.riskToleranceUsed,
    targetAudience: params.targetAudience ?? campaign.brief.targetAudience,
  };

  const singleCap = params.singleCreatorCapPct ?? campaign.budgetPlan.singleCreatorCapPct;
  const run = orchestrateCampaignAnalysis(simBrief, {
    excludedCreatorIds: params.excludedCreatorIds ?? [],
    forcedIncludeCreatorIds: params.forcedIncludeCreatorIds ?? [],
    singleCreatorCapPct: singleCap,
    objective: simBrief.objective,
    riskTolerance: simBrief.riskTolerance,
  });

  // Ensure forced includes are surfaced cleanly even if budget cap was tight
  const plan = optimizeCampaignBudget({
    recommendations: run.recommendations,
    totalBudgetInr: simBrief.budgetInr,
    objective: simBrief.objective,
    riskTolerance: simBrief.riskTolerance,
    singleCreatorCapPct: singleCap,
    forcedIncludeCreatorIds: params.forcedIncludeCreatorIds ?? [],
  });

  const diffVsOriginal = computeSimulationDiff(campaign.originalBudgetPlan, plan);

  const snapshot: SimulationSnapshot = {
    id: `SIM-${Date.now().toString(36).toUpperCase()}`,
    label: params.label || commandLabel.slice(0, 64),
    commandText: commandLabel,
    createdAt: new Date().toISOString(),
    parameters: {
      budgetInr: simBrief.budgetInr,
      objective: simBrief.objective,
      riskTolerance: simBrief.riskTolerance,
      excludedCreatorIds: params.excludedCreatorIds ?? [],
      forcedIncludeCreatorIds: params.forcedIncludeCreatorIds ?? [],
      targetAudience: simBrief.targetAudience,
      singleCreatorCapPct: singleCap,
    },
    plan,
    recommendations: run.recommendations,
    diffVsOriginal,
  };

  const updated: CampaignRecord = {
    ...campaign,
    updatedAt: new Date().toISOString(),
    status: 'Simulated',
    brief: simBrief,
    scoringWeights: run.scoringWeights,
    agents: run.agents,
    recommendations: run.recommendations,
    budgetPlan: plan,
    simulations: [snapshot, ...campaign.simulations].slice(0, 12),
    approval: undefined,
  };
  return upsertCampaign(updated);
}

app.post('/api/campaigns/:id/simulate', (req: Request, res: Response) => {
  const campaign = getCampaignById(String(req.params.id));
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  const parsed = SimulationParamsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid simulation parameters.' });
    return;
  }
  const updated = applySimulation(
    campaign,
    parsed.data,
    parsed.data.commandText || parsed.data.label || 'Manual parameter adjustment'
  );
  res.json(updated);
});

app.post('/api/campaigns/:id/simulate-nl', async (req: Request, res: Response) => {
  const campaign = getCampaignById(String(req.params.id));
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  const parsed = z.object({ instruction: z.string().min(3).max(600) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid simulation instruction.' });
    return;
  }

  const knownIds = mlEngine.getCreators().map((c) => c.creatorId);
  const intent = await parseWhatIfInstruction(
    parsed.data.instruction,
    campaign.budgetPlan.totalBudgetInr,
    knownIds
  );

  // Also capture explicit answer if the manager asked "Why not CR-xxx?"
  const whyMatch = parsed.data.instruction.match(/why\s+(?:not|was|wasn'?t)\s+(CR-\d{3})/i);
  if (whyMatch) {
    const cid = whyMatch[1].toUpperCase();
    const rec = campaign.recommendations.find((r) => r.creator.creatorId === cid);
    if (rec) {
      res.json({
        campaign,
        answerOnly: true,
        answerText: `${rec.creator.handleAlias} is currently ranked #${rec.rank} (${rec.status}, score ${rec.compositeScore}/100). ${
          rec.exclusionOrDowngradeReason ?? rec.tradeOffNote
        } Predicted views: ${rec.prediction.predictedViews.toLocaleString('en-IN')} (${rec.prediction.intervalLow.toLocaleString('en-IN')}–${rec.prediction.intervalHigh.toLocaleString('en-IN')}), Audit status: ${rec.audit.auditStatus} (score ${rec.audit.anomalyScore.toFixed(2)}).`,
      });
      return;
    }
  }

  const lastParams = campaign.simulations[0]?.parameters;
  const mergedExcluded = Array.from(
    new Set([...(lastParams?.excludedCreatorIds ?? []), ...intent.excludeCreatorIds])
  ).filter((id) => !intent.includeCreatorIds.includes(id));

  const mergedIncluded = Array.from(
    new Set([...(lastParams?.forcedIncludeCreatorIds ?? []), ...intent.includeCreatorIds])
  ).filter((id) => !intent.excludeCreatorIds.includes(id));

  const updated = applySimulation(
    campaign,
    {
      budgetInr: intent.budgetInr,
      objective: intent.objective,
      riskTolerance: intent.riskTolerance,
      singleCreatorCapPct: intent.singleCreatorCapPct,
      excludedCreatorIds: mergedExcluded,
      forcedIncludeCreatorIds: mergedIncluded,
      label: parsed.data.instruction.slice(0, 60),
    },
    parsed.data.instruction
  );

  res.json({
    campaign: updated,
    answerOnly: false,
    answerText: `${intent.explanation} ${updated.simulations[0]?.diffVsOriginal.summaryExplanation ?? ''}`,
  });
});

app.post('/api/campaigns/:id/reset', (req: Request, res: Response) => {
  const campaign = getCampaignById(String(req.params.id));
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  const restored: CampaignRecord = {
    ...campaign,
    updatedAt: new Date().toISOString(),
    status: 'Analyzed',
    budgetPlan: campaign.originalBudgetPlan,
    recommendations: campaign.originalRecommendations,
    approval: undefined,
  };
  upsertCampaign(restored);
  res.json(restored);
});

app.post('/api/campaigns/:id/approve', (req: Request, res: Response) => {
  const campaign = getCampaignById(String(req.params.id));
  if (!campaign) {
    res.status(404).json({ error: 'Campaign not found' });
    return;
  }
  const parsed = z
    .object({
      approvedBy: z.string().min(2).max(120),
      approvalNotes: z.string().max(1000).default(''),
      confirmedNoAutoOutreach: z.boolean().refine((v) => v === true, {
        message: 'Manager must confirm explicit approval without automated outreach.',
      }),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter approver name and confirm the review acknowledgement.' });
    return;
  }

  const approved: CampaignRecord = {
    ...campaign,
    updatedAt: new Date().toISOString(),
    status: 'Approved',
    approval: {
      approvedAt: new Date().toISOString(),
      approvedBy: parsed.data.approvedBy.trim(),
      approvalNotes: parsed.data.approvalNotes.trim(),
      snapshotBudgetInr: campaign.budgetPlan.allocatedInr,
      snapshotCreatorIds: campaign.budgetPlan.items.map((i) => i.creatorId),
    },
  };
  upsertCampaign(approved);
  res.json(approved);
});

// ---- Model Evaluation & Retraining ----
app.get('/api/models/evaluation', (_req: Request, res: Response) => {
  res.json(mlEngine.getEvaluation());
});

app.post('/api/models/retrain', (_req: Request, res: Response) => {
  const evalReport = retrainMLEngine();
  res.json(evalReport);
});

// ---- Settings ----
app.get('/api/settings', (_req: Request, res: Response) => {
  res.json(getSettings());
});

app.patch('/api/settings', (req: Request, res: Response) => {
  const parsed = z
    .object({
      organizationName: z.string().min(2).max(120).optional(),
      defaultBudgetInr: z.number().min(50000).max(100000000).optional(),
      defaultRiskTolerance: RiskEnum.optional(),
      defaultSingleCreatorCapPct: z.number().min(15).max(80).optional(),
      defaultWeights: WeightsSchema.optional(),
      anonymizeCreatorNames: z.boolean().optional(),
      showSimulatedBadges: z.boolean().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings update.' });
    return;
  }
  res.json(updateSettings(parsed.data));
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[SpendWise API Error]', err.message);
  res.status(500).json({ error: 'Unexpected server error while processing campaign request.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpendWise AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
