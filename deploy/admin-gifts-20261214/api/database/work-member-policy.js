"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.workMemberIdentity = workMemberIdentity;
exports.lockWorkMembers = lockWorkMembers;
exports.workMemberUsage = workMemberUsage;
exports.assertWorkMemberCapacity = assertWorkMemberCapacity;
const shared_1 = require("@marketingspa/shared");
const plan_policy_1 = require("./plan-policy");
/** Match account uniqueness exactly: do not merge separate registered Gmail aliases into one seat. */
function workMemberIdentity(email) {
    return email.trim().toLowerCase();
}
async function lockWorkMembers(tx, organizationId) {
    await tx.$executeRaw `SELECT pg_advisory_xact_lock(hashtext(${'work-members:' + organizationId}))`;
}
async function workMemberUsage(tx, organizationId, now = new Date()) {
    const [primary, memberships, invitations, plan] = await Promise.all([
        tx.user.findMany({
            where: {
                organizationId,
                isActive: true,
                deletedAt: null,
                accountScope: 'FULL',
                organizationMemberships: { none: { organizationId, status: 'REVOKED' } },
            },
            select: { email: true },
        }),
        tx.organizationMembership.findMany({
            where: { organizationId, status: 'ACTIVE', user: { isActive: true, deletedAt: null } },
            select: { user: { select: { email: true } } },
        }),
        tx.workWorkspaceInvitation.findMany({
            where: {
                organizationId,
                status: 'PENDING',
                expiresAt: { gt: now },
                OR: [{ task: { deletedAt: null, isArchived: false } }, { project: { isArchived: false } }],
            },
            select: { email: true },
        }),
        (0, plan_policy_1.organizationPlan)(tx, organizationId, now),
    ]);
    const members = new Set([
        ...primary.map((u) => workMemberIdentity(u.email)),
        ...memberships.map((m) => workMemberIdentity(m.user.email)),
    ]);
    const reservations = new Set(invitations.map((i) => workMemberIdentity(i.email)).filter((key) => !members.has(key)));
    const limit = plan.subscription ? plan.workMembers : null;
    return {
        members,
        reservations,
        limit,
        active: members.size,
        reserved: reservations.size,
        used: members.size + reservations.size,
        policyVersion: shared_1.WORK_COLLABORATION_POLICY.version,
    };
}
/** Must run in the same transaction as invite creation/acceptance. */
async function assertWorkMemberCapacity(tx, organizationId, email) {
    await lockWorkMembers(tx, organizationId);
    const usage = await workMemberUsage(tx, organizationId);
    const key = workMemberIdentity(email);
    const additional = usage.members.has(key) || usage.reservations.has(key) ? 0 : 1;
    if (usage.limit !== null && !usage.members.has(key) && usage.used + additional > usage.limit)
        throw new plan_policy_1.PlanPolicyError('WORK_MEMBER_LIMIT_REACHED', 'Đã hết chỗ cộng tác Công việc. Chủ công ty cần bổ sung chỗ hoặc nâng gói.', { resource: 'workMembers', used: usage.used, limit: usage.limit });
    return usage;
}
//# sourceMappingURL=work-member-policy.js.map