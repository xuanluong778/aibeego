import { workCapabilities } from '../apps/api/src/work-management/work-access';
import type { AuthUser } from '../apps/api/src/common/interfaces/auth-user.interface';
/**
 * Unit tests: work management RBAC scope + default columns.
 * Run: pnpm --filter @marketingspa/database exec tsx ../../scripts/test-work-management-rbac.ts
 */
import assert from 'node:assert/strict';
import {
  isWorkOrgWideRole,
  canManageAnyTask,
  workTaskVisibilityWhere,
} from '../apps/api/src/work-management/work-management.scope';
import {
  DEFAULT_WORK_COLUMNS,
  WORK_PERMISSIONS,
} from '../apps/api/src/work-management/work-management.constants';
import {
  defaultPermissionCodesForRole,
  SYSTEM_ROLES,
} from '../apps/api/src/common/constants/roles';

// --- Default columns ---
assert.equal(DEFAULT_WORK_COLUMNS.length, 7);
assert.deepEqual(
  DEFAULT_WORK_COLUMNS.map((c) => c.name),
  ['Việc mới', 'Đã giao', 'Làm việc', 'Chờ duyệt', 'Cần sửa', 'Hoàn thành', 'Tạm dừng'],
);

// --- Org-wide roles ---
assert.equal(isWorkOrgWideRole(SYSTEM_ROLES.OWNER), true);
assert.equal(isWorkOrgWideRole(SYSTEM_ROLES.HR), true);
assert.equal(isWorkOrgWideRole('SUPER_ADMIN'), true);
assert.equal(isWorkOrgWideRole(SYSTEM_ROLES.MANAGER), false);
assert.equal(isWorkOrgWideRole(SYSTEM_ROLES.TECHNICIAN), false);

assert.equal(canManageAnyTask(SYSTEM_ROLES.MANAGER), true);
assert.equal(canManageAnyTask(SYSTEM_ROLES.TECHNICIAN), false);

// Object permissions are independent from a broad module role.
const snapshot = {
  ownerUserId: 'owner-user',
  createdById: 'owner-employee',
  assignerId: 'owner-employee',
  assignees: [{ employeeId: 'e1' }],
  watchers: [{ employeeId: 'e2' }],
  checklist: [],
  access: [],
  project: { access: [] },
} as unknown as Parameters<typeof workCapabilities>[1];
const actor = (id: string, employeeId: string, role = 'TECHNICIAN'): AuthUser => ({
  id,
  employeeId,
  role,
  organizationId: 'org',
  name: id,
  email: id + '@test.invalid',
});
assert.ok(workCapabilities(actor('owner-user', 'owner-employee'), snapshot).manageChecklist);
assert.ok(workCapabilities(actor('assignee', 'e1'), snapshot).edit);
assert.equal(workCapabilities(actor('assignee', 'e1'), snapshot).deleteFiles, false);
assert.equal(workCapabilities(actor('assignee', 'e1'), snapshot).manageChecklist, false);
assert.ok(workCapabilities(actor('watcher', 'e2'), snapshot).read);
assert.equal(workCapabilities(actor('watcher', 'e2'), snapshot).edit, false);
assert.equal(
  workCapabilities(actor('admin', 'admin-employee', 'OWNER'), snapshot).deleteTask,
  false,
);
assert.equal(
  workCapabilities(actor('admin', 'admin-employee', 'OWNER'), snapshot).manageChecklist,
  false,
);
const grants = (level: string, canDeleteFiles = false) =>
  ({
    ...snapshot,
    access: [{ userId: 'assignee', source: 'MANUAL', level, canDeleteFiles }],
  }) as typeof snapshot;
assert.equal(workCapabilities(actor('assignee', 'e1'), grants('VIEW')).edit, false);
assert.equal(workCapabilities(actor('assignee', 'e1'), grants('NONE')).read, false);
assert.equal(workCapabilities(actor('assignee', 'e1'), grants('EDIT')).deleteFiles, false);
assert.equal(workCapabilities(actor('assignee', 'e1'), grants('EDIT', true)).deleteFiles, true);
const itemOnly = {
  ...snapshot,
  assignees: [],
  checklist: [{ assigneeId: 'e1' }],
} as typeof snapshot;
assert.equal(workCapabilities(actor('assignee', 'e1'), itemOnly).edit, true);
const staffVisibility = workTaskVisibilityWhere(
  { mode: 'ids', employeeIds: ['e1'] },
  actor('assignee', 'e1'),
);
assert.ok(staffVisibility.AND, 'explicit deny must be enforced alongside related-task visibility');
assert.ok(JSON.stringify(staffVisibility).includes('e1'));

// --- Role permission seeds ---
const owner = defaultPermissionCodesForRole(SYSTEM_ROLES.OWNER);
assert.ok(owner.includes(WORK_PERMISSIONS.TASK_MANAGE));
assert.ok(owner.includes(WORK_PERMISSIONS.PROJECT_WRITE));

const hr = defaultPermissionCodesForRole(SYSTEM_ROLES.HR);
assert.ok(hr.includes(WORK_PERMISSIONS.TASK_MANAGE));
assert.ok(hr.includes(WORK_PERMISSIONS.PROJECT_READ));

const manager = defaultPermissionCodesForRole(SYSTEM_ROLES.MANAGER);
assert.ok(manager.includes(WORK_PERMISSIONS.TASK_WRITE));
assert.ok(manager.includes(WORK_PERMISSIONS.TASK_MANAGE));

const staff = defaultPermissionCodesForRole(SYSTEM_ROLES.TECHNICIAN);
assert.ok(staff.includes(WORK_PERMISSIONS.TASK_READ));
assert.ok(staff.includes(WORK_PERMISSIONS.TASK_WRITE));
assert.ok(!staff.includes(WORK_PERMISSIONS.TASK_MANAGE));

console.log('test-work-management-rbac: ALL_PASS');
