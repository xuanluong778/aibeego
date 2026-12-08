const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.cwd(), '.tmp/image-frame-qa/node_modules/playwright'));
const output = path.resolve('docs/reports/work-management-implementation-2026-11-28');
const f = JSON.parse(fs.readFileSync(path.join(output, 'qa-live-fixture.json')));
const api = 'http://127.0.0.1:14811/api/v1';
const web = 'http://127.0.0.1:14812';
function token(id, organizationId) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: id, organizationId, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 10800 })).toString('base64url');
  return `${header}.${payload}.` + crypto.createHmac('sha256', 'work-qa-only-jwt-secret-never-production-20261128').update(`${header}.${payload}`).digest('base64url');
}
const jwt = {
  sender: token(f.sender, f.organizationA), target: token(f.target, f.organizationB),
  other: token(f.other, f.organizationB), manager: token(f.manager, f.organizationA),
};
async function request(actor, route, options = {}) {
  const { status = 200, workspace, body, method = 'GET' } = options;
  const response = await fetch(api + route, { method,
    headers: { Authorization: `Bearer ${jwt[actor]}`, ...(workspace ? { 'X-Work-Workspace': workspace } : {}),
      ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? body instanceof FormData ? body : JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  assert.ok((Array.isArray(status) ? status : [status]).includes(response.status), `${method} ${route}: ${response.status} ${text.slice(0, 300)}`);
  try { return JSON.parse(text); } catch { return text; }
}
const results = [];
const diagnostics = [];
function record(entry) { diagnostics.push({at:Date.now(),...entry}); fs.writeFileSync(path.join(output, 'stage-6-live-diagnostics.json'), JSON.stringify(diagnostics,null,2)); }
async function test(name, run) {
  const started = Date.now();
  await run(); results.push({ name, status: 'PASS', durationMs: Date.now() - started });
  console.log(`PASS ${name}`);
}
function save(extra = {}) {
  fs.writeFileSync(path.join(output, 'stage-6-browser-api-tests.json'), JSON.stringify({ status: 'PASS', results, ...extra }, null, 2));
}
async function session(browser, actor, route, viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(value => localStorage.setItem('ms_access_token', value), jwt[actor]);
  const page = await context.newPage();
  page.on('dialog', dialog => dialog.accept());
  page.on('websocket', socket => { record({actor, socket:socket.url()}); socket.on('framereceived', data => { const payload=String(data.payload); if(payload.includes('work:inbox-changed') || payload.startsWith('40/events')) record({actor, received:payload}); }); socket.on('socketerror', error => record({actor, socketError:error})); });
  page.on('response', async response => { if(response.url().includes('/api/v1/work-workspaces/inbox')) {const body=await response.json().catch(()=>null);record({actor,inboxStatus:response.status(),unread:body?.unreadCount,invitations:body?.invitations?.length});} });
  page.on('console', message => {if(message.type()==='error' && /socket|cors|websocket/i.test(message.text())) record({actor,console:message.text()});});
  await page.goto(web + route, { waitUntil: 'domcontentloaded', timeout: 120000 });
  return { context, page };
}
(async () => {
  for (let attempt = 0; attempt < 120 && !fs.existsSync(path.join(output, 'qa-socket-ready.json')); attempt++) await new Promise(resolve => setTimeout(resolve, 500));
  assert.ok(fs.existsSync(path.join(output, 'qa-socket-ready.json')), 'Realtime observer did not become ready');
  const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  let sender, target, project, task, sibling, file, projectFile;
  const runtimeErrors = [];
  try {
    await test('Primary unpaid profile can read its account inbox without payment redirect', async () => {
      const inbox = await request('target', '/work-workspaces/inbox');
      assert.equal(inbox.items.length, 0);
      target = await session(browser, 'target', '/work-management/my');
      target.page.on('pageerror', error => runtimeErrors.push(error.message));
      await target.page.getByRole('heading', { name: /Việc của tôi|My work/i }).first().waitFor({ timeout: 90000 });
      assert.ok(target.page.url().includes('/work-management/my'));
    });
    await test('Manager can read a team task with read capability but cannot delete it', async () => {
      const t = await request('manager', `/work-management/tasks/${f.task}`, { workspace: f.organizationA });
      assert.equal(t.capabilities.read, true); assert.equal(t.capabilities.deleteTask, false);
      await request('manager', `/work-management/tasks/${f.task}`, { workspace: f.organizationA, method: 'DELETE', status: 403 });
    });
    await test('An arbitrary workspace header cannot inherit the primary OWNER role', async () => {
      await request('target', `/work-management/tasks/${f.task}`, { workspace: crypto.randomUUID(), status: 403 });
      await request('target', `/work-management/tasks/${f.task}`, { workspace: f.organizationA, status: 403 });
    });
    project = await request('sender', '/work-management/projects', { method: 'POST', status: 201, workspace: f.organizationA, body: { name: 'Live collaboration QA' } });
    task = await request('sender', '/work-management/tasks', { method: 'POST', status: 201, workspace: f.organizationA, body: { projectId: project.id, title: 'Live assignment QA', checklist: [{ title: 'Live checklist QA' }] } });
    sibling = await request('sender', '/work-management/tasks', { method: 'POST', status: 201, workspace: f.organizationA, body: { projectId: project.id, title: 'Hidden sibling QA' } });
    sender = await session(browser, 'sender', '/work-management?' + new URLSearchParams({ workspaceId: f.organizationA, projectId: project.id, taskId: task.id }));
    sender.page.on('pageerror', error => runtimeErrors.push(error.message));
    const ownerDialog = sender.page.getByRole('dialog').first();
    await ownerDialog.locator('input[type=checkbox]').first().waitFor({ timeout: 90000 });
    await test('Assigning through the existing member picker delivers a live invitation within five seconds', async () => {
      await ownerDialog.getByRole('button', { name: /^Thành viên/ }).click();
      const started = Date.now();
      record({step:'assign',targetVisibility:await target.page.evaluate(()=>document.visibilityState)});
      await sender.page.getByRole('button').filter({ hasText: f.targetName }).last().click();
      await target.page.getByRole('button', { name: 'Tin nhắn', exact: true }).first().click();
      await target.page.getByText('Chấp nhận lời mời nhận việc', { exact: true }).waitFor({ timeout: 5000 });
      assert.ok(Date.now() - started < 5000);
      const inbox = await request('target', '/work-workspaces/inbox');
      assert.equal(inbox.invitations.length, 1); assert.equal(inbox.items.length, 0);
      assert.ok(!JSON.stringify(inbox).includes(task.title));
      await target.page.screenshot({ path: path.join(output, 'browser/live-invitation.png'), fullPage: true });
    });
    await test('Only the invited account can accept and open the shared task', async () => {
      const inbox = await request('target', '/work-workspaces/inbox');
      await request('other', `/work-workspaces/invitations/${inbox.invitations[0].id}/accept`, { method: 'POST', status: 404 });
      await target.page.getByText('Chấp nhận lời mời nhận việc', { exact: true }).click();
      await target.page.getByRole('dialog').first().locator('input[type=checkbox]').first().waitFor({ timeout: 30000 });
      assert.ok(target.page.url().includes('workspaceId=' + f.organizationA));
      const work = await request('target', `/work-management/tasks/${task.id}`, { workspace: f.organizationA });
      assert.equal(work.capabilities.edit, true); assert.equal(work.capabilities.manageChecklist, false);
    });
    await test('Task sharing exposes one task and its count, without sibling project content', async () => {
      const p = await request('target', `/work-management/projects/${project.id}`, { workspace: f.organizationA });
      assert.equal(p.tasks.length, 1); assert.equal(p.tasks[0].id, task.id);
      const projects = await request('target', '/work-workspaces/projects');
      assert.equal(projects.find(p => p.id === project.id)._count.tasks, 1);
      await request('target', `/work-management/tasks/${sibling.id}`, { workspace: f.organizationA, status: 403 });
    });
    const targetDialog = () => target.page.getByRole('dialog').first();
    await test('Assigned profile edits the title through the existing task dialog', async () => {
      await targetDialog().getByRole('button', { name: 'Live assignment QA', exact: true }).click();
      const input = targetDialog().getByRole('textbox').first();
      await input.fill('Edited by assigned profile QA');
      const [saved] = await Promise.all([target.page.waitForResponse(r => r.url().endsWith('/work-management/tasks/' + task.id) && r.request().method() === 'PATCH'), input.press('Enter')]);
      assert.equal(saved.status(), 200, await saved.text());
      await targetDialog().getByRole('button', { name: 'Edited by assigned profile QA', exact: true }).waitFor({ timeout: 10000 });
      const updated = await request('sender', `/work-management/tasks/${task.id}`, { workspace: f.organizationA });
      assert.equal(updated.title, 'Edited by assigned profile QA');
    });
    await test('Checklist toggle persists with a stable item ID and stale versions return 409', async () => {
      const before = await request('target', `/work-management/tasks/${task.id}`, { workspace: f.organizationA });
      const [toggleResponse] = await Promise.all([target.page.waitForResponse(r => r.url().includes('/work-management/tasks/' + task.id + '/checklist/') && r.request().method() === 'PATCH'), targetDialog().locator('input[type=checkbox]').first().click()]);
      assert.equal(toggleResponse.status(), 200, await toggleResponse.text());
      await target.page.waitForFunction(() => document.querySelector('[role=dialog] input[type=checkbox]')?.checked, null, { timeout: 10000 });
      const deadline = Date.now() + 10000; let after;
      do { after = await request('sender', `/work-management/tasks/${task.id}`, { workspace: f.organizationA }); if (after.checklist[0].isDone) break; await new Promise(r => setTimeout(r, 100)); } while (Date.now() < deadline);
      assert.equal(after.checklist[0].id, before.checklist[0].id); assert.equal(after.checklist[0].isDone, true);
      await request('target', `/work-management/tasks/${task.id}/checklist/${before.checklist[0].id}`, { method: 'PATCH', workspace: f.organizationA, status: 409, body: { expectedVersion: before.version, isDone: false } });
    });
    const permissionSelect = () => sender.page.getByLabel('Quyền của ' + f.targetName);
    async function setPermission(choice) { const [saved] = await Promise.all([sender.page.waitForResponse(r => r.url().endsWith('/work-management/tasks/' + task.id + '/access') && r.request().method() === 'PATCH'), permissionSelect().selectOption(choice)]); assert.equal(saved.status(), 200, await saved.text()); }
    await test('Existing member popover grants VIEW and the recipient controls update without reload', async () => {
      await permissionSelect().waitFor({ timeout: 10000 });
      await setPermission('VIEW');
      await targetDialog().locator('input[type=checkbox]').first().waitFor();
      await target.page.waitForFunction(() => document.querySelector('[role=dialog] input[type=checkbox]')?.disabled, null, { timeout: 10000 });
      await request('target', `/work-management/tasks/${task.id}`, { method: 'PATCH', workspace: f.organizationA, status: 403, body: { description: 'forbidden' } });
      await request('target', `/work-management/tasks/${task.id}/comments`, { method: 'POST', workspace: f.organizationA, status: 403, body: { body: 'forbidden' } });
      await target.page.screenshot({ path: path.join(output, 'browser/live-view-only.png'), fullPage: true });
    });
    await test('Editor cannot replace the sender, manage checklist structure, archive or self-grant permissions', async () => {
      await setPermission('EDIT');
      const before = await request('sender', `/work-management/tasks/${task.id}`, { workspace: f.organizationA });
      for (const body of [{ assignerId: f.targetEmployee }, { checklist: [], expectedVersion: before.version }, { assigneeIds: [] }, { isArchived: true }])
        await request('target', `/work-management/tasks/${task.id}`, { method: 'PATCH', workspace: f.organizationA, status: 403, body });
      await request('target', `/work-management/tasks/${task.id}/access`, { method: 'PATCH', workspace: f.organizationA, status: 403, body: { userId: f.target, level: 'EDIT', canDeleteFiles: true } });
      await request('target', `/work-management/tasks/${task.id}`, { method: 'PATCH', workspace: f.organizationA, status: 400, body: { ownerUserId: f.target } });
    });
    await test('Uploader has edit rights but cannot delete a file without the explicit sender grant', async () => {
      const form = new FormData(); form.append('file', new Blob(['%PDF-1.4\nQA only\n%%EOF'], { type: 'application/pdf' }), 'qa-delegate.pdf');
      file = await request('target', `/work-management/tasks/${task.id}/files`, { method: 'POST', workspace: f.organizationA, status: 201, body: form });
      await request('target', `/work-management/files/${file.id}`, { method: 'DELETE', workspace: f.organizationA, status: 403 });
      const response = await fetch(api + `/work-management/files/${file.id}/download`, { headers: { Authorization: `Bearer ${jwt.target}`, 'X-Work-Workspace': f.organizationA } });
      assert.equal(response.status, 200); assert.ok((await response.arrayBuffer()).byteLength > 0);
    });
    await test('FULL grants file deletion without granting task or checklist deletion', async () => {
      await setPermission('FULL');
      await request('target', `/work-management/files/${file.id}`, { method: 'DELETE', workspace: f.organizationA });
      await request('target', `/work-management/tasks/${task.id}`, { method: 'DELETE', workspace: f.organizationA, status: 403 });
      const t = await request('sender', `/work-management/tasks/${task.id}`, { workspace: f.organizationA });
      await request('target', `/work-management/tasks/${task.id}`, { method: 'PATCH', workspace: f.organizationA, status: 403, body: { checklist: [], expectedVersion: t.version } });
    });
    await test('A task grant does not allow deleting or reading project-only documents', async () => {
      const form = new FormData(); form.append('file', new Blob(['%PDF-1.4\nProject QA\n%%EOF'], { type: 'application/pdf' }), 'qa-project.pdf');
      projectFile = await request('sender', `/work-management/projects/${project.id}/documents`, { method: 'POST', status: 201, workspace: f.organizationA, body: form });
      const docs = await request('target', `/work-management/projects/${project.id}/documents`, { workspace: f.organizationA });
      assert.ok(!docs.some(d => d.id === projectFile.id));
      await request('target', `/work-management/files/${projectFile.id}/download`, { workspace: f.organizationA, status: 403 });
      await request('target', `/work-management/files/${projectFile.id}`, { method: 'DELETE', workspace: f.organizationA, status: 403 });
    });
    await test('Revocation removes My Work and stale notification content and clears the open task', async () => {
      await setPermission('NONE');
      await target.page.getByText('Công việc không còn khả dụng hoặc bạn không còn quyền truy cập.', { exact: true }).waitFor({ timeout: 15000 });
      await request('target', `/work-management/tasks/${task.id}`, { workspace: f.organizationA, status: 403 });
      const inbox = await request('target', '/work-workspaces/inbox');
      assert.ok(!inbox.items.some(n => n.taskId === task.id));
      const my = await request('target', '/work-workspaces/my-work');
      assert.ok(Object.values(my.buckets).every(rows => !rows.some(t => t.id === task.id)));
    });
    await test('Undated assignment appears in My Work and opens through its existing link', async () => {
      await setPermission('EDIT');
      await target.page.goto(web + '/work-management/my', { waitUntil: 'domcontentloaded' });
      const link = target.page.getByRole('link', { name: 'Edited by assigned profile QA', exact: true }).first();
      await link.waitFor({ timeout: 30000 }); await link.click();
      await target.page.getByRole('dialog').first().locator('input[type=checkbox]').first().waitFor({ timeout: 15000 });
      assert.ok(target.page.url().includes('workspaceId=' + f.organizationA));
    });
    await test('Task dialog remains usable at mobile width', async () => {
      await target.page.setViewportSize({ width: 390, height: 844 });
      await target.page.waitForTimeout(400);
      await target.page.screenshot({ path: path.join(output, 'browser/live-mobile.png'), fullPage: false, animations: 'disabled' });
      const width = await target.page.evaluate(() => ({ viewport: innerWidth, width: document.documentElement.scrollWidth }));
      assert.ok(width.width <= width.viewport + 1);
    });
    await test('Only the sender archives, restores and soft-deletes the task', async () => {
      await request('target', `/work-management/tasks/${task.id}/archive`, { method: 'POST', workspace: f.organizationA, status: 403 });
      await request('sender', `/work-management/tasks/${task.id}/archive`, { method: 'POST', workspace: f.organizationA, status: 201 });
      await request('sender', `/work-management/tasks/${task.id}/unarchive`, { method: 'POST', workspace: f.organizationA, status: 201 });
      await request('sender', `/work-management/tasks/${task.id}`, { method: 'DELETE', workspace: f.organizationA });
      await request('target', `/work-management/tasks/${task.id}`, { workspace: f.organizationA, status: 404 });
    });
    await test('No new browser runtime exception occurred', () => assert.deepEqual(runtimeErrors, []));
    fs.writeFileSync(path.join(output, 'qa-live-done.json'), JSON.stringify({ done: true }));
    save({ case: { projectId: project.id, taskId: task.id }, runtimeErrors });
  } catch (error) {
    fs.writeFileSync(path.join(output, 'qa-live-done.json'), JSON.stringify({ done: true, failed: true }));
    save({ status: 'FAIL', error: error.message, currentUrls: [sender?.page.url(), target?.page.url()], runtimeErrors });
    if (target) await target.page.screenshot({ path: path.join(output, 'browser/live-failure.png'), fullPage: true }).catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
