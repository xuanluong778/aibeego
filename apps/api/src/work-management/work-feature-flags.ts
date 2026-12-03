import { ForbiddenException } from '@nestjs/common';
import type { PrismaClient } from '@marketingspa/database';
export const WORK_FEATURE_KEYS = [
  'ai',
  'automation',
  'recurring',
  'integrations',
  'autoAssignment',
  'reports',
] as const;
export type WorkFeatureKey = (typeof WORK_FEATURE_KEYS)[number];
export const WORK_FEATURE_DEFAULTS = Object.fromEntries(
  WORK_FEATURE_KEYS.map((k) => [k, true]),
) as Record<WorkFeatureKey, boolean>;
export async function workFeatureEnabled(
  db: Pick<PrismaClient, 'workWorkspaceSettings'>,
  org: string,
  key: WorkFeatureKey,
) {
  const settings = await db.workWorkspaceSettings.findUnique({
    where: { organizationId: org },
    select: { flags: true },
  });
  return (settings?.flags as Record<string, unknown> | undefined)?.[key] !== false;
}
export async function requireWorkFeature(
  db: Pick<PrismaClient, 'workWorkspaceSettings'>,
  org: string,
  key: WorkFeatureKey,
) {
  if (!(await workFeatureEnabled(db, org, key)))
    throw new ForbiddenException('Tính năng công việc này đang được chủ không gian tạm dừng');
}
