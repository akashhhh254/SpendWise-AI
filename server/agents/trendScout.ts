import type { CampaignBrief, TrendInsight } from '../../src/types.ts';
import { getMLEngine } from '../ml/engine.ts';

export function runTrendScoutAgent(brief: Pick<CampaignBrief, 'productCategory' | 'preferredCategories' | 'relevantTopics' | 'rawPrompt'>): {
  matchedTrends: TrendInsight[];
  summary: string;
  method: string;
} {
  const engine = getMLEngine();
  const categories = Array.from(new Set([brief.productCategory, ...brief.preferredCategories]));
  const keywords = [
    ...brief.relevantTopics,
    ...brief.rawPrompt
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4),
  ];

  const allTrends = engine.forecastTrends(categories, keywords);
  const matchedTrends = allTrends.slice(0, 8);
  const rising = matchedTrends.filter((t) => t.direction === 'Rising');
  const top = matchedTrends[0];

  const summary =
    rising.length > 0
      ? `Identified ${rising.length} rising topics over the next 6 weeks. "${top.topic}" leads relevance (${top.relevanceScore}/100) with a projected ${top.growthPct >= 0 ? '+' : ''}${top.growthPct}% movement from historical benchmark data.`
      : `Current matched topics show mostly steady historical demand; "${top.topic}" offers the highest campaign alignment (${top.relevanceScore}/100).`;

  return {
    matchedTrends,
    summary,
    method: 'Holt’s Double Exponential Smoothing on 36-week benchmark index',
  };
}
