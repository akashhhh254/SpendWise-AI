import { GoogleGenAI } from '@google/genai';
import type {
  CampaignBrief,
  CampaignObjective,
  ContentCategory,
  Platform,
  RiskTolerance,
} from '../../src/types.ts';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Gemini request timed out')), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function extractBudgetInr(text: string): number {
  const clean = text.replace(/,/g, '');
  const lakhMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/i);
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);
  const croreMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:crore|cr)\b/i);
  if (croreMatch) return Math.round(parseFloat(croreMatch[1]) * 10000000);
  const inrMatch = clean.match(/(?:₹|rs\.?|inr)\s*(\d{4,9})/i);
  if (inrMatch) return parseInt(inrMatch[1], 10);
  const numMatch = clean.match(/\b(\d{5,8})\b/);
  if (numMatch) return parseInt(numMatch[1], 10);
  return 1000000;
}

function inferCategory(text: string): ContentCategory {
  const t = text.toLowerCase();
  if (/sunscreen|spf|skincare|beauty|serum|moisturizer|cosmetic|grooming/.test(t)) return 'Skincare & Beauty';
  if (/fitness|gym|run|protein|sport|workout|athleisure/.test(t)) return 'Fitness & Sports';
  if (/tech|laptop|phone|gadget|app|software|earbuds|ai tool/.test(t)) return 'Tech & Gadgets';
  if (/travel|trek|backpack|hotel|trip|outdoor|bike/.test(t)) return 'Travel & Outdoors';
  if (/finance|invest|budget|study|exam|placement|credit|bank/.test(t)) return 'Finance & Study';
  return 'College Lifestyle';
}

function deterministicParseBrief(rawPrompt: string): CampaignBrief {
  const lower = rawPrompt.toLowerCase();
  const productCategory = inferCategory(rawPrompt);
  const budgetInr = Math.max(100000, extractBudgetInr(rawPrompt));

  let objective: CampaignObjective = 'Balanced';
  if (/maximum reach|awareness|max reach|impression/.test(lower) && !/engagement/.test(lower)) {
    objective = 'Reach';
  } else if (/engagement|comments|saves|community|interactive/.test(lower) && !/reach/.test(lower)) {
    objective = 'Engagement';
  } else if (/cost|efficient|cpm|low budget|roi/.test(lower)) {
    objective = 'Cost Efficiency';
  }

  const preferredPlatforms: Platform[] = [];
  if (/instagram|reel/.test(lower)) preferredPlatforms.push('Instagram Reels');
  if (/youtube short|shorts/.test(lower)) preferredPlatforms.push('YouTube Shorts');
  if (/youtube long|long-form|vlog|deep review/.test(lower)) preferredPlatforms.push('YouTube Long-form');
  if (preferredPlatforms.length === 0) {
    preferredPlatforms.push('Instagram Reels', 'YouTube Shorts', 'YouTube Long-form');
  }

  const preferredCategories: ContentCategory[] = [productCategory];
  if (/college|student|campus|hostel|university/.test(lower) && !preferredCategories.includes('College Lifestyle')) {
    preferredCategories.push('College Lifestyle');
  }
  if (/outdoor|sweat|run|gym|sport/.test(lower) && !preferredCategories.includes('Fitness & Sports')) {
    preferredCategories.push('Fitness & Sports');
  }
  if (productCategory === 'Skincare & Beauty' && !preferredCategories.includes('Travel & Outdoors')) {
    preferredCategories.push('Travel & Outdoors');
  }

  const ageMatch = rawPrompt.match(/(\d{2}\s*[–-]\s*\d{2})/);
  const ageRange = ageMatch ? ageMatch[1].replace(/\s+/g, '') : '18–25';
  const geography = /india|indian|pan-india/.test(lower)
    ? 'India (Metro & Tier-2 Campus Hubs)'
    : /mumbai|delhi|bengaluru|pune|hyderabad|guwahati|chennai/.test(lower)
    ? 'Selected Indian Metro Hubs'
    : 'India';

  const relevantTopics: string[] = [];
  if (productCategory === 'Skincare & Beauty') {
    relevantTopics.push('No White Cast SPF', 'Hostel Skincare', 'Sweat-Resistant Sunscreen', 'Mineral Sunscreen', 'Budget Beauty Finds');
  } else if (productCategory === 'Tech & Gadgets') {
    relevantTopics.push('Budget Student Tech', 'AI Study Workflows', 'Campus Morning Routine');
  } else if (productCategory === 'Fitness & Sports') {
    relevantTopics.push('Sweat-Resistant Sunscreen', 'Gym Bag Essentials', 'Outdoor Fest Prep');
  } else {
    relevantTopics.push('Campus Morning Routine', 'Budget Beauty Finds', 'Outdoor Fest Prep');
  }

  const productName =
    /sunscreen|spf/.test(lower)
      ? 'Daily Lightweight Sunscreen (SPF 50)'
      : productCategory === 'Tech & Gadgets'
      ? 'Student Productivity Product Launch'
      : productCategory === 'Fitness & Sports'
      ? 'Active Performance Launch'
      : `${productCategory} Campaign`;

  const title =
    /sunscreen|spf/.test(lower)
      ? 'India College Sunscreen Launch'
      : `${productCategory} Creator Campaign`;

  const missingInformation: string[] = [];
  if (!/timeline|week|month|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/.test(lower)) {
    missingInformation.push('Exact campaign flight dates (defaults to 6-week launch window starting Jan 2027).');
  }
  if (!/deliverable|reel|short|video/.test(lower)) {
    missingInformation.push('Mandatory deliverable counts per creator (assumed 1 primary sponsored video per fee).');
  }
  if (!/exclude|no alcohol|no betting|safety/.test(lower)) {
    missingInformation.push('Explicit brand-safety exclusions (standard verification threshold applied).');
  }

  return {
    title,
    rawPrompt,
    productCategory,
    productName,
    targetAudience: /college|student/.test(lower)
      ? 'College students & young adults active on short-form video'
      : 'Core digital-first audience matching product category',
    ageRange,
    geography,
    objective,
    budgetInr,
    preferredPlatforms,
    preferredCategories,
    relevantTopics,
    brandSafetyConstraints: [
      'No unverified engagement spikes without Insights review',
      'Mandatory paid-partnership disclosure compliance',
      'Clean category alignment without misleading efficacy claims',
    ],
    riskTolerance: 'Balanced',
    assumptions: [
      'Creator fee quotes represent simulated INR rate-card estimates.',
      'One primary sponsored deliverable per creator included in budget optimization.',
      '30% single-creator budget cap applied for diversification.',
    ],
    missingInformation,
    clarificationQuestions: [
      'Should the launch prioritize metro Tier-1 campuses or include regional Hindi/Tier-2 creators?',
      'Do you require a minimum number of YouTube Long-form reviews alongside Reels/Shorts?',
    ],
    parserMode: 'deterministic',
  };
}

export async function parseCampaignBriefWithAI(rawPrompt: string): Promise<CampaignBrief> {
  const baseline = deterministicParseBrief(rawPrompt);
  const ai = getClient();
  if (!ai) {
    return baseline;
  }

  try {
    const interaction = await withTimeout(
      ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Extract a structured creator marketing campaign brief from the user prompt. Do not invent historical metrics or claim creators were contacted. Output strictly valid JSON matching the requested schema.',
        input: rawPrompt,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            productName: { type: 'string' },
            productCategory: {
              type: 'string',
              enum: [
                'Skincare & Beauty',
                'College Lifestyle',
                'Tech & Gadgets',
                'Fitness & Sports',
                'Travel & Outdoors',
                'Finance & Study',
              ],
            },
            targetAudience: { type: 'string' },
            ageRange: { type: 'string' },
            geography: { type: 'string' },
            objective: {
              type: 'string',
              enum: ['Balanced', 'Reach', 'Engagement', 'Cost Efficiency'],
            },
            budgetInr: { type: 'number' },
            preferredCategories: {
              type: 'array',
              items: { type: 'string' },
            },
            relevantTopics: {
              type: 'array',
              items: { type: 'string' },
            },
            brandSafetyConstraints: {
              type: 'array',
              items: { type: 'string' },
            },
            assumptions: {
              type: 'array',
              items: { type: 'string' },
            },
            missingInformation: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['title', 'productCategory', 'targetAudience', 'objective', 'budgetInr'],
        },
        },
      }),
      8000
    );

    const text = interaction.output_text?.trim();
    if (!text) return baseline;
    const parsed = JSON.parse(text) as Partial<CampaignBrief>;

    const validCategories: ContentCategory[] = [
      'Skincare & Beauty',
      'College Lifestyle',
      'Tech & Gadgets',
      'Fitness & Sports',
      'Travel & Outdoors',
      'Finance & Study',
    ];
    const safePreferred = (parsed.preferredCategories ?? []).filter((c): c is ContentCategory =>
      validCategories.includes(c as ContentCategory)
    );

    return {
      ...baseline,
      title: parsed.title || baseline.title,
      productName: parsed.productName || baseline.productName,
      productCategory: validCategories.includes(parsed.productCategory as ContentCategory)
        ? (parsed.productCategory as ContentCategory)
        : baseline.productCategory,
      targetAudience: parsed.targetAudience || baseline.targetAudience,
      ageRange: parsed.ageRange || baseline.ageRange,
      geography: parsed.geography || baseline.geography,
      objective: (['Balanced', 'Reach', 'Engagement', 'Cost Efficiency'].includes(parsed.objective as string)
        ? parsed.objective
        : baseline.objective) as CampaignObjective,
      budgetInr:
        typeof parsed.budgetInr === 'number' && parsed.budgetInr >= 100000
          ? Math.round(parsed.budgetInr)
          : baseline.budgetInr,
      preferredCategories: safePreferred.length > 0 ? safePreferred : baseline.preferredCategories,
      relevantTopics:
        parsed.relevantTopics && parsed.relevantTopics.length > 0
          ? parsed.relevantTopics.slice(0, 6)
          : baseline.relevantTopics,
      brandSafetyConstraints:
        parsed.brandSafetyConstraints && parsed.brandSafetyConstraints.length > 0
          ? parsed.brandSafetyConstraints
          : baseline.brandSafetyConstraints,
      assumptions:
        parsed.assumptions && parsed.assumptions.length > 0
          ? parsed.assumptions
          : baseline.assumptions,
      missingInformation:
        parsed.missingInformation && parsed.missingInformation.length > 0
          ? parsed.missingInformation
          : baseline.missingInformation,
      parserMode: 'gemini',
    };
  } catch {
    return baseline;
  }
}

export interface ParsedSimulationCommand {
  budgetInr?: number;
  objective?: CampaignObjective;
  riskTolerance?: RiskTolerance;
  excludeCreatorIds: string[];
  includeCreatorIds: string[];
  singleCreatorCapPct?: number;
  explanation: string;
}

export async function parseWhatIfInstruction(
  commandText: string,
  currentBudgetInr: number,
  knownCreatorIds: string[]
): Promise<ParsedSimulationCommand> {
  const lower = commandText.toLowerCase();
  const excludeCreatorIds: string[] = [];
  const includeCreatorIds: string[] = [];
  let budgetInr: number | undefined;
  let objective: CampaignObjective | undefined;
  let riskTolerance: RiskTolerance | undefined;
  let singleCreatorCapPct: number | undefined;

  if (/reduce|cut|lower|decrease|set|budget to|increase|raise|bump/.test(lower) && /\d/.test(lower)) {
    const candidate = extractBudgetInr(commandText);
    if (candidate >= 100000 && candidate <= 50000000) {
      budgetInr = candidate;
    }
  } else if (/reduce budget/.test(lower)) {
    budgetInr = Math.max(200000, Math.round(currentBudgetInr * 0.7));
  } else if (/increase budget/.test(lower)) {
    budgetInr = Math.round(currentBudgetInr * 1.25);
  }

  if (/focus.*engagement|more engagement|engagement over reach|prioritize engagement/.test(lower)) {
    objective = 'Engagement';
  } else if (/focus.*reach|more reach|maximize reach|max reach/.test(lower)) {
    objective = 'Reach';
  } else if (/cost effic|lowest cpm|cheaper|efficiency/.test(lower)) {
    objective = 'Cost Efficiency';
  } else if (/balanced/.test(lower)) {
    objective = 'Balanced';
  }

  if (/conservative|lower risk|reduce risk|strict audit|safer/.test(lower)) {
    riskTolerance = 'Conservative';
  } else if (/aggressive|higher risk|increase risk|allow review/.test(lower)) {
    riskTolerance = 'Aggressive';
  } else if (/balanced risk/.test(lower)) {
    riskTolerance = 'Balanced';
  }

  const capMatch = lower.match(/(\d{2})\s*%\s*cap/);
  if (capMatch) {
    singleCreatorCapPct = Math.min(60, Math.max(15, parseInt(capMatch[1], 10)));
  }

  const mentionedIds = commandText.match(/CR-\d{3}/gi)?.map((x) => x.toUpperCase()).filter((id) => knownCreatorIds.includes(id)) ?? [];

  if (/replace\s+(CR-\d{3})\s+with\s+(CR-\d{3})/i.test(commandText)) {
    const m = commandText.match(/replace\s+(CR-\d{3})\s+with\s+(CR-\d{3})/i);
    if (m) {
      const ex = m[1].toUpperCase();
      const inc = m[2].toUpperCase();
      if (knownCreatorIds.includes(ex)) excludeCreatorIds.push(ex);
      if (knownCreatorIds.includes(inc)) includeCreatorIds.push(inc);
    }
  } else if (/exclude|remove|drop|skip|without/.test(lower)) {
    excludeCreatorIds.push(...mentionedIds);
  } else if (/include|add|prefer|force/.test(lower)) {
    includeCreatorIds.push(...mentionedIds);
  }

  // Deterministic check for "Why not Creator X" questions
  const isWhyQuestion = /why not|why was|why wasn't/i.test(lower);
  const explanation = isWhyQuestion
    ? `Recalculating context for "${commandText}" using exact Influencer Intel predictions and Campaign Auditor risk signals.`
    : `Applied simulation controls from "${commandText}" and recalculated allocation with the trained ML model.`;

  const ai = getClient();
  if (!ai) {
    return { budgetInr, objective, riskTolerance, excludeCreatorIds, includeCreatorIds, singleCreatorCapPct, explanation };
  }

  // Optional Gemini refinement strictly for ambiguous natural language
  if (budgetInr === undefined && objective === undefined && riskTolerance === undefined && excludeCreatorIds.length === 0 && includeCreatorIds.length === 0 && !isWhyQuestion) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            'Convert a campaign manager instruction into structured simulation parameter updates. Only use known creator IDs provided. Never invent numbers.',
          input: `Known creators: ${knownCreatorIds.join(', ')}. Current budget INR: ${currentBudgetInr}. Instruction: ${commandText}`,
          generation_config: { thinking_level: 'minimal' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                budgetInr: { type: 'number' },
                objective: { type: 'string', enum: ['Balanced', 'Reach', 'Engagement', 'Cost Efficiency'] },
                riskTolerance: { type: 'string', enum: ['Conservative', 'Balanced', 'Aggressive'] },
                excludeCreatorIds: { type: 'array', items: { type: 'string' } },
                includeCreatorIds: { type: 'array', items: { type: 'string' } },
                explanation: { type: 'string' },
              },
            },
          },
        }),
        8000
      );
      const text = interaction.output_text?.trim();
      if (text) {
        const parsed = JSON.parse(text) as Partial<ParsedSimulationCommand>;
        return {
          budgetInr: parsed.budgetInr && parsed.budgetInr >= 100000 ? Math.round(parsed.budgetInr) : budgetInr,
          objective: parsed.objective ?? objective,
          riskTolerance: parsed.riskTolerance ?? riskTolerance,
          excludeCreatorIds: (parsed.excludeCreatorIds ?? []).filter((id) => knownCreatorIds.includes(id)),
          includeCreatorIds: (parsed.includeCreatorIds ?? []).filter((id) => knownCreatorIds.includes(id)),
          singleCreatorCapPct,
          explanation: parsed.explanation || explanation,
        };
      }
    } catch {
      // fall through cleanly to deterministic result
    }
  }

  return { budgetInr, objective, riskTolerance, excludeCreatorIds, includeCreatorIds, singleCreatorCapPct, explanation };
}
