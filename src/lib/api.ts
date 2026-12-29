import type {
  AuditFinding,
  CampaignBrief,
  CampaignObjective,
  CampaignRecord,
  CreatorProfile,
  HistoricalPost,
  InfluencerPrediction,
  ModelEvaluationReport,
  PlatformSettings,
  RiskTolerance,
  ScoringWeights,
  TrendInsight,
} from '../types.ts';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  if (!res.ok) {
    const payload = await res.json().catch(() => ({ error: `Request failed (${res.status})` }));
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export interface CreatorEnriched {
  creator: CreatorProfile;
  prediction: InfluencerPrediction;
  audit: AuditFinding;
}

export interface CreatorDetailResponse extends CreatorEnriched {
  posts: HistoricalPost[];
}

export interface HealthStatus {
  status: string;
  service: string;
  modelLoaded: string;
  trainedAt: string;
  creatorsIndexed: number;
  postsIndexed: number;
  geminiConfigured: boolean;
}

export const api = {
  health: () => requestJson<HealthStatus>('/api/health'),
  listCampaigns: () => requestJson<CampaignRecord[]>('/api/campaigns'),
  getCampaign: (id: string) => requestJson<CampaignRecord>(`/api/campaigns/${encodeURIComponent(id)}`),
  parseBrief: (prompt: string) =>
    requestJson<CampaignBrief>('/api/campaigns/parse-brief', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    }),
  createCampaign: (payload: { prompt?: string; brief?: CampaignBrief; weights?: ScoringWeights; singleCreatorCapPct?: number }) =>
    requestJson<CampaignRecord>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBrief: (id: string, brief: CampaignBrief, weights?: ScoringWeights, singleCreatorCapPct?: number) =>
    requestJson<CampaignRecord>(`/api/campaigns/${encodeURIComponent(id)}/brief`, {
      method: 'PATCH',
      body: JSON.stringify({ brief, weights, singleCreatorCapPct }),
    }),
  simulate: (
    id: string,
    params: {
      label?: string;
      commandText?: string;
      budgetInr?: number;
      objective?: CampaignObjective;
      riskTolerance?: RiskTolerance;
      excludedCreatorIds?: string[];
      forcedIncludeCreatorIds?: string[];
      targetAudience?: string;
      singleCreatorCapPct?: number;
    }
  ) =>
    requestJson<CampaignRecord>(`/api/campaigns/${encodeURIComponent(id)}/simulate`, {
      method: 'POST',
      body: JSON.stringify(params),
    }),
  simulateNl: (id: string, instruction: string) =>
    requestJson<{ campaign: CampaignRecord; answerOnly: boolean; answerText: string }>(
      `/api/campaigns/${encodeURIComponent(id)}/simulate-nl`,
      {
        method: 'POST',
        body: JSON.stringify({ instruction }),
      }
    ),
  resetCampaign: (id: string) =>
    requestJson<CampaignRecord>(`/api/campaigns/${encodeURIComponent(id)}/reset`, {
      method: 'POST',
    }),
  approveCampaign: (id: string, payload: { approvedBy: string; approvalNotes: string; confirmedNoAutoOutreach: boolean }) =>
    requestJson<CampaignRecord>(`/api/campaigns/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listCreators: () => requestJson<CreatorEnriched[]>('/api/creators'),
  getCreatorDetail: (id: string) => requestJson<CreatorDetailResponse>(`/api/creators/${encodeURIComponent(id)}`),
  getTrends: (category?: string) =>
    requestJson<TrendInsight[]>(category ? `/api/trends?category=${encodeURIComponent(category)}` : '/api/trends'),
  getEvaluation: () => requestJson<ModelEvaluationReport>('/api/models/evaluation'),
  retrainModel: () =>
    requestJson<ModelEvaluationReport>('/api/models/retrain', {
      method: 'POST',
    }),
  getSettings: () => requestJson<PlatformSettings>('/api/settings'),
  updateSettings: (patch: Partial<PlatformSettings>) =>
    requestJson<PlatformSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};
