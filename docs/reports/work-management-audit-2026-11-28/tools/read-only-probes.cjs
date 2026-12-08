// Execute selected, unchanged source methods with in-memory database doubles only.
// This is audit evidence, not an application patch or live authorization test.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../../..');
const ts = require(path.join(root, 'node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/lib/typescript.js'));
function source(relative) { return fs.readFileSync(path.join(root, relative), 'utf8'); }
function functions(relative, names) {
  const ast = ts.createSourceFile(relative, source(relative), ts.ScriptTarget.Latest, true);
  return ast.statements.filter(node => ts.isFunctionDeclaration(node) && names.includes(node.name?.text)).map(node => node.getText(ast)).join('\n');
}
function methods(relative, className, names) {
  const ast = ts.createSourceFile(relative, source(relative), ts.ScriptTarget.Latest, true);
  const declaration = ast.statements.find(node => ts.isClassDeclaration(node) && node.name?.text === className);
  assert.ok(declaration, className);
  const selected = declaration.members.filter(node => ts.isMethodDeclaration(node) && names.includes(node.name.getText(ast)));
  assert.equal(selected.length, names.length);
  return selected.map(node => node.getText(ast)).join('\n');
}
function compile(text, globals = {}) {
  const module = { exports: {} };
  const compiled = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(compiled, { module, exports: module.exports, Date, Intl, Set, Map, console, ...globals });
  return module.exports;
}
const rolesAst = ts.createSourceFile('roles.ts', source('apps/api/src/common/constants/roles.ts'), ts.ScriptTarget.Latest, true);
const rolesDeclaration = rolesAst.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(rolesAst) === 'SYSTEM_ROLES'));
const roles = compile(rolesDeclaration.getText(rolesAst)).SYSTEM_ROLES;
const orgRole = compile(functions('apps/api/src/hrm/hrm-attendance-scope.ts', ['isHrmOrgWideRole']), { SYSTEM_ROLES: roles }).isHrmOrgWideRole;
class ForbiddenException extends Error {}
const policy = compile(functions('apps/api/src/work-management/work-management.scope.ts', ['isWorkOrgWideRole', 'canManageAnyTask', 'assertCanWriteTask']), { SYSTEM_ROLES: roles, isHrmOrgWideRole: orgRole, ForbiddenException });
const constants = compile(source('apps/api/src/work-management/work-management.constants.ts'));
const metrics = compile(source('apps/api/src/work-management/work-metrics.ts'));
const output = [];
(async () => {
  const user = { role: 'MARKETING', employeeId: 'WATCHER', email: 'synthetic@example.invalid' };
  const task = { id: 'TASK', createdById: 'OWNER', assignerId: 'OWNER', assignees: [], watchers: [{ employeeId: 'WATCHER' }] };
  const deleted = [];
  const remove = compile('export class Probe { constructor(public prisma: any) {} ' + methods('apps/api/src/work-management/work-management.service.ts', 'WorkManagementService', ['softDeleteTask']) + ' }', {
    resolveWorkScope: async () => ({ mode: 'ids', employeeIds: ['WATCHER'] }), assertCanWriteTask: policy.assertCanWriteTask, NotFoundException: Error,
  }).Probe;
  const instance = new remove({ workTask: { findFirst: async () => task, update: async query => { deleted.push(query); return task; } } });
  await instance.softDeleteTask('ORG', user, 'TASK');
  assert.equal(deleted.length, 1);
  output.push({ id: 'PROBE-01', source: 'WorkManagementService.softDeleteTask + actual assertCanWriteTask', precondition: 'Controller work.task.write permission has already been satisfied', observed: 'A watcher can soft-delete a related task without an explicit task-delete grant', confirmed: true, database: 'in-memory only' });

  const myWork = compile('export class Probe { constructor(public prisma: any) {} ' + methods('apps/api/src/work-management/work-insights.service.ts', 'WorkInsightsService', ['resolveActorEmployeeId', 'emptyMyWork', 'myWork']) + ' }', {
    WORK_TZ: metrics.WORK_TZ, vnDateString: metrics.vnDateString, WORK_COLUMN_KEYS: constants.WORK_COLUMN_KEYS,
  }).Probe;
  const fixture = { id: 'NEW_TASK', title: 'Synthetic new task', deadline: null, column: { key: 'NEW' }, assignees: [{ employeeId: 'ME' }], assignerId: 'OTHER' };
  const mine = new myWork({ workTask: { findMany: async () => [fixture] } });
  const buckets = await mine.myWork('ORG', { employeeId: 'ME' });
  const visible = Object.values(buckets.buckets).reduce((sum, list) => sum + list.length, 0);
  assert.equal(visible, 0);
  output.push({ id: 'PROBE-02', source: 'Unchanged WorkInsightsService.myWork', input: 'Directly assigned NEW task without deadline', observed: 'Task is returned by the mocked query but placed in no displayed My Work bucket', confirmed: true, database: 'in-memory only' });

  const notifications = compile('export class Probe { constructor(public prisma: any) {} ' + methods('apps/api/src/work-management/work-collab.service.ts', 'WorkCollabService', ['listNotifications']) + ' }').Probe;
  let calls = 0;
  const bell = new notifications({ workNotification: { findMany: async () => { calls++; return [{ id: 'NOTICE' }]; } } });
  const notices = await bell.listNotifications('ORG', { employeeId: null, email: 'synthetic@example.invalid' });
  assert.equal(notices.length, 0);
  assert.equal(calls, 0);
  output.push({ id: 'PROBE-03', source: 'Unchanged WorkCollabService.listNotifications', input: 'Authenticated user with employeeId=null', observed: 'Returns [] without consulting notification rows or email fallback', confirmed: true, database: 'in-memory only' });

  const watcherFixture = { ...fixture, assignees: [], watchers: [{ employeeId: 'ME' }] };
  const watched = new myWork({ workTask: { findMany: async () => [watcherFixture] } });
  const watchedBuckets = await watched.myWork('ORG', { employeeId: 'ME' });
  assert.equal(Object.values(watchedBuckets.buckets).reduce((sum, list) => sum + list.length, 0), 0);
  output.push({ id: 'PROBE-04', source: 'Unchanged WorkInsightsService.myWork', input: 'Related task where recipient is only a watcher (as updateTask uses for checklist assignees)', observed: 'No followed/checklist-assigned bucket; all displayed buckets remain empty', confirmed: true, database: 'in-memory only' });
  fs.writeFileSync(path.join(__dirname, '../SOURCE_PROBES.json'), JSON.stringify({ scope: 'Source-extracted methods, mocked DB; not live E2E and no code/data mutation', probes: output, all_confirmed: true }, null, 2));
  console.log(JSON.stringify({ probes: output.length, all_confirmed: true, productionWrites: 0 }));
})().catch(error => { console.error(error); process.exitCode = 1; });
