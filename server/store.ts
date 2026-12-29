import fs from 'node:fs';
import path from 'node:path';
import type { CampaignBrief, CampaignRecord, PlatformSettings } from '../src/types.ts';
import { getObjectiveDefaultWeights, orchestrateCampaignAnalysis } from './agents/orchestrator.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

interface StoreData {
  campaigns: CampaignRecord[];
  settings: PlatformSettings;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  organizationName: 'Northstar Consumer Labs',
  currency: 'INR',
  defaultBudgetInr: 1000000,
  defaultRiskTolerance: 'Balanced',
  defaultSingleCreatorCapPct: 30,
  defaultWeights: getObjectiveDefaultWeights('Balanced'),
  anonymizeCreatorNames: true,
  showSimulatedBadges: true,
};

function createSeedCampaigns(): CampaignRecord[] {
  const now = new Date().toISOString();

  const sunscreenBrief: CampaignBrief = {
    title: 'India College Sunscreen Launch',
    rawPrompt:
      'We are launching a sunscreen product for college students in India. Our total marketing budget is ₹10,00,000. We want maximum reach and engagement, especially among college students aged 18–25.',
    productCategory: 'Skincare & Beauty',
    productName: 'HydroShield Daily Gel SPF 50',
    targetAudience: 'College students & hostel residents active on short-form video',
    ageRange: '18–25',
    geography: 'India (Metro & Tier-2 Campus Hubs)',
    objective: 'Balanced',
    budgetInr: 1000000,
    preferredPlatforms: ['Instagram Reels', 'YouTube Shorts', 'YouTube Long-form'],
    preferredCategories: ['Skincare & Beauty', 'College Lifestyle', 'Fitness & Sports'],
    relevantTopics: ['No White Cast SPF', 'Hostel Skincare', 'Sweat-Resistant Sunscreen', 'Mineral Sunscreen', 'Budget Beauty Finds'],
    brandSafetyConstraints: [
      'No unverified engagement spikes without native Insights screenshots',
      'Mandatory paid-partnership disclosure compliance (ASCI guidelines)',
      'Clear non-medical skincare claim boundaries',
    ],
    riskTolerance: 'Balanced',
    assumptions: [
      'Creator fee quotes represent simulated INR rate-card benchmarks.',
      'One primary sponsored deliverable per selected creator included per fee.',
      '30% single-creator spend cap enforces portfolio diversification.',
    ],
    missingInformation: [
      'Exact launch flight window (assumed 6 weeks starting Jan 2027).',
      'Preferred regional language mix beyond English/Hindi.',
    ],
    clarificationQuestions: [
      'Should regional Tier-2 campus creators receive higher weight than metro creators?',
      'Do you require UV-camera demonstration guidelines in every creator brief?',
    ],
    parserMode: 'deterministic',
  };

  const sunscreenRun = orchestrateCampaignAnalysis(sunscreenBrief, {
    singleCreatorCapPct: 30,
  });

  const studyTechBrief: CampaignBrief = {
    title: 'Campus Productivity App Sprint',
    rawPrompt:
      'Promote our AI study planner app to engineering and design undergraduates across India with a ₹6,00,000 budget, focusing on strong engagement and low cost per 1,000 views.',
    productCategory: 'Tech & Gadgets',
    productName: 'NotesFlow Student Edition',
    targetAudience: 'Engineering, commerce, and design undergraduates preparing for exams',
    ageRange: '18–24',
    geography: 'Bengaluru, Pune, Hyderabad, Guwahati & Delhi NCR',
    objective: 'Cost Efficiency',
    budgetInr: 600000,
    preferredPlatforms: ['YouTube Shorts', 'Instagram Reels', 'YouTube Long-form'],
    preferredCategories: ['Tech & Gadgets', 'Finance & Study', 'College Lifestyle'],
    relevantTopics: ['AI Study Workflows', 'Budget Student Tech', 'Student Money Hacks', 'Campus Morning Routine'],
    brandSafetyConstraints: [
      'Avoid academic dishonesty framing; focus on revision planning',
      'Exclude accounts requiring manual metric verification',
    ],
    riskTolerance: 'Conservative',
    assumptions: [
      'App installs are tracked externally via UTM links post-approval.',
      'Estimated creator prices reflect simulated INR rate cards.',
    ],
    missingInformation: [
      'Android vs iOS target split for landing-page conversion tracking.',
    ],
    clarificationQuestions: [
      'Should YouTube Long-form integrations be prioritized for walkthrough depth?',
    ],
    parserMode: 'deterministic',
  };

  const studyTechRun = orchestrateCampaignAnalysis(studyTechBrief, {
    singleCreatorCapPct: 32,
  });

  return [
    {
      id: 'CMP-2027-01',
      createdAt: now,
      updatedAt: now,
      status: 'Analyzed',
      brief: sunscreenBrief,
      scoringWeights: sunscreenRun.scoringWeights,
      agents: sunscreenRun.agents,
      recommendations: sunscreenRun.recommendations,
      budgetPlan: sunscreenRun.budgetPlan,
      originalBudgetPlan: sunscreenRun.budgetPlan,
      originalRecommendations: sunscreenRun.recommendations,
      simulations: [],
    },
    {
      id: 'CMP-2027-02',
      createdAt: now,
      updatedAt: now,
      status: 'Analyzed',
      brief: studyTechBrief,
      scoringWeights: studyTechRun.scoringWeights,
      agents: studyTechRun.agents,
      recommendations: studyTechRun.recommendations,
      budgetPlan: studyTechRun.budgetPlan,
      originalBudgetPlan: studyTechRun.budgetPlan,
      originalRecommendations: studyTechRun.recommendations,
      simulations: [],
    },
  ];
}

let cachedStore: StoreData | null = null;

function ensureStore(): StoreData {
  if (cachedStore) return cachedStore;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(STORE_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as StoreData;
      if (Array.isArray(parsed.campaigns) && parsed.campaigns.length > 0) {
        cachedStore = parsed;
        return cachedStore;
      }
    } catch {
      // fall through to re-seed cleanly
    }
  }

  cachedStore = {
    campaigns: createSeedCampaigns(),
    settings: DEFAULT_SETTINGS,
  };
  saveStore();
  return cachedStore;
}

function saveStore(): void {
  if (!cachedStore) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(cachedStore, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function listCampaigns(): CampaignRecord[] {
  return ensureStore().campaigns;
}

export function getCampaignById(id: string): CampaignRecord | undefined {
  return ensureStore().campaigns.find((c) => c.id === id);
}

export function upsertCampaign(record: CampaignRecord): CampaignRecord {
  const store = ensureStore();
  const idx = store.campaigns.findIndex((c) => c.id === record.id);
  if (idx >= 0) {
    store.campaigns[idx] = record;
  } else {
    store.campaigns.unshift(record);
  }
  saveStore();
  return record;
}

export function deleteCampaign(id: string): boolean {
  const store = ensureStore();
  const before = store.campaigns.length;
  store.campaigns = store.campaigns.filter((c) => c.id !== id);
  if (store.campaigns.length !== before) {
    saveStore();
    return true;
  }
  return false;
}

export function getSettings(): PlatformSettings {
  return ensureStore().settings;
}

export function updateSettings(patch: Partial<PlatformSettings>): PlatformSettings {
  const store = ensureStore();
  store.settings = {
    ...store.settings,
    ...patch,
    defaultWeights: patch.defaultWeights
      ? { ...store.settings.defaultWeights, ...patch.defaultWeights }
      : store.settings.defaultWeights,
  };
  saveStore();
  return store.settings;
}
