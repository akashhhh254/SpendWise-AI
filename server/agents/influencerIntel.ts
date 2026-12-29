import type { CreatorProfile, InfluencerPrediction } from '../../src/types.ts';
import { getMLEngine } from '../ml/engine.ts';

export function runInfluencerIntelAgent(creators?: CreatorProfile[]): {
  predictions: InfluencerPrediction[];
  modelName: string;
  avgPredictedLiftPct: number;
  summary: string;
} {
  const engine = getMLEngine();
  const list = creators ?? engine.getCreators();
  const predictions = list.map((c) => engine.predictForCreator(c, true));
  const avgPredictedLiftPct = Number(
    (predictions.reduce((s, p) => s + p.deltaVsBaselinePct, 0) / Math.max(1, predictions.length)).toFixed(1)
  );
  const highConf = predictions.filter((p) => p.modelConfidence === 'High').length;

  return {
    predictions,
    modelName: engine.getEvaluation().temporalEvaluation.selectedModel,
    avgPredictedLiftPct,
    summary: `Scored ${predictions.length} creators via loaded GBM model artifact with split-conformal 80% prediction bands (${highConf} high-confidence, avg ${avgPredictedLiftPct >= 0 ? '+' : ''}${avgPredictedLiftPct}% vs historical baseline).`,
  };
}
