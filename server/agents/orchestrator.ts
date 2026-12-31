import type {
  AgentDisagreement,
  AgentSummaryBundle,
  BudgetPlan,
  CampaignBrief,
  CampaignObjective,
  CreatorRecommendation,
  RiskTolerance,
  ScoringWeights,
} from '../../src/types.ts';
import { getMLEngine } from '../ml/engine.ts';
import { runTrendScoutAgent } from './trendScout.ts';
import { runInfluencerIntelAgent } from './influencerIntel.ts';
import { runCampaignAuditorAgent } from './campaignAuditor.ts';
import { optimizeCampaignBudget } from '../services/optimizer.ts';

export function getObjectiveDefaultWeights(objective: CampaignObjective): ScoringWeights {
  switch (objective) {
    case 'Reach':
      return {
        predictedReach: 0.34,
        engagementRate: 0.12,
        audienceRelevance: 0.18,
        trendAlignment: 0.12,
        costEfficiency: 0.14,
        auditSafety: 0.1,
      };
    case 'Engagement':
      return {
        predictedReach: 0.12,
        engagementRate: 0.32,
        audienceRelevance: 0.2,
        trendAlignment: 0.12,
        costEfficiency: 0.1,
        auditSafety: 0.14,
      };
    case 'Cost Efficiency':
      return {
        predictedReach: 0.16,
        engagementRate: 0.14,
        audienceRelevance: 0.16,
        trendAlignment: 0.1,
        costEfficiency: 0.32,
        auditSafety: 0.12,
      };
    case 'Balanced':
    default:
      return {
        predictedReach: 0.22,
        engagementRate: 0.18,
        audienceRelevance: 0.2,
        trendAlignment: 0.12,
        costEfficiency: 0.14,
        auditSafety: 0.14,
      };
  }
}

export interface OrchestrationOptions {
  weights?: ScoringWeights;
  excludedCreatorIds?: string[];
  forcedIncludeCreatorIds?: string[];
  singleCreatorCapPct?: number;
  riskTolerance?: RiskTolerance;
  objective?: CampaignObjective;
}

export function orchestrateCampaignAnalysis(
  brief: CampaignBrief,
  options: OrchestrationOptions = {}
): {
  agents: AgentSummaryBundle;
  recommendations: CreatorRecommendation[];
  budgetPlan: BudgetPlan;
  scoringWeights: ScoringWeights;
} {
  const engine = getMLEngine();
  const creators = engine.getCreators();
  const objective = options.objective ?? brief.objective;
  const riskTolerance = options.riskTolerance ?? brief.riskTolerance;
  const scoringWeights = options.weights ?? getObjectiveDefaultWeights(objective);
  const excludedSet = new Set(options.excludedCreatorIds ?? []);
  const singleCap = options.singleCreatorCapPct ?? 30;

  // Execute all three specialist agents
  const trendResult = runTrendScoutAgent(brief);
  const intelResult = runInfluencerIntelAgent(creators);
  const auditResult = runCampaignAuditorAgent(creators);

  const predMap = new Map(intelResult.predictions.map((p) => [p.creatorId, p]));
  const auditMap = new Map(auditResult.findings.map((f) => [f.creatorId, f]));
  const trendScoreByTopic = new Map(trendResult.matchedTrends.map((t) => [t.topic, t.relevanceScore]));
  const allTrends = engine.forecastTrends([brief.productCategory, ...brief.preferredCategories], brief.relevantTopics);
  for (const t of allTrends) {
    if (!trendScoreByTopic.has(t.topic)) trendScoreByTopic.set(t.topic, t.relevanceScore);
  }

  const maxPredViews = Math.max(...intelResult.predictions.map((p) => p.predictedViews), 1);
  const maxPredEr = Math.max(...intelResult.predictions.map((p) => p.predictedEngagementRate), 0.01);

  const cpms = creators.map((c) => {
    const p = predMap.get(c.creatorId)!;
    return (c.estimatedFeeInr / Math.max(1, p.predictedViews)) * 1000;
  });
  const minCpm = Math.min(...cpms);
  const maxCpm = Math.max(...cpms);

  const targetMentionsCollege =
    brief.targetAudience.toLowerCase().includes('college') ||
    brief.targetAudience.toLowerCase().includes('student') ||
    brief.ageRange.includes('18');

  const rawScored: CreatorRecommendation[] = creators.map((creator) => {
    const prediction = predMap.get(creator.creatorId)!;
    const audit = auditMap.get(creator.creatorId)!;
    const estimatedCpm = Math.round((creator.estimatedFeeInr / Math.max(1, prediction.predictedViews)) * 1000);

    // Audience relevance based on category match, platform preference, and demographic alignment
    const primaryMatch = creator.category === brief.productCategory ? 42 : brief.preferredCategories.includes(creator.category) ? 32 : 12;
    const secondaryMatch =
      creator.secondaryCategory === brief.productCategory
        ? 18
        : brief.preferredCategories.includes(creator.secondaryCategory)
        ? 12
        : 4;
    const platMatch = brief.preferredPlatforms.includes(creator.platform) ? 14 : 6;
    const demoScore = targetMentionsCollege
      ? Math.round(creator.audienceCollegeShare * 26)
      : Math.round(18 + creator.audienceCollegeShare * 8);
    const audienceRelevanceScore = Math.min(99, Math.max(25, primaryMatch + secondaryMatch + platMatch + demoScore));

    // Trend alignment based on matched topics covered by creator
    const coveredScores = creator.topicsCovered.map((t) => trendScoreByTopic.get(t) ?? 40);
    const trendRelevanceScore = Math.min(
      99,
      Math.max(30, Math.round(coveredScores.reduce((a, b) => a + b, 0) / Math.max(1, coveredScores.length)))
    );

    const reachNorm = Math.round(Math.min(100, (prediction.predictedViews / maxPredViews) * 100));
    const erNorm = Math.round(Math.min(100, (prediction.predictedEngagementRate / maxPredEr) * 100));
    const costEffNorm = Math.round(
      Math.min(100, Math.max(15, ((maxCpm - estimatedCpm) / Math.max(1, maxCpm - minCpm)) * 100))
    );
    const riskMultiplier = riskTolerance === 'Conservative' ? 1.25 : riskTolerance === 'Aggressive' ? 0.7 : 1.0;
    const auditSafetyNorm = Math.round(Math.max(5, Math.min(100, (1 - Math.min(0.95, audit.anomalyScore * riskMultiplier)) * 100)));

    const totalWeight =
      scoringWeights.predictedReach +
      scoringWeights.engagementRate +
      scoringWeights.audienceRelevance +
      scoringWeights.trendAlignment +
      scoringWeights.costEfficiency +
      scoringWeights.auditSafety;

    const compositeScore = Number(
      (
        (reachNorm * scoringWeights.predictedReach +
          erNorm * scoringWeights.engagementRate +
          audienceRelevanceScore * scoringWeights.audienceRelevance +
          trendRelevanceScore * scoringWeights.trendAlignment +
          costEffNorm * scoringWeights.costEfficiency +
          auditSafetyNorm * scoringWeights.auditSafety) /
        Math.max(0.01, totalWeight)
      ).toFixed(1)
    );

    const scoreBreakdown = {
      predictedReach: reachNorm,
      engagementRate: erNorm,
      audienceRelevance: audienceRelevanceScore,
      trendAlignment: trendRelevanceScore,
      costEfficiency: costEffNorm,
      auditSafety: auditSafetyNorm,
    };

    const tradeOffNote =
      estimatedCpm > 1900
        ? `Premium fee (₹${estimatedCpm.toLocaleString('en-IN')} CPM) trades cost efficiency for audience scale.`
        : audit.auditStatus !== 'Clear'
        ? `Attractive reach/topic alignment offset by ${audit.auditStatus.toLowerCase()} anomaly signals (${audit.anomalyScore.toFixed(2)}).`
        : creator.audienceCollegeShare >= 0.78
        ? 'High student audience concentration with efficient cost per 1,000 predicted views.'
        : 'Balanced mid-tier performance with modest topic dilution.';

    return {
      creator,
      rank: 0,
      status: 'Alternative',
      compositeScore,
      audienceRelevanceScore,
      trendRelevanceScore,
      costEfficiencyScore: costEffNorm,
      estimatedCpm,
      prediction,
      audit,
      scoreBreakdown,
      explanation: `${creator.handleAlias} earns ${compositeScore}/100 under ${objective} weighting: ${prediction.predictedViews.toLocaleString('en-IN')} predicted views (${prediction.intervalLow.toLocaleString('en-IN')}–${prediction.intervalHigh.toLocaleString('en-IN')}), ${(prediction.predictedEngagementRate * 100).toFixed(1)}% expected ER, and ₹${estimatedCpm.toLocaleString('en-IN')} CPM.`,
      tradeOffNote,
    };
  });

  rawScored.sort((a, b) => b.compositeScore - a.compositeScore);

  const tagged: CreatorRecommendation[] = rawScored.map((rec) => {
    let status: CreatorRecommendation['status'] = 'Alternative';
    let exclusionOrDowngradeReason: string | undefined;

    if (excludedSet.has(rec.creator.creatorId)) {
      status = 'Excluded';
      exclusionOrDowngradeReason = 'Manually excluded during campaign planning or what-if simulation.';
    } else if (
      rec.audit.auditStatus === 'Verification Required' ||
      (riskTolerance === 'Conservative' && rec.audit.auditStatus === 'Review Suggested')
    ) {
      status = 'Downgraded';
      exclusionOrDowngradeReason = `Downgraded by Campaign Auditor: ${rec.audit.riskIndicators[0] ?? 'Elevated anomaly score requires manual verification.'}`;
    } else if (rec.audienceRelevanceScore < 52) {
      status = 'Downgraded';
      exclusionOrDowngradeReason = `Low audience relevance (${rec.audienceRelevanceScore}/100) for ${brief.productCategory} targeting ${brief.ageRange}.`;
    }

    return {
      ...rec,
      status,
      exclusionOrDowngradeReason,
    };
  });

  // Promote top 8 clean, relevant creators to Recommended
  let recommendedCount = 0;
  for (const rec of tagged) {
    if (rec.status === 'Alternative' && rec.audienceRelevanceScore >= 58 && recommendedCount < 8) {
      rec.status = 'Recommended';
      recommendedCount++;
    }
  }

  const tierOrder: Record<CreatorRecommendation['status'], number> = {
    Recommended: 0,
    Alternative: 1,
    Downgraded: 2,
    Excluded: 3,
  };

  const recommendations = tagged
    .sort((a, b) => tierOrder[a.status] - tierOrder[b.status] || b.compositeScore - a.compositeScore)
    .map((rec, idx) => ({
      ...rec,
      rank: idx + 1,
    }));

  // Optimize budget allocation using the real recommendation set
  const budgetPlan = optimizeCampaignBudget({
    recommendations,
    totalBudgetInr: brief.budgetInr,
    objective,
    riskTolerance,
    singleCreatorCapPct: singleCap,
    forcedIncludeCreatorIds: options.forcedIncludeCreatorIds,
  });

  // Explicitly detect & document inter-agent disagreements
  const disagreements: AgentDisagreement[] = [];
  const bestCleanAlt = recommendations.find(
    (r) => r.status === 'Recommended' && r.audit.auditStatus === 'Clear'
  );

  for (const rec of recommendations) {
    const highTrend = rec.trendRelevanceScore >= 68;
    const solidViews = rec.prediction.predictedViews >= 95000;
    const auditIssue = rec.audit.auditStatus !== 'Clear';

    if (auditIssue && (highTrend || solidViews)) {
      disagreements.push({
        id: `dis-${rec.creator.creatorId}`,
        creatorId: rec.creator.creatorId,
        topicOrContext: rec.creator.topicsCovered[0] ?? rec.creator.category,
        trendScoutView: `Favorable niche alignment (${rec.trendRelevanceScore}/100) covering active topics such as "${rec.creator.topicsCovered[0]}".`,
        influencerIntelView: `Predicts ${rec.prediction.predictedViews.toLocaleString('en-IN')} views (80% range ${rec.prediction.intervalLow.toLocaleString('en-IN')}–${rec.prediction.intervalHigh.toLocaleString('en-IN')}) with ${(rec.prediction.predictedEngagementRate * 100).toFixed(1)}% expected engagement.`,
        campaignAuditorView: `${rec.audit.auditStatus} (score ${rec.audit.anomalyScore.toFixed(2)}): ${rec.audit.riskIndicators[0] ?? rec.audit.explanation}`,
        resolution:
          rec.audit.auditStatus === 'Verification Required'
            ? `Downgraded pending manual Insights verification. Capital redirected toward ${bestCleanAlt?.creator.creatorId ?? 'verified alternatives'} to protect campaign reliability.`
            : `Included only if budget allows under capped exposure while requesting recent organic post metrics.`,
        actionTaken:
          rec.audit.auditStatus === 'Verification Required'
            ? 'Downgraded'
            : riskTolerance === 'Conservative'
            ? 'Alternative Chosen'
            : 'Flagged for Review',
        alternativeCreatorId: bestCleanAlt?.creator.creatorId,
      });
    } else if (rec.creator.followers >= 900000 && rec.estimatedCpm > 1800) {
      disagreements.push({
        id: `dis-scale-${rec.creator.creatorId}`,
        creatorId: rec.creator.creatorId,
        topicOrContext: 'Follower Scale vs Efficiency Trade-off',
        trendScoutView: `Category fit is moderate (${rec.trendRelevanceScore}/100) with broad mainstream reach.`,
        influencerIntelView: `Headline audience is ${(rec.creator.followers / 100000).toFixed(1)}L followers, yet predicted organic views are ${rec.prediction.predictedViews.toLocaleString('en-IN')} (${(rec.prediction.predictedEngagementRate * 100).toFixed(1)}% ER).`,
        campaignAuditorView: `Metrics are statistically ${rec.audit.auditStatus.toLowerCase()} (data quality ${rec.audit.dataQualityScore}/100); risk is economic rather than metric irregularity.`,
        resolution: `Deprioritized relative to mid-tier student-focused creators because estimated CPM (₹${rec.estimatedCpm.toLocaleString('en-IN')}) leaves less reach per rupee than ${bestCleanAlt?.creator.creatorId ?? 'shortlisted creators'}.`,
        actionTaken: 'Alternative Chosen',
        alternativeCreatorId: bestCleanAlt?.creator.creatorId,
      });
    }
  }

  const orchestratorSynthesis = `Orchestrator executed Trend Scout (${trendResult.matchedTrends.length} matched topics), Influencer Intel (GBM predictions for ${creators.length} creators), and Campaign Auditor (${auditResult.verificationCount} verification flags). Resolved ${disagreements.length} inter-agent trade-off${disagreements.length === 1 ? '' : 's'} and selected ${budgetPlan.items.length} creators totaling ₹${budgetPlan.allocatedInr.toLocaleString('en-IN')} (${budgetPlan.utilizationPct}% of budget) for ${budgetPlan.totalPredictedViews.toLocaleString('en-IN')} predicted views.`;

  const agents: AgentSummaryBundle = {
    executedAt: new Date().toISOString(),
    trendScout: {
      status: 'completed',
      method: trendResult.method,
      matchedTrends: trendResult.matchedTrends,
      summary: trendResult.summary,
    },
    influencerIntel: {
      status: 'completed',
      modelName: intelResult.modelName,
      evaluatedCount: creators.length,
      avgPredictedLiftPct: intelResult.avgPredictedLiftPct,
      summary: intelResult.summary,
    },
    campaignAuditor: {
      status: 'completed',
      clearCount: auditResult.clearCount,
      reviewCount: auditResult.reviewCount,
      verificationCount: auditResult.verificationCount,
      summary: auditResult.summary,
    },
    disagreements: disagreements.slice(0, 5),
    orchestratorSynthesis,
  };

  return {
    agents,
    recommendations,
    budgetPlan,
    scoringWeights,
  };
}
