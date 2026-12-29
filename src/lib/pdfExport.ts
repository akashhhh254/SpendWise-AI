import { jsPDF } from 'jspdf';
import type { CampaignRecord, ModelEvaluationReport } from '../types.ts';
import { formatInr, formatNumber, formatPct, formatShortDate } from './format.ts';

function ensurePage(doc: jsPDF, y: number, needed = 24): number {
  if (y + needed > 274) {
    doc.addPage();
    return 20;
  }
  return y;
}

function addHeading(doc: jsPDF, text: string, y: number): number {
  const nextY = ensurePage(doc, y, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(text, 16, nextY);
  doc.setDrawColor(226, 232, 240);
  doc.line(16, nextY + 2, 194, nextY + 2);
  return nextY + 8;
}

function addParagraph(doc: jsPDF, text: string, y: number, size = 9.5): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(size);
  doc.setTextColor(51, 65, 85);
  const lines = doc.splitTextToSize(text, 178);
  const nextY = ensurePage(doc, y, lines.length * 4.8 + 4);
  doc.text(lines, 16, nextY);
  return nextY + lines.length * 4.8 + 3;
}

export function exportCampaignPdf(campaign: CampaignRecord, evaluation: ModelEvaluationReport | null): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('SpendWise AI — Campaign Strategy Report', 16, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${campaign.id}  |  ${campaign.brief.title}  |  Status: ${campaign.status}  |  Generated ${formatShortDate(new Date().toISOString())}`,
    16,
    24
  );
  y = 44;

  // 1. Campaign Overview & 2. Objective
  y = addHeading(doc, '1. Campaign Overview & Objective', y);
  y = addParagraph(
    doc,
    `Product: ${campaign.brief.productName} (${campaign.brief.productCategory})   |   Objective: ${campaign.budgetPlan.objectiveUsed}   |   Geography: ${campaign.brief.geography}`
  , y);
  y = addParagraph(doc, `Target Audience: ${campaign.brief.targetAudience} (Ages ${campaign.brief.ageRange}).`, y);
  y = addParagraph(doc, `Original Manager Prompt: "${campaign.brief.rawPrompt}"`, y);

  // 3. Budget Allocation Summary
  y = addHeading(doc, '2. Budget Allocation Summary', y + 2);
  y = addParagraph(
    doc,
    `Total Budget: ${formatInr(campaign.budgetPlan.totalBudgetInr)}   |   Allocated: ${formatInr(campaign.budgetPlan.allocatedInr)} (${campaign.budgetPlan.utilizationPct}%)   |   Remaining Reserve: ${formatInr(campaign.budgetPlan.remainingInr)}`
  , y);
  y = addParagraph(
    doc,
    `Expected Reach: ${formatNumber(campaign.budgetPlan.totalPredictedViews)} views (80% conformal band: ${formatNumber(campaign.budgetPlan.totalIntervalLow)} – ${formatNumber(campaign.budgetPlan.totalIntervalHigh)})   |   Expected Engagements: ${formatNumber(campaign.budgetPlan.totalPredictedEngagements)} (${formatPct(campaign.budgetPlan.weightedEngagementRate)} ER)   |   Blended CPM: ${formatInr(campaign.budgetPlan.blendedCpm)}`
  , y);
  y = addParagraph(doc, `Method: ${campaign.budgetPlan.optimizationMethod}.`, y, 8.8);

  // 4. Selected Creators & Expected Performance
  y = addHeading(doc, '3. Selected Creators & Predicted Performance', y + 2);
  for (const item of campaign.budgetPlan.items) {
    y = ensurePage(doc, y, 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${item.handleAlias} (${item.platform}) — ${formatInr(item.allocatedInr)} (${item.budgetSharePct}%)`,
      16,
      y
    );
    y += 4.6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Predicted Views: ${formatNumber(item.predictedViews)} [${formatNumber(item.intervalLow)}–${formatNumber(item.intervalHigh)}]  |  ER: ${formatPct(item.predictedEngagementRate)}  |  CPM: ${formatInr(item.estimatedCpm)}  |  Audit: ${item.auditStatus} (${item.anomalyScore.toFixed(2)})`,
      16,
      y
    );
    y += 4.4;
    const ratLines = doc.splitTextToSize(`Deliverables: ${item.deliverables}. ${item.rationale}`, 176);
    doc.text(ratLines, 16, y);
    y += ratLines.length * 4 + 3;
  }

  // 5. Trend Analysis
  y = addHeading(doc, '4. Trend Scout Analysis (6-Week Forecast)', y + 2);
  y = addParagraph(doc, campaign.agents.trendScout.summary, y);
  for (const t of campaign.agents.trendScout.matchedTrends.slice(0, 5)) {
    y = addParagraph(
      doc,
      `• ${t.topic} (${t.category}): ${t.direction} (${t.growthPct >= 0 ? '+' : ''}${t.growthPct}% over ${t.forecastHorizonWeeks} wks), Relevance ${t.relevanceScore}/100, Confidence ${t.confidenceScore}/100.`,
      y,
      8.8
    );
  }

  // 6. Audit Findings & Agent Reasoning / Disagreements
  y = addHeading(doc, '5. Campaign Auditor Findings & Inter-Agent Reasoning', y + 2);
  y = addParagraph(doc, campaign.agents.campaignAuditor.summary, y);
  y = addParagraph(doc, `Orchestrator Synthesis: ${campaign.agents.orchestratorSynthesis}`, y);

  if (campaign.agents.disagreements.length > 0) {
    for (const d of campaign.agents.disagreements.slice(0, 4)) {
      y = addParagraph(
        doc,
        `• ${d.creatorId} (${d.actionTaken}): Trend Scout noted "${d.trendScoutView}" while Campaign Auditor reported "${d.campaignAuditorView}" Resolution: ${d.resolution}`,
        y,
        8.6
      );
    }
  }

  // 7. Model Evaluation & Uncertainty Calibration
  y = addHeading(doc, '6. Model Performance, Uncertainty & Limitations', y + 2);
  if (evaluation) {
    const primary = evaluation.temporalEvaluation.models[0];
    y = addParagraph(
      doc,
      `Primary Model: ${primary.modelName} | Chronological Test Split (${evaluation.datasetSummary.testPostCount} posts) | MAE: ${formatNumber(primary.maeViews)} views | RMSE: ${formatNumber(primary.rmseViews)} | R² (log views): ${primary.r2LogViews} | ER MAE: ${primary.engagementMaePct}%.`,
      y,
      8.8
    );
    y = addParagraph(
      doc,
      `Conformal Uncertainty Calibration: Target 80% interval achieved ${evaluation.uncertaintyCalibration.empiricalCoveragePct}% empirical coverage on untouched future posts (${evaluation.uncertaintyCalibration.method}).`,
      y,
      8.8
    );
    y = addParagraph(
      doc,
      `Strategy Benchmark (₹10L): SpendWise plan delivered +${evaluation.campaignPlanEvaluation.viewsLiftPct}% predicted views, +${evaluation.campaignPlanEvaluation.engagementLiftPct}% engagements, and ${evaluation.campaignPlanEvaluation.cpmImprovementPct}% lower CPM than a most-followed creator strategy.`,
      y,
      8.8
    );
  }
  y = addParagraph(
    doc,
    `Simulated Data & Limitations Notice: ${campaign.budgetPlan.simulatedDataNotice} Historical posts are deterministically calibrated synthetic benchmark data modeled after public Kaggle Instagram/YouTube schema distributions. Predicted metrics are statistical estimates, not guaranteed contractual results.`,
    y,
    8.6
  );

  // 8. Data Sources & Approval Status
  y = addHeading(doc, '7. Data Governance & Approval Status', y + 2);
  if (evaluation) {
    for (const src of evaluation.dataSources) {
      y = addParagraph(doc, `• ${src.name} — ${src.license} (${src.status}, accessed ${src.accessDate})`, y, 8.4);
    }
  }

  y = ensurePage(doc, y, 20);
  if (campaign.approval) {
    y = addParagraph(
      doc,
      `EXPLICITLY APPROVED by ${campaign.approval.approvedBy} on ${formatShortDate(campaign.approval.approvedAt)}. Notes: ${campaign.approval.approvalNotes || 'None provided'}. (Note: No automated outreach or creator contracting has been triggered.)`,
      y,
      9
    );
  } else {
    y = addParagraph(
      doc,
      'APPROVAL STATUS: Pending explicit campaign manager sign-off. No creators have been contacted and no funds have been committed.',
      y,
      9
    );
  }

  doc.save(`${campaign.id}_SpendWise_Report.pdf`);
}
