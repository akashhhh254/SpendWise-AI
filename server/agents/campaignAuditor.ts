import type { AuditFinding, CreatorProfile } from '../../src/types.ts';
import { getMLEngine } from '../ml/engine.ts';

export function runCampaignAuditorAgent(creators?: CreatorProfile[]): {
  findings: AuditFinding[];
  clearCount: number;
  reviewCount: number;
  verificationCount: number;
  summary: string;
} {
  const engine = getMLEngine();
  const list = creators ?? engine.getCreators();
  const findings = list.map((c) => engine.auditCreator(c));
  const clearCount = findings.filter((f) => f.auditStatus === 'Clear').length;
  const reviewCount = findings.filter((f) => f.auditStatus === 'Review Suggested').length;
  const verificationCount = findings.filter((f) => f.auditStatus === 'Verification Required').length;

  return {
    findings,
    clearCount,
    reviewCount,
    verificationCount,
    summary: `Audited ${findings.length} creator profiles using robust MAD z-scores, ratio consistency, volatility CV, and reporting completeness: ${clearCount} clear, ${reviewCount} review suggested, ${verificationCount} requiring pre-spend verification.`,
  };
}
