import type { Prisma } from '@marketingspa/database';
import { queueWorkEvent } from './work-outbox.service';
import { workFeatureEnabled } from './work-feature-flags';
/** Persist domain events in the same transaction as UI, template and job commands. */
export async function emitWorkAutomation(
  tx: Prisma.TransactionClient,
  task: { id: string; organizationId: string; version: number },
  trigger: string,
  suffix = '',
) {
  if (!(await workFeatureEnabled(tx, task.organizationId, 'automation'))) return;
  if (
    !(await tx.workAutomationRule.count({
      where: { organizationId: task.organizationId, enabled: true, trigger },
    }))
  )
    return;
  return queueWorkEvent(
    tx,
    task.organizationId,
    `automation:${trigger}:${task.id}:${task.version}${suffix}`,
    'AUTOMATION_EVENT',
    { taskId: task.id, trigger, version: task.version, depth: 0 },
  );
}
export async function emitWorkAssignment(
  tx: Prisma.TransactionClient,
  t: {
    id: string;
    organizationId: string;
    version: number;
    ownerUserId: string | null;
    primaryAssigneeId: string | null;
  },
) {
  if (!(await workFeatureEnabled(tx, t.organizationId, 'autoAssignment'))) return;
  const p = await tx.workAssignmentPolicy.findUnique({
    where: { organizationId: t.organizationId },
  });
  if (!p?.enabled || p.actorUserId !== t.ownerUserId || t.primaryAssigneeId) return;
  return queueWorkEvent(
    tx,
    t.organizationId,
    `auto-assign:${t.id}:${t.version}:${p.version}`,
    'WORK_AUTO_ASSIGN',
    { taskId: t.id, version: t.version, policyVersion: p.version },
  );
}
