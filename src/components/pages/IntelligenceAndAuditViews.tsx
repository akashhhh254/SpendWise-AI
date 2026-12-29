import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { AuditStatus, CampaignRecord, ContentCategory, TrendInsight } from '../../types.ts';
import { formatNumberCompact, formatPct } from '../../lib/format.ts';
import {
  AuditStatusText,
  DisclosureBanner,
  MetricTile,
  PageHeader,
} from '../ui/Primitives.tsx';

export function CampaignAuditView({
  campaign,
  onInspectCreator,
}: {
  campaign: CampaignRecord;
  onInspectCreator: (creatorId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'All' | AuditStatus>('All');

  const findings = campaign.recommendations;
  const clearCount = findings.filter((r) => r.audit.auditStatus === 'Clear').length;
  const reviewCount = findings.filter((r) => r.audit.auditStatus === 'Review Suggested').length;
  const verifyCount = findings.filter((r) => r.audit.auditStatus === 'Verification Required').length;

  const filtered = useMemo(
    () =>
      findings
        .filter((r) => (statusFilter === 'All' ? true : r.audit.auditStatus === statusFilter))
        .sort((a, b) => b.audit.anomalyScore - a.audit.anomalyScore),
    [findings, statusFilter]
  );

  const scatterData = findings.map((r) => ({
    creatorId: r.creator.creatorId,
    anomalyScore: r.audit.anomalyScore,
    predViewsK: Math.round(r.prediction.predictedViews / 1000),
    suitability: r.audit.brandSuitabilityScore,
    status: r.audit.auditStatus,
  }));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Agent 03 · Quality & Risk"
        title="Campaign Audit & Anomaly Signals"
        description="Statistical verification of engagement ratios, comment depth, view volatility, and missing metrics across the creator pool. Findings flag signals requiring verification — never accusations of fraud."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Creators audited" value={String(findings.length)} subtext="Full benchmark roster" />
        <MetricTile label="Clear profiles" value={String(clearCount)} subtext="Aligned with peer distributions" tone="positive" />
        <MetricTile label="Review suggested" value={String(reviewCount)} subtext="Moderate variance or partial data" tone="warning" />
        <MetricTile label="Verification required" value={String(verifyCount)} subtext="Request native Insights before spend" tone="warning" />
      </div>

      <DisclosureBanner text="Anomaly flags reflect statistical outliers (robust MAD z-scores, comment-to-like ratios, volatility CV, and reporting completeness). Always request native platform analytics before drawing conclusions." />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Anomaly score vs predicted reach (K views)</h2>
          <p className="mt-0.5 text-xs text-slate-500">Top-right profiles warrant Insights review before large spend</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  type="number"
                  dataKey="anomalyScore"
                  name="Anomaly Score"
                  domain={[0, 1]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  type="number"
                  dataKey="predViewsK"
                  name="Pred. Views (K)"
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <ZAxis type="number" dataKey="suitability" range={[45, 160]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                  formatter={(value: unknown, name: unknown) => [String(value), String(name)]}
                />
                <Scatter name="Creators" data={scatterData}>
                  {scatterData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.status === 'Verification Required'
                          ? '#DC2626'
                          : entry.status === 'Review Suggested'
                          ? '#D97706'
                          : '#1D4ED8'
                      }
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
            {(['All', 'Verification Required', 'Review Suggested', 'Clear'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
            {filtered.map((rec) => (
              <div key={rec.creator.creatorId} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onInspectCreator(rec.creator.creatorId)}
                      className="text-sm font-semibold text-slate-900 hover:text-[#1D4ED8]"
                    >
                      {rec.creator.handleAlias}
                    </button>
                    <p className="text-[11px] text-slate-500">
                      {rec.creator.platform} · Pred. {formatNumberCompact(rec.prediction.predictedViews)} views · Anomaly{' '}
                      <span className="font-mono font-semibold text-slate-800">{rec.audit.anomalyScore.toFixed(2)}</span> · Data quality{' '}
                      <span className="font-mono text-slate-800">{rec.audit.dataQualityScore}/100</span>
                    </p>
                  </div>
                  <AuditStatusText status={rec.audit.auditStatus} />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3 border-t border-slate-100 pt-2.5 text-[11px] font-mono tabular-nums text-slate-600">
                  <div>Like/View: <span className="text-slate-900">{formatPct(rec.audit.likeToViewRatio)}</span></div>
                  <div>Comment/Like: <span className="text-slate-900">{formatPct(rec.audit.commentToLikeRatio, 2)}</span></div>
                  <div>Volatility CV: <span className="text-slate-900">{rec.audit.viewVolatilityCv.toFixed(2)}</span></div>
                </div>

                {rec.audit.riskIndicators.length > 0 && (
                  <ul className="mt-2.5 space-y-1 text-xs text-slate-700">
                    {rec.audit.riskIndicators.map((ind) => (
                      <li key={ind}>• {ind}</li>
                    ))}
                  </ul>
                )}

                <p className="mt-2.5 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Action:</span> {rec.audit.recommendedAction}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TrendIntelligenceView({
  trends,
  campaign,
}: {
  trends: TrendInsight[];
  campaign: CampaignRecord;
}) {
  const [selectedTopic, setSelectedTopic] = useState<string>(
    campaign.agents.trendScout.matchedTrends[0]?.topic ?? trends[0]?.topic ?? ''
  );
  const [catFilter, setCatFilter] = useState<'All' | ContentCategory>('All');

  const filtered = useMemo(
    () =>
      trends
        .filter((t) => (catFilter === 'All' ? true : t.category === catFilter))
        .sort((a, b) => b.growthPct - a.growthPct),
    [trends, catFilter]
  );

  const activeTrend = trends.find((t) => t.topic === selectedTopic) ?? filtered[0] ?? null;
  const chartSeries = (activeTrend?.series ?? []).map((p) => ({
    week: p.weekStart.slice(5),
    actual: p.isForecast ? null : p.volumeIndex,
    forecast: p.isForecast ? p.volumeIndex : null,
    low: p.forecastLow ?? null,
    high: p.forecastHigh ?? null,
  }));

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Agent 01 · Time-Series Forecasting"
        title="Trend Intelligence"
        description="6-week forward topic forecasts generated via Holt’s Double Exponential Smoothing over 36-week historical benchmark series."
      />

      <DisclosureBanner text="These curves represent historical benchmark series simulated for offline reproducibility — not scraped live social platform trend feeds." />

      {activeTrend && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#5B4BE0]">{activeTrend.category} · {activeTrend.direction}</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900">{activeTrend.topic}</h2>
              </div>
              <div className="text-right font-mono tabular-nums">
                <p className={`text-lg font-semibold ${activeTrend.growthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {activeTrend.growthPct >= 0 ? '+' : ''}{activeTrend.growthPct}%
                </p>
                <p className="text-[11px] font-sans text-slate-500">Projected 6-week change</p>
              </div>
            </div>

            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
                  <Area type="monotone" dataKey="high" name="80% Upper Band" stroke="none" fill="#5B4BE0" fillOpacity={0.14} />
                  <Area type="monotone" dataKey="low" name="80% Lower Band" stroke="none" fill="#FFFFFF" fillOpacity={1} />
                  <Line type="monotone" dataKey="actual" name="Historical Index" stroke="#0F172A" strokeWidth={2.2} dot={{ r: 2.5 }} connectNulls />
                  <Line type="monotone" dataKey="forecast" name="Holt Forecast" stroke="#5B4BE0" strokeWidth={2.2} strokeDasharray="5 4" dot={{ r: 2.5 }} connectNulls />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-5 rounded-lg border border-slate-200 bg-white p-6 lg:col-span-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Forecast interpretation</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{activeTrend.explanation}</p>
            </div>
            <div className="space-y-2.5 border-t border-slate-200 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Current index</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">{activeTrend.currentIndex}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">6-week forecast</span>
                <span className="font-mono font-semibold text-[#5B4BE0] tabular-nums">{activeTrend.forecast6wIndex}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Uncertainty range</span>
                <span className="font-mono text-slate-800 tabular-nums">±{activeTrend.uncertaintyRangePct}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Forecast confidence</span>
                <span className="font-mono text-slate-800 tabular-nums">{activeTrend.confidenceScore}/100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <span className="text-right text-slate-700">Holt Smoothing</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter & Topic Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 w-fit">
          {(['All', 'Skincare & Beauty', 'College Lifestyle', 'Fitness & Sports', 'Tech & Gadgets', 'Travel & Outdoors', 'Finance & Study'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                catFilter === cat ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Topic</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Direction</th>
                  <th className="px-4 py-3 text-right">Current</th>
                  <th className="px-4 py-3 text-right">6-Wk Forecast</th>
                  <th className="px-4 py-3 text-right">Growth</th>
                  <th className="px-4 py-3 text-right">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((t) => {
                  const selected = activeTrend?.topic === t.topic;
                  return (
                    <tr
                      key={t.topic}
                      onClick={() => setSelectedTopic(t.topic)}
                      className={`cursor-pointer transition-colors ${selected ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}`}
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900">{t.topic}</td>
                      <td className="px-4 py-3 text-slate-600">{t.category}</td>
                      <td className={`px-4 py-3 font-medium ${t.direction === 'Rising' ? 'text-emerald-700' : t.direction === 'Cooling' ? 'text-rose-700' : 'text-slate-600'}`}>
                        {t.direction}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{t.currentIndex}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">{t.forecast6wIndex}</td>
                      <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${t.growthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {t.growthPct >= 0 ? '+' : ''}{t.growthPct}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{t.confidenceScore}/100</td>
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
