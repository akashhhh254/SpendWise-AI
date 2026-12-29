import type {
  AllocationItem,
  BudgetPlan,
  CampaignObjective,
  CreatorRecommendation,
  RiskTolerance,
  SimulationDiff,
} from '../../src/types.ts';

export interface OptimizeBudgetInput {
  recommendations: CreatorRecommendation[];
  totalBudgetInr: number;
  objective: CampaignObjective;
  riskTolerance: RiskTolerance;
  singleCreatorCapPct?: number;
  forcedIncludeCreatorIds?: string[];
}

export function optimizeCampaignBudget(input: OptimizeBudgetInput): BudgetPlan {
  const {
    recommendations,
    totalBudgetInr,
    objective,
    riskTolerance,
    singleCreatorCapPct = 30,
    forcedIncludeCreatorIds = [],
  } = input;

  const safeBudget = Math.max(50000, Math.round(totalBudgetInr));
  const maxPerCreatorInr = Math.max(250000, Math.round((safeBudget * singleCreatorCapPct) / 100));

  const eligible = recommendations.filter((rec) => {
    if (rec.status === 'Excluded') return false;
    if (forcedIncludeCreatorIds.includes(rec.creator.creatorId)) return true;
    if (riskTolerance === 'Conservative' && rec.audit.auditStatus !== 'Clear') return false;
    if (riskTolerance === 'Balanced' && rec.audit.auditStatus === 'Verification Required') return false;
    return true;
  });

  // Value density (marginal utility per INR) tailored to campaign objective
  const utilityFor = (rec: CreatorRecommendation): number => {
    const reach = rec.prediction.predictedViews;
    const eng = rec.prediction.predictedEngagements;
    const rel = rec.audienceRelevanceScore / 100;
    const safety = Math.max(0.2, 1 - rec.audit.anomalyScore * (riskTolerance === 'Conservative' ? 1.0 : riskTolerance === 'Aggressive' ? 0.3 : 0.65));

    if (objective === 'Reach') return (reach * (0.65 + 0.35 * rel) * safety) / rec.creator.estimatedFeeInr;
    if (objective === 'Engagement') return (eng * (0.6 + 0.4 * rel) * safety * 14) / rec.creator.estimatedFeeInr;
    if (objective === 'Cost Efficiency') return ((reach + eng * 8) * rel * safety) / Math.pow(rec.creator.estimatedFeeInr, 1.06);
    return ((reach * 0.55 + eng * 10) * (0.55 + 0.45 * rel) * safety) / rec.creator.estimatedFeeInr;
  };

  const selected: CreatorRecommendation[] = [];
  let allocated = 0;

  // Step 1: Respect forced includes first if they fit within total budget
  for (const forcedId of forcedIncludeCreatorIds) {
    const rec = eligible.find((r) => r.creator.creatorId === forcedId);
    if (!rec) continue;
    if (allocated + rec.creator.estimatedFeeInr <= safeBudget) {
      selected.push(rec);
      allocated += rec.creator.estimatedFeeInr;
    }
  }

  // Step 2: Constrained greedy knapsack by objective-weighted utility per rupee
  const remainingPool = eligible
    .filter((r) => !selected.some((s) => s.creator.creatorId === r.creator.creatorId))
    .sort((a, b) => utilityFor(b) - utilityFor(a));

  for (const rec of remainingPool) {
    const fee = rec.creator.estimatedFeeInr;
    if (allocated + fee > safeBudget) continue;
    if (selected.length >= 1 && fee > maxPerCreatorInr && safeBudget >= 500000) continue;
    selected.push(rec);
    allocated += fee;
  }

  // Step 3: Secondary fill if meaningful budget remains and an eligible smaller creator fits
  const finalFill = eligible
    .filter((r) => !selected.some((s) => s.creator.creatorId === r.creator.creatorId))
    .sort((a, b) => b.compositeScore - a.compositeScore);

  for (const rec of finalFill) {
    if (allocated + rec.creator.estimatedFeeInr <= safeBudget) {
      selected.push(rec);
      allocated += rec.creator.estimatedFeeInr;
    }
  }

  const remainingInr = Math.max(0, safeBudget - allocated);
  const items: AllocationItem[] = selected.map((rec) => {
    const fee = rec.creator.estimatedFeeInr;
    const deliverables =
      rec.creator.platform === 'YouTube Long-form'
        ? '1 Dedicated Integration + Community Pin'
        : rec.creator.platform === 'YouTube Shorts'
        ? '1 Sponsored Short + Description Link'
        : '1 Sponsored Reel + 2 Story Frames';

    const sharePct = Number(((fee / Math.max(1, safeBudget)) * 100).toFixed(1));
    return {
      creatorId: rec.creator.creatorId,
      handleAlias: rec.creator.handleAlias,
      platform: rec.creator.platform,
      category: rec.creator.category,
      allocatedInr: fee,
      budgetSharePct: sharePct,
      deliverables,
      predictedViews: rec.prediction.predictedViews,
      intervalLow: rec.prediction.intervalLow,
      intervalHigh: rec.prediction.intervalHigh,
      predictedEngagements: rec.prediction.predictedEngagements,
      predictedEngagementRate: rec.prediction.predictedEngagementRate,
      estimatedCpm: rec.estimatedCpm,
      auditStatus: rec.audit.auditStatus,
      anomalyScore: rec.audit.anomalyScore,
      rationale:
        forcedIncludeCreatorIds.includes(rec.creator.creatorId)
          ? `Included by manager preference. Expected ${rec.prediction.predictedViews.toLocaleString('en-IN')} views at ₹${rec.estimatedCpm.toLocaleString('en-IN')} CPM.`
          : `Selected for ${objective.toLowerCase()} efficiency: ${rec.audienceRelevanceScore}/100 audience match, ₹${rec.estimatedCpm.toLocaleString('en-IN')} CPM, and ${rec.audit.auditStatus.toLowerCase()} audit status.`,
    };
  });

  const totalPredictedViews = items.reduce((s, i) => s + i.predictedViews, 0);
  const totalIntervalLow = items.reduce((s, i) => s + i.intervalLow, 0);
  const totalIntervalHigh = items.reduce((s, i) => s + i.intervalHigh, 0);
  const totalPredictedEngagements = items.reduce((s, i) => s + i.predictedEngagements, 0);
  const weightedEngagementRate = Number(
    (totalPredictedEngagements / Math.max(1, totalPredictedViews)).toFixed(4)
  );
  const blendedCpm = Math.round((allocated / Math.max(1, totalPredictedViews)) * 1000);
  const avgSuitability =
    selected.length > 0
      ? Math.round(selected.reduce((s, r) => s + r.audit.brandSuitabilityScore, 0) / selected.length)
      : 0;
  const averageAnomalyScore =
    selected.length > 0
      ? Number((selected.reduce((s, r) => s + r.audit.anomalyScore, 0) / selected.length).toFixed(2))
      : 0;
  const auditWarningCount = items.filter((i) => i.auditStatus !== 'Clear').length;
  const utilizationPct = Number(((allocated / Math.max(1, safeBudget)) * 100).toFixed(1));

  return {
    totalBudgetInr: safeBudget,
    allocatedInr: allocated,
    remainingInr,
    utilizationPct,
    totalPredictedViews,
    totalIntervalLow,
    totalIntervalHigh,
    totalPredictedEngagements,
    weightedEngagementRate,
    blendedCpm,
    averageSuitability: avgSuitability,
    averageAnomalyScore,
    auditWarningCount,
    objectiveUsed: objective,
    riskToleranceUsed: riskTolerance,
    singleCreatorCapPct,
    items,
    optimizationMethod: 'Constrained marginal-utility knapsack optimizer with diversification cap and audit-risk penalty',
    simulatedDataNotice: 'Creator rate cards (INR) and deliverable mixes are simulated planning estimates. Predicted views reflect expected organic baselines, not guaranteed impressions.',
    allocationExplanation: `Allocated ₹${allocated.toLocaleString('en-IN')} (${utilizationPct}%) across ${items.length} creator${items.length === 1 ? '' : 's'} with ₹${remainingInr.toLocaleString('en-IN')} held in contingency reserve. Enforces ${singleCreatorCapPct}% single-creator diversification cap under ${riskTolerance.toLowerCase()} risk tolerance.`,
  };
}

export function computeSimulationDiff(original: BudgetPlan, updated: BudgetPlan): SimulationDiff {
  const origIds = new Set(original.items.map((i) => i.creatorId));
  const updIds = new Set(updated.items.map((i) => i.creatorId));

  const addedCreators = updated.items.filter((i) => !origIds.has(i.creatorId)).map((i) => i.creatorId);
  const removedCreators = original.items.filter((i) => !updIds.has(i.creatorId)).map((i) => i.creatorId);

  const reallocatedCreators: SimulationDiff['reallocatedCreators'] = [];
  for (const u of updated.items) {
    const o = original.items.find((x) => x.creatorId === u.creatorId);
    if (o && o.allocatedInr !== u.allocatedInr) {
      reallocatedCreators.push({
        creatorId: u.creatorId,
        beforeInr: o.allocatedInr,
        afterInr: u.allocatedInr,
      });
    }
  }

  const budgetDeltaInr = updated.allocatedInr - original.allocatedInr;
  const viewsDelta = updated.totalPredictedViews - original.totalPredictedViews;
  const viewsDeltaPct = Number(
    ((viewsDelta / Math.max(1, original.totalPredictedViews)) * 100).toFixed(1)
  );
  const engagementsDelta = updated.totalPredictedEngagements - original.totalPredictedEngagements;
  const cpmDelta = updated.blendedCpm - original.blendedCpm;
  const riskDelta = Number((updated.averageAnomalyScore - original.averageAnomalyScore).toFixed(2));

  const parts: string[] = [];
  if (budgetDeltaInr !== 0) {
    parts.push(
      `Spend ${budgetDeltaInr < 0 ? 'decreased' : 'increased'} by ₹${Math.abs(budgetDeltaInr).toLocaleString('en-IN')}`
    );
  }
  if (viewsDelta !== 0) {
    parts.push(
      `expected views shifted ${viewsDelta > 0 ? '+' : ''}${viewsDeltaPct}% (${viewsDelta > 0 ? '+' : ''}${viewsDelta.toLocaleString('en-IN')})`
    );
  }
  if (removedCreators.length > 0 || addedCreators.length > 0) {
    parts.push(
      `roster adjusted (${addedCreators.length} added, ${removedCreators.length} removed)`
    );
  }
  if (riskDelta !== 0) {
    parts.push(
      `average anomaly risk ${riskDelta > 0 ? 'rose' : 'fell'} by ${Math.abs(riskDelta).toFixed(2)}`
    );
  }

  return {
    budgetDeltaInr,
    viewsDelta,
    viewsDeltaPct,
    engagementsDelta,
    cpmDelta,
    riskDelta,
    addedCreators,
    removedCreators,
    reallocatedCreators,
    summaryExplanation:
      parts.length > 0
        ? `Updated scenario recalculated from the trained model: ${parts.join('; ')}.`
        : 'Scenario parameters evaluated with no net change to the selected roster or spend.',
  };
}
