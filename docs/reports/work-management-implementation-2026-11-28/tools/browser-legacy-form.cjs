const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.cwd(), '.tmp/image-frame-qa/node_modules/playwright'));
const output = path.resolve('docs/reports/work-management-implementation-2026-11-28');
const f = JSON.parse(fs.readFileSync(path.join(output, 'qa-fixture.json')));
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

(async()=>{
 jwt.recipient=token(f.recipient,f.organizationB);
 const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'});
 const runtimeErrors=[];let owner,editor,task;
 async function openForm(actor,title){
  await actor.page.goto(web+'/work-management?'+new URLSearchParams({workspaceId:f.organizationA,projectId:task.projectId}),{waitUntil:'domcontentloaded',timeout:120000});
  await actor.page.getByRole('button',{name:'Thao tác với '+title,exact:true}).click({timeout:90000});
  await actor.page.getByRole('menuitem',{name:'Chỉnh sửa',exact:true}).click();
  const dialog=actor.page.getByRole('dialog').filter({has:actor.page.getByRole('heading',{name:'Sửa công việc',exact:true})});
  await dialog.waitFor();return dialog;
 }
 async function saveForm(actor,dialog,status){
  const [r]=await Promise.all([actor.page.waitForResponse(r=>r.url().endsWith('/work-management/tasks/'+task.id)&&r.request().method()==='PATCH'),dialog.getByRole('button',{name:'Lưu thay đổi',exact:true}).click()]);
  assert.equal(r.status(),status,await r.text());return r.request().postDataJSON();
 }
 try {
  const project=await request('sender','/work-management/projects',{method:'POST',status:201,workspace:f.organizationA,body:{name:'Legacy edit form QA'}});
  task=await request('sender','/work-management/tasks',{method:'POST',status:201,workspace:f.organizationA,body:{projectId:project.id,title:'Legacy board edit QA',assigneeIds:[f.recipientEmployee],checklist:[{title:'Retain metadata QA',isDone:true,assigneeId:f.recipientEmployee,startDate:'2026-11-28',dueDate:'2026-11-30'},{title:'Other item QA'}]}});
  await request('sender','/work-management/tasks/'+task.id+'/access',{method:'PATCH',workspace:f.organizationA,body:{userId:f.recipient,level:'EDIT'}});
  owner=await session(browser,'sender','/work-management?'+new URLSearchParams({workspaceId:f.organizationA,projectId:project.id}));
  editor=await session(browser,'recipient','/work-management?'+new URLSearchParams({workspaceId:f.organizationA,projectId:project.id}));
  for(const actor of [owner,editor])actor.page.on('pageerror',e=>runtimeErrors.push(e.message));
  await test('Owner legacy form sends current version and preserves checklist IDs, completion, assignee and dates',async()=>{
   const before=await request('sender','/work-management/tasks/'+task.id,{workspace:f.organizationA});
   const d=await openForm(owner,before.title);
   await d.locator('#work-task-title').fill('Legacy owner saved QA');
   const payload=await saveForm(owner,d,200);assert.equal(payload.expectedVersion,before.version);
   const after=await request('sender','/work-management/tasks/'+task.id,{workspace:f.organizationA});
   assert.equal(after.title,'Legacy owner saved QA');assert.deepEqual(after.checklist,before.checklist);task=after;
  });
  await test('Renaming a checklist line in the legacy owner form preserves its ID, assignment and dates',async()=>{
   const before=await request('sender','/work-management/tasks/'+task.id,{workspace:f.organizationA});
   const d=await openForm(owner,task.title);
   await d.locator('summary').click();
   const textarea=d.locator('textarea').last();
   await textarea.fill('[x] Renamed metadata QA\nOther item QA');
   await saveForm(owner,d,200);
   const after=await request('sender','/work-management/tasks/'+task.id,{workspace:f.organizationA});
   assert.equal(after.checklist[0].title,'Renamed metadata QA');
   assert.deepEqual({...after.checklist[0],title:before.checklist[0].title},before.checklist[0]);
   assert.deepEqual(after.checklist[1],before.checklist[1]);task=after;
  });
  await test('Assigned cross-workspace editor uses scoped roster and saves content without owner-only fields',async()=>{
   const d=await openForm(editor,task.title);
   assert.equal(await d.locator('fieldset[disabled]').count(),3);
   assert.equal(await d.locator('textarea[readonly]').count(),1);
   await d.locator('#work-task-title').fill('Legacy editor saved QA');
   const payload=await saveForm(editor,d,200);
   for(const key of ['checklist','assigneeIds','assignerId','watcherIds'])assert.ok(!(key in payload),key);
   const after=await request('sender','/work-management/tasks/'+task.id,{workspace:f.organizationA});
   assert.equal(after.title,'Legacy editor saved QA');assert.deepEqual(after.checklist,task.checklist);task=after;
  });
  await test('A stale legacy form returns 409 and shows error without overwriting concurrent changes',async()=>{
   const d=await openForm(owner,task.title);
   await d.locator('#work-task-title').fill('Stale overwrite must fail QA');
   await request('sender','/work-management/tasks/'+task.id,{method:'PATCH',workspace:f.organizationA,body:{description:'Concurrent description retained QA',expectedVersion:task.version}});
   await saveForm(owner,d,409);await d.getByRole('alert').waitFor();
   const after=await request('sender','/work-management/tasks/'+task.id,{workspace:f.organizationA});
   assert.equal(after.title,task.title);assert.equal(after.description,'Concurrent description retained QA');
   await d.screenshot({path:path.join(output,'browser/legacy-form-conflict.png')});
   await d.getByRole('button',{name:'Huỷ',exact:true}).click();task=after;
  });
  await test('VIEW recipient cannot open an enabled edit action in the existing board menu',async()=>{
   await request('sender','/work-management/tasks/'+task.id+'/access',{method:'PATCH',workspace:f.organizationA,body:{userId:f.recipient,level:'VIEW'}});
   await editor.page.reload({waitUntil:'domcontentloaded'});
   await editor.page.getByRole('button',{name:'Thao tác với '+task.title,exact:true}).click({timeout:90000});
   assert.equal(await editor.page.getByRole('menuitem',{name:'Chỉnh sửa',exact:true}).getAttribute('data-disabled'),'');
  });
  await test('Legacy edit form has no browser runtime exceptions',()=>assert.deepEqual(runtimeErrors,[]));
  fs.writeFileSync(path.join(output,'stage-6-legacy-form-tests.json'),JSON.stringify({status:'PASS',results,runtimeErrors},null,2));
 }catch(error){
  fs.writeFileSync(path.join(output,'stage-6-legacy-form-tests.json'),JSON.stringify({status:'FAIL',results,error:error.stack,runtimeErrors},null,2));
  for(const [name,actor]of [['owner',owner],['editor',editor]])if(actor)await actor.page.screenshot({path:path.join(output,'browser/legacy-failure-'+name+'.png')}).catch(()=>{});
  throw error;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
