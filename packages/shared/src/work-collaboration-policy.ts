import { planDefinition, type PlanTier } from './subscription-catalog';
/** Work access is a separate budget; full-user prices/limits and legacy purchases stay intact. */
export const WORK_COLLABORATION_POLICY = {
  version: 1,
  members: { BASIC: 2, PRO: 10, VIP: 30 } as Record<PlanTier, number>,
  invitationTtlMs: 7 * 24 * 60 * 60 * 1000,
  proConcurrentSessions: 2,
  loginChallengeTtlSeconds: 300,
  proResourceConcurrent: 2,
  proResourceRequestsPerMinute: 30,
  resourceLeaseSeconds: 120,
} as const;

export function isProPlanCode(code?: string | null) {
  return (
    planDefinition(code)?.tier === 'PRO' || (!!code && /^(?:msp[-_])?pro(?:[-_]|$)/i.test(code))
  );
}
