import { useState } from 'react';
import {
  Area,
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
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import type {
  AppPage,
  CampaignBrief,
  CampaignObjective,
  CampaignRecord,
  ContentCategory,
  ModelEvaluationReport,
  Platform,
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
  CampaignStatusText,
  DisclosureBanner,
  ErrorNotice,
  MetricTile,
  PageHeader,
} from '../ui/Primitives.tsx';

const ALL_CATEGORIES: ContentCategory[] = [
  'Skincare & Beauty',
  'College Lifestyle',
  'Tech & Gadgets',
  'Fitness & Sports',
  'Travel & Outdoors',
  'Finance & Study',
];

const ALL_PLATFORMS: Platform[] = ['Instagram Reels', 'YouTube Shorts', 'YouTube Long-form'];

export function DashboardView({
  campaigns,
  activeCampaign,
  evaluation,
  onSelectCampaign,
  onNavigate,
}: {
  campaigns: CampaignRecord[];
  activeCampaign: CampaignRecord | null;
  evaluation: ModelEvaluationReport | null;
  onSelectCampaign: (id: string) => void;
  onNavigate: (page: AppPage) => void;
}) {
  const totalBudgets = campaigns.reduce((s, c) => s + c.budgetPlan.totalBudgetInr, 0);
  const activeCount = campaigns.filter((c) => c.status !== 'Draft').length;
  const totalPredictedReach = activeCampaign?.budgetPlan.totalPredictedViews ?? 0;
  const avgSuitability = activeCampaign?.budgetPlan.averageSuitability ?? 0;
  const auditWarnings = activeCampaign?.budgetPlan.auditWarningCount ?? 0;

  const budgetChartData = (activeCampaign?.budgetPlan.items ?? []).map((item) => ({
    creator: item.creatorId,
    allocated: Math.round(item.allocatedInr / 1000),
    predictedViewsK: Math.round(item.predictedViews / 1000),
  }));

  const topTrend = activeCampaign?.agents.trendScout.matchedTrends[0];
  const trendChartData = (topTrend?.series ?? []).slice(-14).map((pt) => ({
    week: pt.weekStart.slice(5),
    actual: pt.isForecast ? null : pt.volumeIndex,
    forecast: pt.isForecast ? pt.volumeIndex : null,
    low: pt.forecastLow ?? null,
    high: pt.forecastHigh ?? null,
  }));

  const predActualData = (evaluation?.temporalEvaluation.samplePredictions ?? []).slice(-18).map((p) => ({
    label: p.postDate.slice(5),
    actualK: Math.round(p.actualViews / 1000),
    predK: Math.round(p.predictedViews / 1000),
  }));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Campaign Portfolio Overview"
        title="SpendWise Command Dashboard"
        description="Portfolio-level budget utilization, ML-predicted reach, trend momentum, and creator audit signals across saved campaigns."
        actions={
          <button
            type="button"
            onClick={() => onNavigate('new-campaign')}
            className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
          >
            Create Campaign
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      <DisclosureBanner text="Metrics reflect trained GBM inference over a calibrated synthetic benchmark dataset and simulated INR rate cards. Predicted views are expected baselines, not guaranteed impressions." />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile
          label="Total campaigns"
          value={String(campaigns.length)}
          subtext={`${activeCount} analyzed · ${campaigns.filter((c) => c.status === 'Approved').length} approved`}
        />
        <MetricTile
          label="Total planned budgets"
          value={formatInrCompact(totalBudgets)}
          subtext={formatInr(totalBudgets)}
        />
        <MetricTile
          label="Active campaign pred. reach"
          value={formatNumberCompact(totalPredictedReach)}
          subtext={
            activeCampaign
              ? `${formatPct(activeCampaign.budgetPlan.weightedEngagementRate)} weighted ER`
              : 'Select a campaign'
          }
          tone="accent"
        />
        <MetricTile
          label="Avg suitability / warnings"
          value={`${avgSuitability}/100`}
          subtext={`${auditWarnings} audit warning${auditWarnings === 1 ? '' : 's'} in selected roster`}
          tone={auditWarnings > 0 ? 'warning' : 'positive'}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Budget distribution &amp; expected reach (₹K vs K views)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {activeCampaign ? activeCampaign.brief.title : 'No campaign selected'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budget')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              View optimizer
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="creator" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="allocated" name="Allocated (₹K)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="predictedViewsK" name="Pred. Views (K)" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Top matched trend: {topTrend?.topic ?? '—'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {topTrend ? `${topTrend.direction} · ${topTrend.growthPct >= 0 ? '+' : ''}${topTrend.growthPct}% 6-week forecast` : 'Holt smoothing series'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('trends')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              All trends
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Area type="monotone" dataKey="high" name="80% High" stroke="none" fill="#5B4BE0" fillOpacity={0.12} />
                <Line type="monotone" dataKey="actual" name="Historical Index" stroke="#0F172A" strokeWidth={2} dot={{ r: 2 }} connectNulls />
                <Line type="monotone" dataKey="forecast" name="6-Wk Forecast" stroke="#5B4BE0" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2 }} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 + Saved Campaigns Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Predicted vs actual views (held-out test posts)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Chronological test split · K views
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('evaluation')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Validation
            </button>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={predActualData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="actualK" name="Actual (K)" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                <Line type="monotone" dataKey="predK" name="GBM Predicted (K)" stroke="#1D4ED8" strokeWidth={2} dot={{ r: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Saved campaign plans</h2>
            <span className="text-xs text-slate-500">{campaigns.length} total</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Campaign</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Budget</th>
                  <th className="px-4 py-2.5 text-right">Pred. Views</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {campaigns.map((camp) => {
                  const isActive = activeCampaign?.id === camp.id;
                  return (
                    <tr key={camp.id} className={isActive ? 'bg-blue-50/40' : 'hover:bg-slate-50'}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{camp.brief.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {camp.id} · {camp.brief.productCategory} · {formatShortDate(camp.updatedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <CampaignStatusText status={camp.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                        {formatInrCompact(camp.budgetPlan.allocatedInr)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                        {formatNumber(camp.budgetPlan.totalPredictedViews)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCampaign(camp.id);
                            onNavigate('recommendations');
                          }}
                          className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                        >
                          {isActive ? 'Open' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

const PROMPT_PRESETS = [
  {
    label: 'College Sunscreen Launch (₹10L)',
    prompt:
      'We are launching a sunscreen product for college students in India. Our total marketing budget is ₹10,00,000. We want maximum reach and engagement, especially among college students aged 18–25.',
  },
  {
    label: 'Student Study App (₹6L)',
    prompt:
      'We want to launch an AI study planner app for engineering and design students across India. Budget is ₹6,00,000. Prioritize engagement and cost efficiency across YouTube Shorts and Instagram Reels.',
  },
  {
    label: 'Outdoor Running Apparel (₹8L)',
    prompt:
      'Promote sweat-resistant running apparel and outdoor summer essentials to Indian university athletes aged 18–26 with a ₹8,00,000 budget, focusing on reach and authentic fitness engagement.',
  },
];

export function NewCampaignView({
  onParseAndCreate,
  busy,
  error,
}: {
  onParseAndCreate: (prompt: string, runImmediately: boolean) => Promise<void>;
  busy: boolean;
  error: string | null;
}) {
  const [prompt, setPrompt] = useState(PROMPT_PRESETS[0].prompt);

  const handleSubmit = async (runImmediately: boolean) => {
    if (prompt.trim().length < 12) return;
    await onParseAndCreate(prompt.trim(), runImmediately);
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Step 1 · Campaign Creation"
        title="Describe your campaign goal"
        description="Write your objective, target audience, geography, and INR budget in natural language. SpendWise converts your input into a structured brief and coordinates all three specialist agents."
      />

      {error && <ErrorNotice message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
          <label htmlFor="campaign-prompt" className="block text-sm font-semibold text-slate-900">
            Natural-language campaign goal
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Include product category, audience, preferred platforms, and total INR budget (e.g., ₹10,00,000 or ₹6 lakh).
          </p>
          <textarea
            id="campaign-prompt"
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="We are launching a sunscreen product for college students in India..."
            className="mt-3 w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-[#1D4ED8]"
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Presets:</span>
            {PROMPT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPrompt(preset.prompt)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              disabled={busy || prompt.trim().length < 12}
              onClick={() => handleSubmit(true)}
              className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
            >
              {busy ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {busy ? 'Running Three-Agent Analysis...' : 'Analyze & Optimize Plan'}
            </button>
            <button
              type="button"
              disabled={busy || prompt.trim().length < 12}
              onClick={() => handleSubmit(false)}
              className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              Draft Brief First
            </button>
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-4">
          <h2 className="text-sm font-semibold text-slate-900">What happens when you run analysis</h2>
          <ul className="space-y-3 text-xs leading-relaxed text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
              <span>Brief parser extracts category, audience, budget, constraints, and missing assumptions.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B4BE0]" />
              <span>Trend Scout runs Holt smoothing on 36-week topic benchmarks to match rising angles.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
              <span>Influencer Intel executes the trained GBM model for views, ER, and 80% conformal ranges.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-700" />
              <span>Campaign Auditor checks engagement anomalies and flags profiles needing verification.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>Constrained optimizer allocates funds strictly within budget with diversification caps.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export function CampaignBriefView({
  campaign,
  onSaveBrief,
  busy,
  error,
  onNavigate,
}: {
  campaign: CampaignRecord;
  onSaveBrief: (brief: CampaignBrief) => Promise<void>;
  busy: boolean;
  error: string | null;
  onNavigate: (page: AppPage) => void;
}) {
  const [draft, setDraft] = useState<CampaignBrief>(campaign.brief);
  const [savedFlag, setSavedFlag] = useState(false);

  const toggleCategory = (cat: ContentCategory) => {
    const exists = draft.preferredCategories.includes(cat);
    const next = exists
      ? draft.preferredCategories.filter((c) => c !== cat)
      : [...draft.preferredCategories, cat];
    if (next.length > 0) setDraft({ ...draft, preferredCategories: next });
  };

  const togglePlatform = (plat: Platform) => {
    const exists = draft.preferredPlatforms.includes(plat);
    const next = exists
      ? draft.preferredPlatforms.filter((p) => p !== plat)
      : [...draft.preferredPlatforms, plat];
    if (next.length > 0) setDraft({ ...draft, preferredPlatforms: next });
  };

  const handleSave = async () => {
    setSavedFlag(false);
    await onSaveBrief(draft);
    setSavedFlag(true);
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Step 2 · AI Campaign Brief"
        title={draft.title}
        description={`Extracted via ${draft.parserMode === 'gemini' ? 'Gemini structured parser' : 'deterministic local NLP parser'}. Edit any parameter below and re-run the three-agent orchestrator.`}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('agents')}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            View Agent Activity
          </button>
        }
      />

      {error && <ErrorNotice message={error} />}
      {savedFlag && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          Brief updated and all three agents recalculated recommendations and budget allocation.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">Campaign title</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Product name</label>
              <input
                type="text"
                value={draft.productName}
                onChange={(e) => setDraft({ ...draft, productName: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Product category</label>
              <select
                value={draft.productCategory}
                onChange={(e) => setDraft({ ...draft, productCategory: e.target.value as ContentCategory })}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Total budget (INR)</label>
              <input
                type="number"
                min={50000}
                step={50000}
                value={draft.budgetInr}
                onChange={(e) => setDraft({ ...draft, budgetInr: Math.max(50000, Number(e.target.value) || 0) })}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Campaign objective</label>
              <select
                value={draft.objective}
                onChange={(e) => setDraft({ ...draft, objective: e.target.value as CampaignObjective })}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {(['Balanced', 'Reach', 'Engagement', 'Cost Efficiency'] as CampaignObjective[]).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Risk tolerance</label>
              <select
                value={draft.riskTolerance}
                onChange={(e) => setDraft({ ...draft, riskTolerance: e.target.value as RiskTolerance })}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {(['Conservative', 'Balanced', 'Aggressive'] as RiskTolerance[]).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Age range</label>
              <input
                type="text"
                value={draft.ageRange}
                onChange={(e) => setDraft({ ...draft, ageRange: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Geography</label>
              <input
                type="text"
                value={draft.geography}
                onChange={(e) => setDraft({ ...draft, geography: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">Target audience</label>
            <input
              type="text"
              value={draft.targetAudience}
              onChange={(e) => setDraft({ ...draft, targetAudience: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600">Preferred platforms</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_PLATFORMS.map((p) => {
                const active = draft.preferredPlatforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600">Preferred creator categories</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((c) => {
                const active = draft.preferredCategories.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCategory(c)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              disabled={busy}
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
            >
              {busy && <RefreshCw className="h-4 w-4 animate-spin" />}
              Save &amp; Re-Run Analysis
            </button>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Relevant topics</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {draft.relevantTopics.join(' · ')}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Campaign assumptions</h3>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600">
              {draft.assumptions.map((a) => (
                <li key={a}>• {a}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Missing info &amp; clarifications</h3>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600">
              {draft.missingInformation.map((m) => (
                <li key={m}>• {m}</li>
              ))}
              {draft.clarificationQuestions.map((q) => (
                <li key={q} className="text-slate-700">? {q}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
