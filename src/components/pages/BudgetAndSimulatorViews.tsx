import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RefreshCw, RotateCcw } from 'lucide-react';
import type {
  AppPage,
  CampaignObjective,
  CampaignRecord,
  RiskTolerance,
} from '../../types.ts';
import {
  formatInr,
  formatInrCompact,
  formatNumber,
  formatNumberCompact,
  formatPct,
  formatShortDate,
} from '../../lib/format.ts';
import {
  AuditStatusText,
  DisclosureBanner,
  ErrorNotice,
  MetricTile,
  PageHeader,
} from '../ui/Primitives.tsx';

export function BudgetOptimizationView({
  campaign,
  onSimulate,
  busy,
  onNavigate,
}: {
  campaign: CampaignRecord;
  onSimulate: (params: {
    label: string;
    budgetInr: number;
    objective: CampaignObjective;
    riskTolerance: RiskTolerance;
    singleCreatorCapPct: number;
  }) => Promise<void>;
  busy: boolean;
  onNavigate: (page: AppPage) => void;
}) {
  const plan = campaign.budgetPlan;
  const [budget, setBudget] = useState(plan.totalBudgetInr);
  const [capPct, setCapPct] = useState(plan.singleCreatorCapPct);
  const [objective, setObjective] = useState<CampaignObjective>(plan.objectiveUsed);
  const [riskTolerance, setRiskTolerance] = useState<RiskTolerance>(plan.riskToleranceUsed);

  const chartData = plan.items.map((item) => ({
    creator: item.creatorId,
    spendK: Math.round(item.allocatedInr / 1000),
    viewsK: Math.round(item.predictedViews / 1000),
    cpm: item.estimatedCpm,
  }));

  const handleApply = () => {
    void onSimulate({
      label: `Optimize ₹${(budget / 100000).toFixed(1)}L (${objective})`,
      budgetInr: budget,
      objective,
      riskTolerance,
      singleCreatorCapPct: capPct,
    });
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Step 5 · Constrained Budget Allocation"
        title="Budget Optimization Engine"
        description={plan.allocationExplanation}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Open What-If Simulator
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <MetricTile label="Total budget" value={formatInrCompact(plan.totalBudgetInr)} subtext={formatInr(plan.totalBudgetInr)} />
        <MetricTile label="Allocated" value={formatInrCompact(plan.allocatedInr)} subtext={`${plan.utilizationPct}% utilized`} tone="accent" />
        <MetricTile label="Remaining reserve" value={formatInr(plan.remainingInr)} subtext="Strictly non-negative" />
        <MetricTile
          label="Expected views"
          value={formatNumberCompact(plan.totalPredictedViews)}
          subtext={`${formatNumberCompact(plan.totalIntervalLow)}–${formatNumberCompact(plan.totalIntervalHigh)} (80%)`}
        />
        <MetricTile label="Blended CPM" value={formatInr(plan.blendedCpm)} subtext={`${formatPct(plan.weightedEngagementRate)} weighted ER`} tone="positive" />
      </div>

      {/* Interactive Re-Optimization Controls */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Budget (INR)</span>
              <span className="font-mono tabular-nums">{formatInr(budget)}</span>
            </div>
            <input
              type="range"
              min={300000}
              max={2000000}
              step={50000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#1D4ED8]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Single-creator cap</span>
              <span className="font-mono tabular-nums">{capPct}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={60}
              step={5}
              value={capPct}
              onChange={(e) => setCapPct(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Objective</label>
            <select
              value={objective}
              onChange={(e) => setObjective(e.target.value as CampaignObjective)}
              className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              {(['Balanced', 'Reach', 'Engagement', 'Cost Efficiency'] as CampaignObjective[]).map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700">Risk tolerance</label>
              <select
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(e.target.value as RiskTolerance)}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
              >
                {(['Conservative', 'Balanced', 'Aggressive'] as RiskTolerance[]).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
            >
              {busy && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              Re-optimize
            </button>
          </div>
        </div>
      </div>

      <DisclosureBanner text={plan.simulatedDataNotice} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Creator-wise spend vs predicted views</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="creator" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="spendK" name="Allocated (₹K)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="viewsK" name="Pred. Views (K)" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Estimated CPM by selected creator (INR)</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="creator" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="cpm" name="Estimated CPM (₹)" fill="#5B4BE0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Allocation Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Allocation ledger ({plan.items.length} creators selected)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3">Creator</th>
                <th className="px-4 py-3">Deliverables</th>
                <th className="px-4 py-3 text-right">Allocation</th>
                <th className="px-4 py-3 text-right">Share</th>
                <th className="px-4 py-3 text-right">Pred. Views</th>
                <th className="px-4 py-3 text-right">Pred. Eng.</th>
                <th className="px-4 py-3 text-right">CPM</th>
                <th className="px-4 py-3">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {plan.items.map((item) => (
                <tr key={item.creatorId} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{item.handleAlias}</p>
                    <p className="text-[11px] text-slate-500">{item.platform} · {item.category}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.deliverables}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatInr(item.allocatedInr)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">{item.budgetSharePct}%</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1D4ED8]">
                    {formatNumber(item.predictedViews)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                    {formatNumber(item.predictedEngagements)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">{formatInr(item.estimatedCpm)}</td>
                  <td className="px-4 py-3"><AuditStatusText status={item.auditStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const SIM_EXAMPLES = [
  'Reduce the budget to ₹6,00,000',
  'Focus more on engagement than reach',
  'Why not CR-104?',
  'Replace CR-101 with CR-119',
  'Switch to conservative risk tolerance',
];

export function WhatIfSimulatorView({
  campaign,
  onSimulateNl,
  onSimulateParams,
  onResetOriginal,
  busy,
  lastAnswer,
  error,
  onNavigate,
}: {
  campaign: CampaignRecord;
  onSimulateNl: (instruction: string) => Promise<void>;
  onSimulateParams: (params: {
    label: string;
    budgetInr: number;
    objective: CampaignObjective;
    riskTolerance: RiskTolerance;
    excludedCreatorIds: string[];
    forcedIncludeCreatorIds: string[];
    singleCreatorCapPct: number;
  }) => Promise<void>;
  onResetOriginal: () => Promise<void>;
  busy: boolean;
  lastAnswer: string | null;
  error: string | null;
  onNavigate: (page: AppPage) => void;
}) {
  const [instruction, setInstruction] = useState('');
  const latestSim = campaign.simulations[0];
  const orig = campaign.originalBudgetPlan;
  const curr = campaign.budgetPlan;

  const excluded = latestSim?.parameters.excludedCreatorIds ?? [];
  const forced = latestSim?.parameters.forcedIncludeCreatorIds ?? [];

  const handleRunNl = async () => {
    if (!instruction.trim()) return;
    await onSimulateNl(instruction.trim());
    setInstruction('');
  };

  const toggleExclude = (id: string) => {
    const nextEx = excluded.includes(id) ? excluded.filter((x) => x !== id) : [...excluded, id];
    void onSimulateParams({
      label: excluded.includes(id) ? `Restore ${id}` : `Exclude ${id}`,
      budgetInr: curr.totalBudgetInr,
      objective: curr.objectiveUsed,
      riskTolerance: curr.riskToleranceUsed,
      excludedCreatorIds: nextEx,
      forcedIncludeCreatorIds: forced.filter((x) => x !== id),
      singleCreatorCapPct: curr.singleCreatorCapPct,
    });
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Step 6 · Interactive Recalculation"
        title="What-If Campaign Simulator"
        description="Test budget cuts, creator swaps, objective shifts, or risk rules. Every simulation recalculates directly from the trained GBM model and constrained optimizer while preserving the original baseline."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onResetOriginal}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Original
            </button>
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              Compare Plans
            </button>
          </div>
        }
      />

      {error && <ErrorNotice message={error} />}

      {/* Natural Language Command Input */}
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <label htmlFor="sim-input" className="block text-sm font-semibold text-slate-900">
          Ask a what-if question or issue a modification
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="sim-input"
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleRunNl();
            }}
            placeholder="e.g., Reduce the budget to ₹6,00,000 or Why not CR-104?"
            className="flex-1 rounded-md border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-[#1D4ED8]"
          />
          <button
            type="button"
            disabled={busy || instruction.trim().length < 3}
            onClick={handleRunNl}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
          >
            {busy && <RefreshCw className="h-4 w-4 animate-spin" />}
            Run Simulation
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Quick tests:</span>
          {SIM_EXAMPLES.map((cmd) => (
            <button
              key={cmd}
              type="button"
              disabled={busy}
              onClick={() => void onSimulateNl(cmd)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              {cmd}
            </button>
          ))}
        </div>

        {lastAnswer && (
          <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-xs leading-relaxed text-slate-800">
            <span className="font-semibold text-[#1D4ED8]">Simulator response: </span>
            {lastAnswer}
          </div>
        )}
      </div>

      {/* Live Delta Strip vs Original */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile
          label="Budget delta vs original"
          value={`${curr.allocatedInr - orig.allocatedInr >= 0 ? '+' : ''}${formatInrCompact(curr.allocatedInr - orig.allocatedInr)}`}
          subtext={`Now ${formatInr(curr.allocatedInr)} (orig ${formatInrCompact(orig.allocatedInr)})`}
        />
        <MetricTile
          label="Predicted views delta"
          value={`${curr.totalPredictedViews - orig.totalPredictedViews >= 0 ? '+' : ''}${formatNumberCompact(curr.totalPredictedViews - orig.totalPredictedViews)}`}
          subtext={`Now ${formatNumber(curr.totalPredictedViews)} views`}
          tone="accent"
        />
        <MetricTile
          label="Blended CPM delta"
          value={`${curr.blendedCpm - orig.blendedCpm >= 0 ? '+' : ''}${formatInr(curr.blendedCpm - orig.blendedCpm)}`}
          subtext={`Now ${formatInr(curr.blendedCpm)} (orig ${formatInr(orig.blendedCpm)})`}
        />
        <MetricTile
          label="Avg anomaly risk delta"
          value={`${curr.averageAnomalyScore - orig.averageAnomalyScore >= 0 ? '+' : ''}${(curr.averageAnomalyScore - orig.averageAnomalyScore).toFixed(2)}`}
          subtext={`Now ${curr.averageAnomalyScore.toFixed(2)} avg risk`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Exclude/Include Quick Roster Controls */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">Quick creator exclusion toggles</h2>
          <p className="mt-0.5 text-xs text-slate-500">Click any shortlisted creator to exclude and re-optimize immediately</p>
          <div className="mt-4 space-y-2">
            {campaign.recommendations.slice(0, 10).map((rec) => {
              const isEx = excluded.includes(rec.creator.creatorId);
              const inCurr = curr.items.some((i) => i.creatorId === rec.creator.creatorId);
              return (
                <div
                  key={rec.creator.creatorId}
                  className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900">{rec.creator.creatorId}</span>
                    <span className="ml-2 text-slate-500">{rec.creator.category} · {formatInr(rec.creator.estimatedFeeInr)}</span>
                    {inCurr && <span className="ml-2 font-medium text-[#1D4ED8]">Selected</span>}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleExclude(rec.creator.creatorId)}
                    className={`rounded border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                      isEx
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isEx ? 'Restore' : 'Exclude'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Simulation History */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-sm font-semibold text-slate-900">
            Simulation history ({campaign.simulations.length})
          </h2>
          <div className="mt-4 space-y-3">
            {campaign.simulations.length === 0 ? (
              <p className="text-xs text-slate-500">
                No simulations run yet. Try clicking one of the quick tests above to compare against the original plan.
              </p>
            ) : (
              campaign.simulations.map((sim) => (
                <div key={sim.id} className="rounded-md border border-slate-200 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{sim.label}</span>
                    <span className="text-[11px] text-slate-500">{formatShortDate(sim.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{sim.diffVsOriginal.summaryExplanation}</p>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                    Allocated {formatInr(sim.plan.allocatedInr)} · Views {formatNumber(sim.plan.totalPredictedViews)} · CPM {formatInr(sim.plan.blendedCpm)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CampaignComparisonView({
  campaign,
  onResetOriginal,
  onNavigate,
}: {
  campaign: CampaignRecord;
  onResetOriginal: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}) {
  const orig = campaign.originalBudgetPlan;
  const curr = campaign.budgetPlan;
  const origIds = new Set(orig.items.map((i) => i.creatorId));
  const currIds = new Set(curr.items.map((i) => i.creatorId));

  const added = curr.items.filter((i) => !origIds.has(i.creatorId));
  const removed = orig.items.filter((i) => !currIds.has(i.creatorId));

  const compareChart = [
    {
      metric: 'Allocated (₹L)',
      original: Number((orig.allocatedInr / 100000).toFixed(2)),
      updated: Number((curr.allocatedInr / 100000).toFixed(2)),
    },
    {
      metric: 'Pred. Views (L)',
      original: Number((orig.totalPredictedViews / 100000).toFixed(2)),
      updated: Number((curr.totalPredictedViews / 100000).toFixed(2)),
    },
    {
      metric: 'Engagements (10K)',
      original: Number((orig.totalPredictedEngagements / 10000).toFixed(2)),
      updated: Number((curr.totalPredictedEngagements / 10000).toFixed(2)),
    },
    {
      metric: 'Blended CPM (₹100s)',
      original: Number((orig.blendedCpm / 100).toFixed(2)),
      updated: Number((curr.blendedCpm / 100).toFixed(2)),
    },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Original vs Updated Plan"
        title="Campaign Comparison"
        description="Side-by-side comparison preserving the initial baseline allocation against your latest simulated strategy."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetOriginal}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Restore Original
            </button>
            <button
              type="button"
              onClick={() => onNavigate('approval')}
              className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
            >
              Proceed to Approval
            </button>
          </div>
        }
      />

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
            <tr>
              <th className="px-5 py-3">Dimension</th>
              <th className="px-5 py-3 text-right">Original Baseline</th>
              <th className="px-5 py-3 text-right">Current Plan</th>
              <th className="px-5 py-3 text-right">Difference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs font-mono tabular-nums">
            <tr>
              <td className="px-5 py-3 font-sans font-medium text-slate-900">Allocated Budget</td>
              <td className="px-5 py-3 text-right">{formatInr(orig.allocatedInr)}</td>
              <td className="px-5 py-3 text-right">{formatInr(curr.allocatedInr)}</td>
              <td className="px-5 py-3 text-right font-semibold text-slate-900">
                {curr.allocatedInr - orig.allocatedInr >= 0 ? '+' : ''}{formatInr(curr.allocatedInr - orig.allocatedInr)}
              </td>
            </tr>
            <tr>
              <td className="px-5 py-3 font-sans font-medium text-slate-900">Selected Creators</td>
              <td className="px-5 py-3 text-right">{orig.items.length}</td>
              <td className="px-5 py-3 text-right">{curr.items.length}</td>
              <td className="px-5 py-3 text-right font-semibold text-slate-900">
                {curr.items.length - orig.items.length >= 0 ? '+' : ''}{curr.items.length - orig.items.length}
              </td>
            </tr>
            <tr>
              <td className="px-5 py-3 font-sans font-medium text-slate-900">Predicted Total Views</td>
              <td className="px-5 py-3 text-right">{formatNumber(orig.totalPredictedViews)}</td>
              <td className="px-5 py-3 text-right text-[#1D4ED8]">{formatNumber(curr.totalPredictedViews)}</td>
              <td className="px-5 py-3 text-right font-semibold text-slate-900">
                {curr.totalPredictedViews - orig.totalPredictedViews >= 0 ? '+' : ''}{formatNumber(curr.totalPredictedViews - orig.totalPredictedViews)}
              </td>
            </tr>
            <tr>
              <td className="px-5 py-3 font-sans font-medium text-slate-900">Predicted Engagements</td>
              <td className="px-5 py-3 text-right">{formatNumber(orig.totalPredictedEngagements)}</td>
              <td className="px-5 py-3 text-right">{formatNumber(curr.totalPredictedEngagements)}</td>
              <td className="px-5 py-3 text-right font-semibold text-slate-900">
                {curr.totalPredictedEngagements - orig.totalPredictedEngagements >= 0 ? '+' : ''}{formatNumber(curr.totalPredictedEngagements - orig.totalPredictedEngagements)}
              </td>
            </tr>
            <tr>
              <td className="px-5 py-3 font-sans font-medium text-slate-900">Blended CPM</td>
              <td className="px-5 py-3 text-right">{formatInr(orig.blendedCpm)}</td>
              <td className="px-5 py-3 text-right">{formatInr(curr.blendedCpm)}</td>
              <td className="px-5 py-3 text-right font-semibold text-slate-900">
                {curr.blendedCpm - orig.blendedCpm >= 0 ? '+' : ''}{formatInr(curr.blendedCpm - orig.blendedCpm)}
              </td>
            </tr>
            <tr>
              <td className="px-5 py-3 font-sans font-medium text-slate-900">Avg Audit Anomaly Score</td>
              <td className="px-5 py-3 text-right">{orig.averageAnomalyScore.toFixed(2)}</td>
              <td className="px-5 py-3 text-right">{curr.averageAnomalyScore.toFixed(2)}</td>
              <td className="px-5 py-3 text-right font-semibold text-slate-900">
                {curr.averageAnomalyScore - orig.averageAnomalyScore >= 0 ? '+' : ''}{(curr.averageAnomalyScore - orig.averageAnomalyScore).toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900">Visual outcome comparison</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="original" name="Original Baseline" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="updated" name="Current Plan" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Roster changes</h2>
          <div className="text-xs">
            <p className="font-medium text-emerald-700">Added creators ({added.length})</p>
            <p className="mt-1 text-slate-600">
              {added.length ? added.map((a) => `${a.creatorId} (${formatInr(a.allocatedInr)})`).join(', ') : 'None added relative to baseline.'}
            </p>
          </div>
          <div className="border-t border-slate-200 pt-3 text-xs">
            <p className="font-medium text-rose-700">Removed creators ({removed.length})</p>
            <p className="mt-1 text-slate-600">
              {removed.length ? removed.map((r) => `${r.creatorId} (${formatInr(r.allocatedInr)})`).join(', ') : 'None removed relative to baseline.'}
            </p>
          </div>
          <div className="border-t border-slate-200 pt-3 text-xs">
            <p className="font-medium text-slate-900">Objective shift</p>
            <p className="mt-1 text-slate-600">
              {orig.objectiveUsed} ({orig.riskToleranceUsed}) → {curr.objectiveUsed} ({curr.riskToleranceUsed})
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
