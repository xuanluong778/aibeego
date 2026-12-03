import type { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { resolveWorkScope, workTaskVisibilityWhere } from './work-management.scope';
/** Batch ACL checks keep large inboxes complete without one DB round trip per notice. */
export async function visibleWorkNotifications<
  T extends { organizationId: string; taskId: string | null; projectId: string | null },
>(db: PrismaService, actors: AuthUser[], rows: T[]): Promise<T[]> {
  const allowed = new Set<T>();
  for (const actor of actors) {
    const batch = rows.filter((r) => r.organizationId === actor.organizationId);
    if (!batch.length) continue;
    const scope = await resolveWorkScope(db, actor.organizationId, actor),
      taskIds = [...new Set(batch.flatMap((r) => (r.taskId ? [r.taskId] : [])))],
      projectIds = [
        ...new Set(batch.flatMap((r) => (!r.taskId && r.projectId ? [r.projectId] : []))),
      ];
    const [tasks, projects] = await Promise.all([
      taskIds.length
        ? db.workTask.findMany({
            where: {
              organizationId: actor.organizationId,
              id: { in: taskIds },
              deletedAt: null,
              ...workTaskVisibilityWhere(scope, actor),
            },
            select: { id: true },
          })
        : [],
      projectIds.length
        ? db.workProject.findMany({
            where: { organizationId: actor.organizationId, id: { in: projectIds } },
            select: {
              id: true,
              ownerUserId: true,
              createdById: true,
              access: { where: { userId: actor.id } },
            },
          })
        : [],
    ]);
    const visibleTasks = new Set(tasks.map((t) => t.id)),
      visibleProjects = new Set(
        projects
          .filter(
            (p) =>
              (p.ownerUserId
                ? p.ownerUserId === actor.id
                : !!actor.employeeId && p.createdById === actor.employeeId) ||
              ['OWNER', 'HR', 'SUPER_ADMIN'].includes(actor.role) ||
              p.access.some((a) => a.level === 'VIEW' || a.level === 'EDIT'),
          )
          .map((p) => p.id),
      );
    for (const r of batch)
      if (
        r.taskId
          ? visibleTasks.has(r.taskId)
          : r.projectId
            ? visibleProjects.has(r.projectId)
            : true
      )
        allowed.add(r);
  }
  return rows.filter((r) => allowed.has(r));
}
