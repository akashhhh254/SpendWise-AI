export type Platform = 'Instagram Reels' | 'YouTube Shorts' | 'YouTube Long-form';

export type ContentCategory =
  | 'Skincare & Beauty'
  | 'College Lifestyle'
  | 'Tech & Gadgets'
  | 'Fitness & Sports'
  | 'Travel & Outdoors'
  | 'Finance & Study';

export type PostFormat = 'Reel / Short' | 'Tutorial / Review' | 'Vlog / Story' | 'Carousel / Breakdown';

export type CampaignObjective = 'Balanced' | 'Reach' | 'Engagement' | 'Cost Efficiency';
export type RiskTolerance = 'Conservative' | 'Balanced' | 'Aggressive';
export type CampaignStatus = 'Draft' | 'Analyzed' | 'Simulated' | 'Approved';
export type AuditStatus = 'Clear' | 'Review Suggested' | 'Verification Required';
export type TrendDirection = 'Rising' | 'Steady' | 'Cooling';

export interface HistoricalPost {
  postId: string;
  creatorId: string;
  platform: Platform;
  category: ContentCategory;
  postFormat: PostFormat;
  postDate: string;
  topic: string;
  followersAtTime: number;
  views: number;
  likes: number;
  comments: number;
  shares: number | null;
  saves: number | null;
  engagementRate: number;
  captionLength: number;
  isSponsored: boolean;
  dataOrigin: 'synthetic-calibrated';
}

export interface CreatorProfile {
  creatorId: string;
  handleAlias: string;
  platform: Platform;
  category: ContentCategory;
  secondaryCategory: ContentCategory;
  region: string;
  language: string;
  audienceAgePrimary: string;
  audienceCollegeShare: number;
  followers: number;
  estimatedFeeInr: number;
  priceSource: 'simulated-rate-card';
  postingCadencePerWeek: number;
  brandSafetyTier: 'Strong' | 'Standard' | 'Needs Review';
  bioSummary: string;
  avgHistoricalViews: number;
  recent5AvgViews: number;
  avgEngagementRate: number;
  missingShareRate: number;
  postCount: number;
  lastPostDate: string;
  topicsCovered: string[];
}

export interface WeeklyTrendPoint {
  weekIndex: number;
  weekStart: string;
  volumeIndex: number;
  avgEngagementRate: number;
  isForecast?: boolean;
  forecastLow?: number;
  forecastHigh?: number;
}

export interface TrendInsight {
  topic: string;
  category: ContentCategory;
  direction: TrendDirection;
  currentIndex: number;
  forecast6wIndex: number;
  growthPct: number;
  forecastHorizonWeeks: number;
  confidenceScore: number;
  uncertaintyRangePct: number;
  relevanceScore: number;
  explanation: string;
  method: string;
  dataLabel: string;
  series: WeeklyTrendPoint[];
}

export interface FeatureContribution {
  feature: string;
  impactPct: number;
  direction: 'positive' | 'negative' | 'neutral';
  detail: string;
}

export interface InfluencerPrediction {
  creatorId: string;
  predictedViews: number;
  intervalLow: number;
  intervalHigh: number;
  intervalLevel: number;
  predictedEngagementRate: number;
  predictedEngagements: number;
  historicalAvgViews: number;
  recent5AvgViews: number;
  deltaVsBaselinePct: number;
  modelConfidence: 'High' | 'Moderate' | 'Low';
  modelUsed: string;
  featuresUsed: Record<string, number | string>;
  featureContributions: FeatureContribution[];
  explanation: string;
  limitationsNote: string;
}

export interface AuditFinding {
  creatorId: string;
  auditStatus: AuditStatus;
  anomalyScore: number;
  dataQualityScore: number;
  brandSuitabilityScore: number;
  likeToViewRatio: number;
  commentToLikeRatio: number;
  viewVolatilityCv: number;
  missingFieldPct: number;
  riskIndicators: string[];
  recommendedAction: string;
  explanation: string;
}

export interface ScoringWeights {
  predictedReach: number;
  engagementRate: number;
  audienceRelevance: number;
  trendAlignment: number;
  costEfficiency: number;
  auditSafety: number;
}

export interface CreatorRecommendation {
  creator: CreatorProfile;
  rank: number;
  status: 'Recommended' | 'Alternative' | 'Downgraded' | 'Excluded';
  compositeScore: number;
  audienceRelevanceScore: number;
  trendRelevanceScore: number;
  costEfficiencyScore: number;
  estimatedCpm: number;
  prediction: InfluencerPrediction;
  audit: AuditFinding;
  scoreBreakdown: {
    predictedReach: number;
    engagementRate: number;
    audienceRelevance: number;
    trendAlignment: number;
    costEfficiency: number;
    auditSafety: number;
  };
  explanation: string;
  tradeOffNote: string;
  exclusionOrDowngradeReason?: string;
}

export interface AgentDisagreement {
  id: string;
  creatorId: string;
  topicOrContext: string;
  trendScoutView: string;
  influencerIntelView: string;
  campaignAuditorView: string;
  resolution: string;
  actionTaken: 'Downgraded' | 'Reduced Cap' | 'Flagged for Review' | 'Alternative Chosen';
  alternativeCreatorId?: string;
}

export interface AllocationItem {
  creatorId: string;
  handleAlias: string;
  platform: Platform;
  category: ContentCategory;
  allocatedInr: number;
  budgetSharePct: number;
  deliverables: string;
  predictedViews: number;
  intervalLow: number;
  intervalHigh: number;
  predictedEngagements: number;
  predictedEngagementRate: number;
  estimatedCpm: number;
  auditStatus: AuditStatus;
  anomalyScore: number;
  rationale: string;
}

export interface BudgetPlan {
  totalBudgetInr: number;
  allocatedInr: number;
  remainingInr: number;
  utilizationPct: number;
  totalPredictedViews: number;
  totalIntervalLow: number;
  totalIntervalHigh: number;
  totalPredictedEngagements: number;
  weightedEngagementRate: number;
  blendedCpm: number;
  averageSuitability: number;
  averageAnomalyScore: number;
  auditWarningCount: number;
  objectiveUsed: CampaignObjective;
  riskToleranceUsed: RiskTolerance;
  singleCreatorCapPct: number;
  items: AllocationItem[];
  optimizationMethod: string;
  simulatedDataNotice: string;
  allocationExplanation: string;
}

export interface CampaignBrief {
  title: string;
  rawPrompt: string;
  productCategory: ContentCategory;
  productName: string;
  targetAudience: string;
  ageRange: string;
  geography: string;
  objective: CampaignObjective;
  budgetInr: number;
  preferredPlatforms: Platform[];
  preferredCategories: ContentCategory[];
  relevantTopics: string[];
  brandSafetyConstraints: string[];
  riskTolerance: RiskTolerance;
  assumptions: string[];
  missingInformation: string[];
  clarificationQuestions: string[];
  parserMode: 'gemini' | 'deterministic';
}

export interface AgentSummaryBundle {
  executedAt: string;
  trendScout: {
    status: 'completed';
    method: string;
    matchedTrends: TrendInsight[];
    summary: string;
  };
  influencerIntel: {
    status: 'completed';
    modelName: string;
    evaluatedCount: number;
    avgPredictedLiftPct: number;
    summary: string;
  };
  campaignAuditor: {
    status: 'completed';
    clearCount: number;
    reviewCount: number;
    verificationCount: number;
    summary: string;
  };
  disagreements: AgentDisagreement[];
  orchestratorSynthesis: string;
}

export interface SimulationDiff {
  budgetDeltaInr: number;
  viewsDelta: number;
  viewsDeltaPct: number;
  engagementsDelta: number;
  cpmDelta: number;
  riskDelta: number;
  addedCreators: string[];
  removedCreators: string[];
  reallocatedCreators: Array<{
    creatorId: string;
    beforeInr: number;
    afterInr: number;
  }>;
  summaryExplanation: string;
}

export interface SimulationSnapshot {
  id: string;
  label: string;
  commandText: string;
  createdAt: string;
  parameters: {
    budgetInr: number;
    objective: CampaignObjective;
    riskTolerance: RiskTolerance;
    excludedCreatorIds: string[];
    forcedIncludeCreatorIds: string[];
    targetAudience?: string;
    singleCreatorCapPct: number;
  };
  plan: BudgetPlan;
  recommendations: CreatorRecommendation[];
  diffVsOriginal: SimulationDiff;
}

export interface CampaignRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: CampaignStatus;
  brief: CampaignBrief;
  scoringWeights: ScoringWeights;
  agents: AgentSummaryBundle;
  recommendations: CreatorRecommendation[];
  budgetPlan: BudgetPlan;
  originalBudgetPlan: BudgetPlan;
  originalRecommendations: CreatorRecommendation[];
  simulations: SimulationSnapshot[];
  approval?: {
    approvedAt: string;
    approvedBy: string;
    approvalNotes: string;
    snapshotBudgetInr: number;
    snapshotCreatorIds: string[];
  };
}

export interface ModelMetricRow {
  modelName: string;
  role: 'Selected Primary' | 'Baseline' | 'Challenger';
  maeViews: number;
  rmseViews: number;
  mapePct: number;
  r2LogViews: number;
  engagementMaePct: number;
  trainTimeMs: number;
  notes: string;
}

export interface DataSourceGovernance {
  name: string;
  sourceUrl: string;
  license: string;
  accessDate: string;
  status: 'Schema Reference' | 'Simulated Benchmark' | 'Model Generated';
  availableFields: string[];
  missingFields: string[];
  limitations: string;
}

export interface ModelEvaluationReport {
  trainedAt: string;
  artifactPath: string;
  datasetSummary: {
    totalPosts: number;
    uniqueCreators: number;
    dateStart: string;
    dateEnd: string;
    duplicatesRemoved: number;
    missingValuesImputed: number;
    trainPostCount: number;
    calibrationPostCount: number;
    testPostCount: number;
    dataOriginLabel: string;
  };
  temporalEvaluation: {
    splitRule: string;
    trainDateRange: string;
    calibrationDateRange: string;
    testDateRange: string;
    selectedModel: string;
    models: ModelMetricRow[];
    samplePredictions: Array<{
      postId: string;
      creatorId: string;
      postDate: string;
      category: ContentCategory;
      actualViews: number;
      predictedViews: number;
      baselineRecentAvg: number;
      intervalLow: number;
      intervalHigh: number;
      withinInterval: boolean;
    }>;
  };
  baselineComparison: {
    winner: string;
    maeReductionVsRecentAvgPct: number;
    maeReductionVsProxyLlmPct: number;
    note: string;
  };
  uncertaintyCalibration: {
    targetCoveragePct: number;
    empiricalCoveragePct: number;
    avgIntervalWidthViews: number;
    calibrationQuantileLog: number;
    isCalibrated: boolean;
    method: string;
    buckets: Array<{
      bandLabel: string;
      nominalPct: number;
      empiricalPct: number;
      sampleCount: number;
    }>;
  };
  campaignPlanEvaluation: {
    benchmarkBudgetInr: number;
    spendWiseStrategy: {
      label: string;
      creatorsSelected: number;
      allocatedInr: number;
      predictedViews: number;
      predictedEngagements: number;
      blendedCpm: number;
      auditWarnings: number;
      realizedTestViewsMean: number;
    };
    mostFollowedStrategy: {
      label: string;
      creatorsSelected: number;
      allocatedInr: number;
      predictedViews: number;
      predictedEngagements: number;
      blendedCpm: number;
      auditWarnings: number;
      realizedTestViewsMean: number;
    };
    viewsLiftPct: number;
    engagementLiftPct: number;
    cpmImprovementPct: number;
  };
  featureImportances: Array<{ feature: string; importancePct: number }>;
  honestLimitations: string[];
  dataSources: DataSourceGovernance[];
}

export interface PlatformSettings {
  organizationName: string;
  currency: 'INR';
  defaultBudgetInr: number;
  defaultRiskTolerance: RiskTolerance;
  defaultSingleCreatorCapPct: number;
  defaultWeights: ScoringWeights;
  anonymizeCreatorNames: boolean;
  showSimulatedBadges: boolean;
}

export type AppPage =
  | 'landing'
  | 'dashboard'
  | 'new-campaign'
  | 'brief'
  | 'agents'
  | 'recommendations'
  | 'creator-detail'
  | 'audit'
  | 'trends'
  | 'budget'
  | 'simulator'
  | 'comparison'
  | 'approval'
  | 'reports'
  | 'evaluation'
  | 'settings';
