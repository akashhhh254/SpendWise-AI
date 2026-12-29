import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, LineChart, Search, ShieldCheck, TrendingUp } from 'lucide-react';
import type { AppPage, CampaignRecord, CreatorRecommendation } from '../../types.ts';
import type { CreatorDetailResponse } from '../../lib/api.ts';
import {
  formatInr,
  formatNumber,
  formatNumberCompact,
  formatPct,
  formatShortDate,
} from '../../lib/format.ts';
import {
  AuditStatusText,
  DisclosureBanner,
  LoadingRows,
  MetricTile,
  PageHeader,
} from '../ui/Primitives.tsx';

export function AgentActivityView({
  campaign,
  onNavigate,
}: {
  campaign: CampaignRecord;
  onNavigate: (page: AppPage) => void;
}) {
  const { trendScout, influencerIntel, campaignAuditor, disagreements, orchestratorSynthesis } =
    campaign.agents;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Step 3 · Multi-Agent Execution"
        title="Three-Agent Analysis & Disagreements"
        description={orchestratorSynthesis}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('recommendations')}
            className="inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
          >
            View Ranked Shortlist
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5B4BE0]">Agent 01 · Completed</span>
            <TrendingUp className="h-4 w-4 text-[#5B4BE0]" />
          </div>
          <h2 className="mt-2.5 text-lg font-semibold text-slate-900">Trend Scout</h2>
          <p className="mt-1 text-xs text-slate-500">{trendScout.method}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{trendScout.summary}</p>
          <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-600">
            Top matches:{' '}
            <span className="font-medium text-slate-900">
              {trendScout.matchedTrends
                .slice(0, 3)
                .map((t) => t.topic)
                .join(' · ')}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1D4ED8]">Agent 02 · Completed</span>
            <LineChart className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <h2 className="mt-2.5 text-lg font-semibold text-slate-900">Influencer Intel</h2>
          <p className="mt-1 text-xs text-slate-500">{influencerIntel.modelName}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{influencerIntel.summary}</p>
          <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-600">
            Evaluated: <span className="font-mono font-semibold text-slate-900">{influencerIntel.evaluatedCount}</span> creators · Avg vs baseline:{' '}
            <span className="font-mono font-semibold text-slate-900">
              {influencerIntel.avgPredictedLiftPct >= 0 ? '+' : ''}
              {influencerIntel.avgPredictedLiftPct}%
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Agent 03 · Completed</span>
            <ShieldCheck className="h-4 w-4 text-slate-700" />
          </div>
          <h2 className="mt-2.5 text-lg font-semibold text-slate-900">Campaign Auditor</h2>
          <p className="mt-1 text-xs text-slate-500">Robust MAD z-scores · Volatility · Completeness</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{campaignAuditor.summary}</p>
          <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span className="font-medium text-emerald-700">{campaignAuditor.clearCount} Clear</span> ·{' '}
            <span className="font-medium text-amber-700">{campaignAuditor.reviewCount} Review</span> ·{' '}
            <span className="font-medium text-rose-700">{campaignAuditor.verificationCount} Verification</span>
          </div>
        </div>
      </div>

      {/* Explicit Disagreement Resolution Section */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Resolved inter-agent disagreements ({disagreements.length})
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Cases where Trend Scout, Influencer Intel, and Campaign Auditor surfaced conflicting signals — showing how the orchestrator adjudicated each trade-off.
          </p>
        </div>

        {disagreements.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
            No material conflicts detected between agent outputs under the current brief settings.
          </div>
        ) : (
          <div className="space-y-4">
            {disagreements.map((d) => (
              <div key={d.id} className="rounded-lg border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
                  <div className="text-sm font-semibold text-slate-900">
                    {d.creatorId} · {d.topicOrContext}
                  </div>
                  <div className="text-xs font-medium text-slate-600">
                    Action: <span className="text-slate-900">{d.actionTaken}</span>
                    {d.alternativeCreatorId && ` · Alternative: ${d.alternativeCreatorId}`}
                  </div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs leading-relaxed">
                  <div>
                    <p className="font-semibold text-[#5B4BE0]">Trend Scout</p>
                    <p className="mt-1 text-slate-600">{d.trendScoutView}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1D4ED8]">Influencer Intel</p>
                    <p className="mt-1 text-slate-600">{d.influencerIntelView}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">Campaign Auditor</p>
                    <p className="mt-1 text-slate-600">{d.campaignAuditorView}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-md bg-slate-50 px-4 py-3 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Resolution: </span>
                  {d.resolution}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function RecommendationsView({
  campaign,
  onInspectCreator,
  onNavigate,
}: {
  campaign: CampaignRecord;
  onInspectCreator: (creatorId: string) => void;
  onNavigate: (page: AppPage) => void;
}) {
  const [filter, setFilter] = useState<'All' | 'Recommended' | 'Alternative' | 'Downgraded'>('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'views' | 'cpm' | 'er'>('score');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaign.recommendations
      .filter((r) => {
        if (filter !== 'All' && r.status !== filter) return false;
        if (!q) return true;
        return (
          r.creator.creatorId.toLowerCase().includes(q) ||
          r.creator.handleAlias.toLowerCase().includes(q) ||
          r.creator.category.toLowerCase().includes(q) ||
          r.creator.platform.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'views') return b.prediction.predictedViews - a.prediction.predictedViews;
        if (sortBy === 'cpm') return a.estimatedCpm - b.estimatedCpm;
        if (sortBy === 'er') return b.prediction.predictedEngagementRate - a.prediction.predictedEngagementRate;
        return b.compositeScore - a.compositeScore;
      });
  }, [campaign.recommendations, filter, search, sortBy]);

  const allocatedIds = new Set(campaign.budgetPlan.items.map((i) => i.creatorId));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Step 4 · Ranked Shortlist"
        title="Influencer Recommendations"
        description={`Transparent multi-criteria ranking combining GBM predictions, audience fit, trend alignment, cost efficiency, and audit safety for ${campaign.brief.title}.`}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap"
          >
            Optimize Budget
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {(['All', 'Recommended', 'Alternative', 'Downgraded'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, category, platform..."
              className="rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-[#1D4ED8]"
            />
          </div>
          <select
            aria-label="Sort recommendations"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="score">Sort: Composite score</option>
            <option value="views">Sort: Predicted views</option>
            <option value="er">Sort: Engagement rate</option>
            <option value="cpm">Sort: Lowest CPM</option>
          </select>
        </div>
      </div>

      <DisclosureBanner text="Creator identities are anonymized per hackathon privacy guidelines. Collaboration fees (INR) are simulated planning estimates." />

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-3">Rank / Creator</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Score</th>
                <th className="px-4 py-3 text-right">Hist. Avg</th>
                <th className="px-4 py-3 text-right">Pred. Views (80% Band)</th>
                <th className="px-4 py-3 text-right">Pred. ER</th>
                <th className="px-4 py-3 text-right">Est. Fee / CPM</th>
                <th className="px-4 py-3">Audit</th>
                <th className="px-4 py-3 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((rec: CreatorRecommendation) => {
                const inPlan = allocatedIds.has(rec.creator.creatorId);
                return (
                  <tr key={rec.creator.creatorId} className={inPlan ? 'bg-blue-50/35 hover:bg-blue-50/60' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        #{rec.rank} · {rec.creator.handleAlias}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {rec.creator.platform} · {rec.creator.category} · Rel {rec.audienceRelevanceScore}/100
                        {inPlan ? ' · In Budget Plan' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700 whitespace-nowrap">
                      {rec.status}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F172A]">
                      {rec.compositeScore}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-600">
                      {formatNumberCompact(rec.prediction.historicalAvgViews)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      <span className="font-semibold text-[#1D4ED8]">
                        {formatNumber(rec.prediction.predictedViews)}
                      </span>
                      <p className="text-[10px] text-slate-500">
                        {formatNumberCompact(rec.prediction.intervalLow)}–{formatNumberCompact(rec.prediction.intervalHigh)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800">
                      {formatPct(rec.prediction.predictedEngagementRate)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      <span className="text-slate-900">{formatInr(rec.creator.estimatedFeeInr)}</span>
                      <p className="text-[10px] text-slate-500">{formatInr(rec.estimatedCpm)} CPM</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <AuditStatusText status={rec.audit.auditStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectCreator(rec.creator.creatorId)}
                        className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                      >
                        Inspect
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
  );
}

export function CreatorDetailView({
  campaign,
  detail,
  loading,
  selectedCreatorId,
  onSelectCreatorId,
}: {
  campaign: CampaignRecord;
  detail: CreatorDetailResponse | null;
  loading: boolean;
  selectedCreatorId: string;
  onSelectCreatorId: (id: string) => void;
}) {
  const rec = campaign.recommendations.find((r) => r.creator.creatorId === selectedCreatorId);

  if (loading || !detail) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Influencer Intel Deep Dive" title="Creator Detail & Prediction" />
        <LoadingRows count={6} />
      </div>
    );
  }

  const { creator, prediction, audit, posts } = detail;
  const chartData = posts.map((p) => ({
    date: p.postDate.slice(5),
    viewsK: Math.round(p.views / 1000),
    erPct: Number((p.engagementRate * 100).toFixed(2)),
  }));

  const contribData = prediction.featureContributions.map((c) => ({
    feature: c.feature.replace('Platform: ', '').replace('Category: ', ''),
    impact: c.impactPct,
  }));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={`Creator Profile · ${creator.creatorId}`}
        title={creator.handleAlias}
        description={`${creator.platform} · ${creator.category} · ${creator.region} · Audience primary age ${creator.audienceAgePrimary} (${Math.round(creator.audienceCollegeShare * 100)}% college share)`}
        actions={
          <select
            aria-label="Switch creator profile"
            value={selectedCreatorId}
            onChange={(e) => onSelectCreatorId(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
          >
            {campaign.recommendations.map((r) => (
              <option key={r.creator.creatorId} value={r.creator.creatorId}>
                #{r.rank} · {r.creator.creatorId} ({r.creator.category})
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile
          label="Predicted next-post views"
          value={formatNumber(prediction.predictedViews)}
          subtext={`80% band: ${formatNumberCompact(prediction.intervalLow)}–${formatNumberCompact(prediction.intervalHigh)}`}
          tone="accent"
        />
        <MetricTile
          label="Predicted engagement rate"
          value={formatPct(prediction.predictedEngagementRate)}
          subtext={`~${formatNumber(prediction.predictedEngagements)} engagements`}
        />
        <MetricTile
          label="Historical baseline (avg)"
          value={formatNumber(prediction.historicalAvgViews)}
          subtext={`${prediction.deltaVsBaselinePct >= 0 ? '+' : ''}${prediction.deltaVsBaselinePct}% predicted delta`}
        />
        <MetricTile
          label="Audit anomaly score"
          value={audit.anomalyScore.toFixed(2)}
          subtext={`${audit.auditStatus} · Data quality ${audit.dataQualityScore}/100`}
          tone={audit.auditStatus === 'Clear' ? 'positive' : 'warning'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900">Historical post views &amp; engagement trend</h2>
          <p className="mt-0.5 text-xs text-slate-500">Last {posts.length} chronological benchmark posts</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#5B4BE0' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="viewsK" name="Views (K)" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="erPct" name="ER (%)" stroke="#5B4BE0" strokeWidth={2} dot={{ r: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Prediction feature contributions</h2>
          <p className="mt-0.5 text-xs text-slate-500">Impact vs training feature mean (% views)</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={contribData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="feature" width={125} tick={{ fontSize: 10, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="impact" name="Impact (%)" radius={[0, 3, 3, 0]}>
                  {contribData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.impact >= 0 ? '#1D4ED8' : '#D97706'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Explanation + Audit Card */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">ML Prediction &amp; Rationale</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{prediction.explanation}</p>
          {rec && (
            <p className="mt-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">Trade-off:</span> {rec.tradeOffNote}
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs">
            <div>
              <span className="text-slate-500">Model artifact</span>
              <p className="mt-0.5 font-medium text-slate-900">GBM Ensemble</p>
            </div>
            <div>
              <span className="text-slate-500">Confidence level</span>
              <p className="mt-0.5 font-medium text-slate-900">{prediction.modelConfidence}</p>
            </div>
            <div>
              <span className="text-slate-500">Est. collaboration fee</span>
              <p className="mt-0.5 font-mono font-medium text-slate-900">{formatInr(creator.estimatedFeeInr)}</p>
            </div>
            <div>
              <span className="text-slate-500">Recent 5-post avg</span>
              <p className="mt-0.5 font-mono font-medium text-slate-900">{formatNumber(prediction.recent5AvgViews)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Campaign Auditor Findings</h2>
            <AuditStatusText status={audit.auditStatus} />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{audit.explanation}</p>
          {audit.riskIndicators.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-xs text-amber-800">
              {audit.riskIndicators.map((ind) => (
                <li key={ind}>• {ind}</li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t border-slate-200 pt-4 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">Recommended action: </span>
            {audit.recommendedAction}
          </div>
        </div>
      </div>

      {/* Recent Historical Posts */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Recent chronological post history</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Format</th>
                <th className="px-4 py-2.5">Topic</th>
                <th className="px-4 py-2.5 text-right">Views</th>
                <th className="px-4 py-2.5 text-right">Likes</th>
                <th className="px-4 py-2.5 text-right">Comments</th>
                <th className="px-4 py-2.5 text-right">ER</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {[...posts].reverse().slice(0, 10).map((p) => (
                <tr key={p.postId} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-sans text-slate-700">{formatShortDate(p.postDate)}</td>
                  <td className="px-4 py-2.5 font-sans text-slate-600">{p.postFormat}</td>
                  <td className="px-4 py-2.5 font-sans text-slate-700">{p.topic}</td>
                  <td className="px-4 py-2.5 text-right text-slate-900">{formatNumber(p.views)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatNumber(p.likes)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatNumber(p.comments)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-800">{formatPct(p.engagementRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
