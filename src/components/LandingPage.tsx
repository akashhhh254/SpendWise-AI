import { ArrowRight, CheckCircle2, LineChart, ShieldCheck, TrendingUp } from 'lucide-react';
import type { ModelEvaluationReport } from '../types.ts';
import { formatInr, formatNumber, formatNumberCompact } from '../lib/format.ts';

interface LandingPageProps {
  evaluation: ModelEvaluationReport | null;
  onEnterWorkspace: (initialPage?: 'dashboard' | 'new-campaign' | 'evaluation') => void;
}

export function LandingPage({ evaluation, onEnterWorkspace }: LandingPageProps) {
  const test4 = evaluation?.campaignPlanEvaluation;
  const gbm = evaluation?.temporalEvaluation.models[0];
  const recentAvg = evaluation?.temporalEvaluation.models.find((m) =>
    m.modelName.includes('Recent 5-Post')
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            SpendWise AI
          </button>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#platform" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#agents" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Agents
            </a>
            <a href="#evaluation" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Evaluation
            </a>
            <a href="#workflow" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Split */}
        <section id="platform" className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
            <div className="grid items-stretch gap-12 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-medium tracking-wide text-slate-500">
                  EnCode 2027 · UDGAM, IIT Guwahati · Live2.ai Problem Statement
                </p>
                <h1 className="mt-4 text-[clamp(2.25rem,3.6vw,3.4rem)] font-bold leading-[1.08] tracking-tight text-[#0F172A]">
                  Spend smarter. Predict before you invest.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                  Describe a creator campaign in plain language. SpendWise AI coordinates Trend Scout, a chronologically trained ML forecaster, and an anomaly auditor to build an explainable, budget-bounded investment plan.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('new-campaign')}
                    className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
                  >
                    Plan a Campaign
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('evaluation')}
                    className="inline-flex items-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    Inspect Model Validation
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <img
                    src="/src/assets/images/hero_campaign_intelligence_1798511435228.jpg"
                    alt="Enterprise marketing strategy team reviewing creator campaign allocations"
                    referrerPolicy="no-referrer"
                    className="h-full min-h-[300px] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Full-width Proof Strip directly below hero */}
            <div className="mt-14 grid grid-cols-2 gap-6 border-t border-slate-200 pt-10 md:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Views lift vs top-followers</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {test4 ? `+${test4.viewsLiftPct}%` : '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Same ₹10,00,000 benchmark budget</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Engagement uplift</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                  {test4 ? `+${test4.engagementLiftPct}%` : '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Predicted engagements on test set</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">80% interval empirical coverage</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {evaluation ? `${evaluation.uncertaintyCalibration.empiricalCoveragePct}%` : '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Split-conformal calibration ({evaluation?.datasetSummary.testPostCount ?? 0} future posts)
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Blended CPM reduction</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                  {test4 ? `-${test4.cpmImprovementPct}%` : '—'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {test4 ? `${formatInr(test4.spendWiseStrategy.blendedCpm)} vs ${formatInr(test4.mostFollowedStrategy.blendedCpm)}` : 'Pending model load'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Specialist Agents — Asymmetric Editorial Grid */}
        <section id="agents" className="border-b border-slate-200 py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-500">01. Multi-Agent Architecture</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
                Three specialist agents behind one decision workspace
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Rather than operating isolated chatbots, the central orchestrator executes all three analytical agents together, surfaces disagreements transparently, and grounds every number in trained models or deterministic math.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-12">
              {/* Primary ML Agent spans 7 columns */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-7 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[#1D4ED8]">Agent 02 · Primary ML Engine</span>
                    <LineChart className="h-5 w-5 text-[#1D4ED8]" />
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-[#0F172A]">Influencer Intel</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Predicts expected views and engagement rates for every creator using a genuinely trained Gradient Boosted Trees model fit chronologically on lagged historical features — never zero-shot LLM guessing.
                  </p>
                </div>
                <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200 pt-5 text-xs">
                  <div>
                    <p className="text-slate-500">Primary model MAE</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {gbm ? `${formatNumber(gbm.maeViews)} views` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Recent avg baseline</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-700 tabular-nums">
                      {recentAvg ? `${formatNumber(recentAvg.maeViews)} views` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Log-views R²</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {gbm ? gbm.r2LogViews.toFixed(3) : '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-6 lg:col-span-5">
                <div className="flex-1 rounded-lg border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-[#5B4BE0]">Agent 01 · Forecasting</span>
                    <TrendingUp className="h-5 w-5 text-[#5B4BE0]" />
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#0F172A]">Trend Scout</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Applies Holt’s Double Exponential Smoothing to 36-week topic indices to project emerging categories 6 weeks ahead with explicit uncertainty bands.
                  </p>
                </div>

                <div className="flex-1 rounded-lg border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-semibold text-slate-700">Agent 03 · Risk &amp; Quality</span>
                    <ShieldCheck className="h-5 w-5 text-slate-700" />
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#0F172A]">Campaign Auditor</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Flags unusual like-to-view ratios, shallow comment depth, erratic volatility, and missing reporting fields without making unsubstantiated fraud accusations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Flagship Case Study + Visual */}
        <section id="evaluation" className="border-b border-slate-200 bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid items-stretch gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="h-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <img
                    src="/src/assets/images/skincare_campaign_scene_1798511435383.jpg"
                    alt="Minimalist matte white and cobalt sunscreen bottles for the India college launch scenario"
                    referrerPolicy="no-referrer"
                    className="h-full min-h-[280px] w-full object-cover"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-xs font-medium text-slate-500">02. Example Scenario · Synthetic Benchmark Data</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
                  India college sunscreen launch on a ₹10,00,000 budget
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Selecting only the largest accounts spends nearly the entire budget on two creators with diluted student alignment. SpendWise reallocates the same ₹10L across audited mid-tier skincare, campus lifestyle, and fitness creators while respecting a 30% single-creator diversification cap.
                </p>

                {test4 && (
                  <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5">Strategy</th>
                          <th className="px-4 py-2.5 text-right">Creators</th>
                          <th className="px-4 py-2.5 text-right">Allocated</th>
                          <th className="px-4 py-2.5 text-right">Pred. Views</th>
                          <th className="px-4 py-2.5 text-right">CPM</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono text-xs tabular-nums">
                        <tr className="bg-white">
                          <td className="px-4 py-3 font-sans font-medium text-slate-900">SpendWise Plan</td>
                          <td className="px-4 py-3 text-right">{test4.spendWiseStrategy.creatorsSelected}</td>
                          <td className="px-4 py-3 text-right">{formatInr(test4.spendWiseStrategy.allocatedInr)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-[#1D4ED8]">
                            {formatNumberCompact(test4.spendWiseStrategy.predictedViews)}
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-700">
                            {formatInr(test4.spendWiseStrategy.blendedCpm)}
                          </td>
                        </tr>
                        <tr className="bg-slate-50/50 text-slate-600">
                          <td className="px-4 py-3 font-sans">Most-Followed Strategy</td>
                          <td className="px-4 py-3 text-right">{test4.mostFollowedStrategy.creatorsSelected}</td>
                          <td className="px-4 py-3 text-right">{formatInr(test4.mostFollowedStrategy.allocatedInr)}</td>
                          <td className="px-4 py-3 text-right">
                            {formatNumberCompact(test4.mostFollowedStrategy.predictedViews)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {formatInr(test4.mostFollowedStrategy.blendedCpm)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="mt-3 text-xs text-slate-500">
                  Disclosure: Post-level metrics and INR creator rate cards use a calibrated synthetic benchmark modeled on public Kaggle schemas. Predictions reflect expected baseline organic views, not guaranteed impressions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7-Step Workflow */}
        <section id="workflow" className="py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-xl">
                <p className="text-xs font-medium text-slate-500">03. Decision Workflow</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0F172A]">
                  From brief to manager-approved campaign
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace('new-campaign')}
                className="inline-flex items-center gap-2 rounded-md bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                Start New Campaign
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-10 grid gap-x-8 gap-y-8 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['01. Natural-Language Brief', 'Enter marketing goals, target audience, and INR budget without tedious forms.'],
                ['02. Three-Agent Analysis', 'Run Trend Scout, Influencer Intel GBM, and Campaign Auditor with disagreement resolution.'],
                ['03. Optimize & Simulate', 'Test budget cuts, creator swaps, or engagement priority shifts with instant diffs.'],
                ['04. Sign-Off & PDF Report', 'Explicit manager approval gate and 1-click downloadable strategy report.'],
              ].map(([heading, copy]) => (
                <div key={heading}>
                  <h3 className="text-sm font-semibold text-[#0F172A]">{heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{copy}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                Zero fabricated LLM metrics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                Chronological leak-free split
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                Anonymized creator IDs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                Explicit manager approval gate
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div>
            <span className="font-semibold text-slate-800">SpendWise AI</span> · Built for EnCode 2027 (UDGAM, IIT Guwahati) · Live2.ai Spend It Right
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => onEnterWorkspace('dashboard')} className="hover:text-slate-900">
              Dashboard
            </button>
            <button type="button" onClick={() => onEnterWorkspace('evaluation')} className="hover:text-slate-900">
              Model Evaluation
            </button>
            <button type="button" onClick={() => onEnterWorkspace('new-campaign')} className="hover:text-slate-900">
              New Campaign
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
