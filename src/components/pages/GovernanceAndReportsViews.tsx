import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Download, FileText, RefreshCw } from 'lucide-react';
import type {
  CampaignRecord,
  ModelEvaluationReport,
  PlatformSettings,
  RiskTolerance,
} from '../../types.ts';
import type { HealthStatus } from '../../lib/api.ts';
import {
  downloadCsv,
  formatInr,
  formatNumber,
  formatNumberCompact,
  formatPct,
  formatShortDate,
} from '../../lib/format.ts';
import { exportCampaignPdf } from '../../lib/pdfExport.ts';
import {
  AuditStatusText,
  DisclosureBanner,
  ErrorNotice,
  MetricTile,
  PageHeader,
} from '../ui/Primitives.tsx';

export function FinalApprovalView({
  campaign,
  onApprove,
  busy,
  error,
}: {
  campaign: CampaignRecord;
  onApprove: (payload: { approvedBy: string; approvalNotes: string; confirmedNoAutoOutreach: boolean }) => Promise<void>;
  busy: boolean;
  error: string | null;
}) {
  const [approvedBy, setApprovedBy] = useState('Aarav Mehta · Brand Marketing Lead');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const plan = campaign.budgetPlan;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed || approvedBy.trim().length < 2) return;
    await onApprove({
      approvedBy: approvedBy.trim(),
      approvalNotes: notes.trim(),
      confirmedNoAutoOutreach: confirmed,
    });
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Step 7 · Human Sign-Off Gate"
        title="Final Campaign Approval"
        description="Explicit manager sign-off is required before exporting execution briefs. Approving a plan records the decision in the workspace without contacting any creators or launching ads."
      />

      {error && <ErrorNotice message={error} />}

      {campaign.approval && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            <p className="font-semibold">
              Plan approved by {campaign.approval.approvedBy} on {formatShortDate(campaign.approval.approvedAt)}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              Snapshot committed: {formatInr(campaign.approval.snapshotBudgetInr)} across{' '}
              {campaign.approval.snapshotCreatorIds.length} creator(s) ({campaign.approval.snapshotCreatorIds.join(', ')}).
              No creators have been automatically contacted.
            </p>
            {campaign.approval.approvalNotes && (
              <p className="mt-1 text-xs text-emerald-800">Notes: {campaign.approval.approvalNotes}</p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Approved spend envelope" value={formatInr(plan.allocatedInr)} subtext={`of ${formatInr(plan.totalBudgetInr)} (${plan.utilizationPct}%)`} />
        <MetricTile label="Selected roster" value={`${plan.items.length} creators`} subtext={`${plan.auditWarningCount} audit warnings`} />
        <MetricTile
          label="Expected views (80% band)"
          value={formatNumberCompact(plan.totalPredictedViews)}
          subtext={`${formatNumberCompact(plan.totalIntervalLow)}–${formatNumberCompact(plan.totalIntervalHigh)}`}
          tone="accent"
        />
        <MetricTile label="Blended CPM" value={formatInr(plan.blendedCpm)} subtext={`${formatPct(plan.weightedEngagementRate)} weighted ER`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Final creator allocation summary</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Creator</th>
                  <th className="px-4 py-2.5 text-right">Allocation</th>
                  <th className="px-4 py-2.5 text-right">Pred. Views</th>
                  <th className="px-4 py-2.5">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {plan.items.map((item) => (
                  <tr key={item.creatorId}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-900">{item.handleAlias}</p>
                      <p className="text-[11px] text-slate-500">{item.deliverables}</p>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatInr(item.allocatedInr)}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#1D4ED8]">{formatNumber(item.predictedViews)}</td>
                    <td className="px-4 py-2.5"><AuditStatusText status={item.auditStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Manager sign-off</h2>
          <div>
            <label htmlFor="approver-name" className="block text-xs font-medium text-slate-600">
              Approver name &amp; role
            </label>
            <input
              id="approver-name"
              type="text"
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="approval-notes" className="block text-xs font-medium text-slate-600">
              Review notes (optional)
            </label>
            <textarea
              id="approval-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Verify native Insights screenshots for any creator flagged for review before releasing PO."
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#1D4ED8]"
            />
            <span>
              I acknowledge that predicted metrics are probabilistic estimates on benchmark data and that approving this plan does <strong>not</strong> contact creators or launch paid spend automatically.
            </span>
          </label>
          <button
            type="submit"
            disabled={busy || !confirmed || approvedBy.trim().length < 2}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {busy && <RefreshCw className="h-4 w-4 animate-spin" />}
            Approve Campaign Plan
          </button>
        </form>
      </div>
    </div>
  );
}

export function ReportsAndExportView({
  campaign,
  evaluation,
}: {
  campaign: CampaignRecord;
  evaluation: ModelEvaluationReport | null;
}) {
  const [downloadedPdf, setDownloadedPdf] = useState(false);

  const handlePdf = () => {
    exportCampaignPdf(campaign, evaluation);
    setDownloadedPdf(true);
    window.setTimeout(() => setDownloadedPdf(false), 3000);
  };

  const handleCsv = () => {
    downloadCsv(
      `${campaign.id}_Allocation_Plan.csv`,
      [
        'Creator ID',
        'Alias',
        'Platform',
        'Category',
        'Allocated INR',
        'Budget Share %',
        'Predicted Views',
        '80% Low',
        '80% High',
        'Predicted Engagements',
        'Predicted ER %',
        'Est CPM INR',
        'Audit Status',
        'Anomaly Score',
      ],
      campaign.budgetPlan.items.map((i) => [
        i.creatorId,
        i.handleAlias,
        i.platform,
        i.category,
        i.allocatedInr,
        i.budgetSharePct,
        i.predictedViews,
        i.intervalLow,
        i.intervalHigh,
        i.predictedEngagements,
        Number((i.predictedEngagementRate * 100).toFixed(2)),
        i.estimatedCpm,
        i.auditStatus,
        i.anomalyScore,
      ])
    );
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Deliverables & Documentation"
        title="Reports & Export"
        description="Generate a structured multi-page PDF strategy report or export the creator allocation ledger to CSV for stakeholder review."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCsv}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </button>
            <button
              type="button"
              onClick={handlePdf}
              className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              Download PDF Report
            </button>
          </div>
        }
      />

      {downloadedPdf && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          Generated and downloaded {campaign.id}_SpendWise_Report.pdf with all 12 required strategy sections.
        </div>
      )}

      {/* Structured Report Preview */}
      <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-7">
        <div className="border-b border-slate-200 pb-5">
          <p className="text-xs font-medium text-slate-500">Executive Report Preview · {campaign.id}</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{campaign.brief.title}</h2>
          <p className="mt-1 text-xs text-slate-500">
            Status: {campaign.status} · Budget: {formatInr(campaign.budgetPlan.totalBudgetInr)} · Objective: {campaign.budgetPlan.objectiveUsed}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 text-sm leading-relaxed text-slate-600">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">1. Overview &amp; Target Audience</h3>
            <p className="mt-1.5 text-xs">
              {campaign.brief.productName} ({campaign.brief.productCategory}) targeting {campaign.brief.targetAudience} ({campaign.brief.ageRange}) across {campaign.brief.geography}.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-900">2. Budget &amp; Expected Outcome</h3>
            <p className="mt-1.5 text-xs">
              Allocated {formatInr(campaign.budgetPlan.allocatedInr)} ({campaign.budgetPlan.utilizationPct}%) across {campaign.budgetPlan.items.length} creators for {formatNumber(campaign.budgetPlan.totalPredictedViews)} expected views (80% band: {formatNumber(campaign.budgetPlan.totalIntervalLow)}–{formatNumber(campaign.budgetPlan.totalIntervalHigh)}) at {formatInr(campaign.budgetPlan.blendedCpm)} blended CPM.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-900">3. Trend &amp; Audit Synthesis</h3>
            <p className="mt-1.5 text-xs">{campaign.agents.trendScout.summary} {campaign.agents.campaignAuditor.summary}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-900">4. Risks, Uncertainty &amp; Approval</h3>
            <p className="mt-1.5 text-xs">
              {campaign.budgetPlan.simulatedDataNotice} Approval status: {campaign.approval ? `Approved by ${campaign.approval.approvedBy}` : 'Pending explicit manager sign-off'}.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h3 className="text-xs font-semibold text-slate-900">Included PDF Report Sections (12/12)</h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            01. Campaign overview · 02. Campaign objective · 03. Budget allocation · 04. Selected creators · 05. Expected performance · 06. Trend analysis · 07. Audit findings · 08. Prediction uncertainty · 09. Agent reasoning &amp; disagreements · 10. Risks and limitations · 11. Data sources &amp; governance · 12. Approval status
          </p>
        </div>
      </div>
    </div>
  );
}

export function ModelEvaluationView({
  evaluation,
  onRetrain,
  busy,
}: {
  evaluation: ModelEvaluationReport | null;
  onRetrain: () => Promise<void>;
  busy: boolean;
}) {
  if (!evaluation) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Tests 1–4" title="Data Sources & Model Evaluation" />
        <p className="text-sm text-slate-500">Loading evaluation report...</p>
      </div>
    );
  }

  const { datasetSummary, temporalEvaluation, baselineComparison, uncertaintyCalibration, campaignPlanEvaluation } =
    evaluation;

  const actualPredSeries = temporalEvaluation.samplePredictions.slice(-24).map((p) => ({
    label: p.postDate.slice(5),
    actualK: Math.round(p.actualViews / 1000),
    predK: Math.round(p.predictedViews / 1000),
    recentK: Math.round(p.baselineRecentAvg / 1000),
  }));

  const calibrationData = uncertaintyCalibration.buckets.map((b) => ({
    band: b.bandLabel,
    nominal: b.nominalPct,
    empirical: b.empiricalPct,
  }));

  const strategyData = [
    {
      metric: 'Pred. Views (K)',
      spendWise: Math.round(campaignPlanEvaluation.spendWiseStrategy.predictedViews / 1000),
      mostFollowed: Math.round(campaignPlanEvaluation.mostFollowedStrategy.predictedViews / 1000),
    },
    {
      metric: 'Engagements (100s)',
      spendWise: Math.round(campaignPlanEvaluation.spendWiseStrategy.predictedEngagements / 100),
      mostFollowed: Math.round(campaignPlanEvaluation.mostFollowedStrategy.predictedEngagements / 100),
    },
    {
      metric: 'Blended CPM (₹)',
      spendWise: campaignPlanEvaluation.spendWiseStrategy.blendedCpm,
      mostFollowed: campaignPlanEvaluation.mostFollowedStrategy.blendedCpm,
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Reproducible Validation Suite · Tests 1–4"
        title="Data Sources & Model Evaluation"
        description={`Artifact loaded from ${evaluation.artifactPath}. Trained ${formatShortDate(evaluation.trainedAt)} using strict chronological splitting with zero future leakage.`}
        actions={
          <button
            type="button"
            disabled={busy}
            onClick={onRetrain}
            className="inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Retraining...' : 'Retrain Model'}
          </button>
        }
      />

      <DisclosureBanner text={datasetSummary.dataOriginLabel + '. All error metrics, conformal coverages, and benchmark lifts below are computed directly from the held-out future post window — never hardcoded.'} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile
          label="Clean training / total posts"
          value={formatNumber(datasetSummary.totalPosts)}
          subtext={`${datasetSummary.duplicatesRemoved} deduped · ${datasetSummary.missingValuesImputed} imputed`}
        />
        <MetricTile
          label="MAE vs recent-avg baseline"
          value={`-${baselineComparison.maeReductionVsRecentAvgPct}%`}
          subtext={`-${baselineComparison.maeReductionVsProxyLlmPct}% vs zero-shot proxy`}
          tone="positive"
        />
        <MetricTile
          label="80% Conformal coverage"
          value={`${uncertaintyCalibration.empiricalCoveragePct}%`}
          subtext={`Target 80% (${datasetSummary.testPostCount} test posts)`}
          tone="accent"
        />
        <MetricTile
          label="Test 4 views uplift"
          value={`+${campaignPlanEvaluation.viewsLiftPct}%`}
          subtext={`+${campaignPlanEvaluation.engagementLiftPct}% engagements vs top-followers`}
          tone="positive"
        />
      </div>

      {/* Test 1 & Test 2 Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Tests 1 &amp; 2 — Temporal Evaluation &amp; Baseline Comparison
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Train: {temporalEvaluation.trainDateRange} ({datasetSummary.trainPostCount}) · Calibrate: {temporalEvaluation.calibrationDateRange} ({datasetSummary.calibrationPostCount}) · Test: {temporalEvaluation.testDateRange} ({datasetSummary.testPostCount})
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3">Model / Baseline</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">MAE (Views)</th>
                <th className="px-4 py-3 text-right">RMSE (Views)</th>
                <th className="px-4 py-3 text-right">MAPE</th>
                <th className="px-4 py-3 text-right">R² (log)</th>
                <th className="px-4 py-3 text-right">ER MAE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {temporalEvaluation.models.map((m) => (
                <tr key={m.modelName} className={m.role === 'Selected Primary' ? 'bg-blue-50/40' : ''}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{m.modelName}</p>
                    <p className="text-[11px] text-slate-500">{m.notes}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{m.role}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">{formatNumber(m.maeViews)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{formatNumber(m.rmseViews)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{m.mapePct}%</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{m.r2LogViews.toFixed(3)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">{m.engagementMaePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts: Actual vs Predicted + Test 3 Conformal Calibration */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900">Actual vs GBM predicted views (future test window)</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={actualPredSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="actualK" name="Actual Views (K)" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                <Line type="monotone" dataKey="predK" name="GBM Predicted (K)" stroke="#1D4ED8" strokeWidth={2.2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="recentK" name="Recent 5-Post Avg (K)" stroke="#94A3B8" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Test 3 — Conformal uncertainty calibration</h2>
          <p className="mt-0.5 text-xs text-slate-500">Nominal target vs empirical test-set coverage (%)</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={calibrationData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="band" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="nominal" name="Nominal Target %" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="empirical" name="Empirical Coverage %" fill="#5B4BE0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Test 4 + Feature Importances */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">
            Test 4 — SpendWise vs Most-Followed Strategy (₹10L)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            SpendWise ({campaignPlanEvaluation.spendWiseStrategy.creatorsSelected} creators) vs Most-Followed ({campaignPlanEvaluation.mostFollowedStrategy.creatorsSelected} creators)
          </p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={strategyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="spendWise" name="SpendWise Plan" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="mostFollowed" name="Most-Followed" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">GBM top feature importances (%)</h2>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={evaluation.featureImportances.slice(0, 7)} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="feature" width={150} tick={{ fontSize: 10, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="importancePct" name="Importance %" fill="#0F172A" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Honest Limitations & Data Governance */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Honest limitations</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
            {evaluation.honestLimitations.map((lim) => (
              <li key={lim}>• {lim}</li>
            ))}
          </ul>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Dataset governance registry</h2>
          </div>
          <div className="divide-y divide-slate-200">
            {evaluation.dataSources.map((src) => (
              <div key={src.name} className="p-4 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-slate-900">{src.name}</span>
                  <span className="text-slate-500">{src.status} · {src.license}</span>
                </div>
                <p className="mt-1 text-slate-600">{src.limitations}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Accessed: {src.accessDate} · Fields: {src.availableFields.slice(0, 6).join(', ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsAndDocsView({
  settings,
  health,
  onSaveSettings,
  busy,
}: {
  settings: PlatformSettings;
  health: HealthStatus | null;
  onSaveSettings: (patch: Partial<PlatformSettings>) => Promise<void>;
  busy: boolean;
}) {
  const [draft, setDraft] = useState<PlatformSettings>(settings);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaved(false);
    await onSaveSettings(draft);
    setSaved(true);
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Configuration & Architecture"
        title="Settings & Documentation"
        description="Configure workspace planning defaults and review backend API contracts and reproducibility documentation."
      />

      {saved && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          Workspace settings saved to disk.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">Planning defaults</h2>
          <div>
            <label className="block text-xs font-medium text-slate-600">Organization name</label>
            <input
              type="text"
              value={draft.organizationName}
              onChange={(e) => setDraft({ ...draft, organizationName: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">Default budget (INR)</label>
              <input
                type="number"
                step={50000}
                min={100000}
                value={draft.defaultBudgetInr}
                onChange={(e) => setDraft({ ...draft, defaultBudgetInr: Math.max(100000, Number(e.target.value) || 0) })}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Default risk tolerance</label>
              <select
                value={draft.defaultRiskTolerance}
                onChange={(e) => setDraft({ ...draft, defaultRiskTolerance: e.target.value as RiskTolerance })}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Conservative">Conservative</option>
                <option value="Balanced">Balanced</option>
                <option value="Aggressive">Aggressive</option>
              </select>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-600">
              <span>Default single-creator cap</span>
              <span className="font-mono tabular-nums">{draft.defaultSingleCreatorCapPct}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={60}
              step={5}
              value={draft.defaultSingleCreatorCapPct}
              onChange={(e) => setDraft({ ...draft, defaultSingleCreatorCapPct: Number(e.target.value) })}
              className="mt-2 w-full accent-[#1D4ED8]"
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleSave}
            className="rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Save Defaults
          </button>
        </div>

        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">Backend &amp; ML architecture summary</h2>
          {health && (
            <div className="grid grid-cols-2 gap-3 rounded-md bg-slate-50 p-4 text-xs">
              <div>
                <p className="text-slate-500">Loaded ML model</p>
                <p className="mt-0.5 font-semibold text-slate-900">{health.modelLoaded}</p>
              </div>
              <div>
                <p className="text-slate-500">Brief parser mode</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {health.geminiConfigured ? 'Gemini API + fallback' : 'Deterministic local mode'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Creators indexed</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900">{health.creatorsIndexed}</p>
              </div>
              <div>
                <p className="text-slate-500">Historical posts</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900">{formatNumber(health.postsIndexed)}</p>
              </div>
            </div>
          )}
          <div className="text-xs leading-relaxed text-slate-600">
            <p className="font-semibold text-slate-900">Core REST Endpoints</p>
            <ul className="mt-1.5 space-y-1 font-mono text-[11px] text-slate-700">
              <li>GET  /api/health</li>
              <li>GET  /api/campaigns · POST /api/campaigns</li>
              <li>POST /api/campaigns/parse-brief · POST /api/campaigns/analyze</li>
              <li>POST /api/agents/trend-scout · influencer-intel · campaign-auditor</li>
              <li>POST /api/budget/optimize · POST /api/campaigns/:id/simulate</li>
              <li>POST /api/campaigns/:id/simulate-nl · /approve · /reset</li>
              <li>GET  /api/models/evaluation · POST /api/models/retrain</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
