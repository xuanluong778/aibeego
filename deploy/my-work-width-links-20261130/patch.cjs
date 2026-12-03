// Narrow local release over the known web artifact: 80% My Work grids and task links.
// Keep the current API contract while publishing the corresponding source changes.
// Refuse unknown base artifacts. New client/runtime names prevent stale browser caches.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const root = '/app/apps/web/.next';
const client = root + '/static/chunks/6827-c91b9dbf28bf8237.js';
const server = root + '/server/chunks/8247.js';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const changes = [];
function replaceOnce(s, from, to) {
  assert.equal(s.split(from).length - 1, 1, 'Expected exactly one match: ' + from);
  return s.replace(from, to);
}
function record(file, before, after) {
  new vm.Script(after, { filename: file });
  fs.writeFileSync(file, after);
  changes.push({ file: path.relative(root, file), before: sha(before), after: sha(after) });
}
const clientBefore = fs.readFileSync(client, 'utf8');
const serverBefore = fs.readFileSync(server, 'utf8');
assert.equal(sha(clientBefore), '7ad98f4675ee4d4495d128143ee442690d381ee6d1a0edad68074b3b475d9925');
assert.equal(sha(serverBefore), 'ff7858fe8734da92c5bb19d0e8de91c0841178d4e0a88fa09d12c3c5fc74e050');
const css = fs.readdirSync(root + '/static/css').map(f => fs.readFileSync(root + '/static/css/' + f, 'utf8')).join('');
for (const cls of ['.lg\\:grid-cols-3', '.md\\:grid-cols-2', '.lg\\:col-span-3', '.md\\:col-span-2', '.min-w-0', '.break-words']) assert.ok(css.includes(cls), 'Missing product CSS: ' + cls);

function patch(s, isClient) {
  const start = isClient ? 'function w(){' : 'function u(){';
  const offset = s.indexOf(start), end = s.indexOf('function v(){', offset);
  assert.ok(offset > 0 && end > offset);
  let my = s.slice(offset, end);
  assert.ok(my.includes('work.myWorkDesc') && my.includes('/work-management/my-work'));
  my = replaceOnce(my, 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4', 'work-my-content-grid grid gap-3 md:grid-cols-2 lg:grid-cols-3');
  my = replaceOnce(my, 'grid gap-4 lg:grid-cols-2', 'work-my-content-grid grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3');
  const key = isClient ? 'e' : 'a';
  my = replaceOnce(my, 'className:"rounded-xl border p-3",children:', 'className:"min-w-0 rounded-xl border p-3"+(' + key + '.key==="assignedByMe"?" md:col-span-2 lg:col-span-3 flex items-center justify-between gap-3":""),children:');
  my = replaceOnce(my, '"div",{className:"rounded-xl border p-3 space-y-2",children:', '"section",{"aria-label":' + key + '.title,className:"min-w-0 rounded-xl border p-3 space-y-2"+(' + key + '.key==="assignedByMe"?" md:col-span-2 lg:col-span-3":""),children:');
  my = isClient
    ? replaceOnce(my, '{items:null!=(n=s.data.buckets[e.key])?n:[]}', '{items:null!=(n=s.data.buckets[e.key])?n:[],columns:e.key==="assignedByMe"}')
    : replaceOnce(my, '{items:c.data.buckets[a.key]??[]}', '{items:c.data.buckets[a.key]??[],columns:a.key==="assignedByMe"}');
  s = s.slice(0, offset) + my + s.slice(end);
  const taskStart = s.indexOf(isClient ? 'function y(' : 'function t(');
  const taskEnd = s.indexOf(start, taskStart);
  assert.ok(taskStart > 0 && taskEnd > taskStart);
  const factory = isClient ? 't' : 'd', badge = isClient ? 'm.E' : 'l.E';
  const priority = isClient ? 'f.z' : 'r.z', translate = isClient ? 'j.kj' : 's.kj';
  const name = isClient ? 'y' : 't';
  const href = `function workTaskDeepHref(task){const q=new URLSearchParams({taskId:task.id});const projectId=task.projectId||task.project?.id;if(projectId)q.set("projectId",projectId);if(task.organizationId)q.set("workspaceId",task.organizationId);return "/work-management?"+q;}`;
  const taskList = `function ${name}({items,columns:workColumns=false}){const translate=(0,${translate})();if(!items.length)return(0,${factory}.jsx)("p",{className:"text-sm text-muted-foreground py-2",children:translate("work.noTasks")});return(0,${factory}.jsx)("ul",{className:workColumns?"grid gap-2 md:grid-cols-2 lg:grid-cols-3":"space-y-2",children:items.map(task=>(0,${factory}.jsx)("li",{className:"min-w-0",children:(0,${factory}.jsx)("a",{href:workTaskDeepHref(task),className:"block h-full rounded-lg border p-2.5 text-sm transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",children:(0,${factory}.jsxs)("div",{className:"flex flex-wrap items-start justify-between gap-2",children:[(0,${factory}.jsxs)("div",{className:"min-w-0",children:[(0,${factory}.jsx)("p",{className:"break-words font-medium",children:task.title}),(0,${factory}.jsxs)("p",{className:"text-xs text-muted-foreground",children:[task.project?.name||"—"," · ",task.columnName,task.deadline?" · "+task.deadline:""]})]}),(0,${factory}.jsxs)("div",{className:"flex gap-1",children:[(0,${factory}.jsx)(${badge},{variant:"outline",className:"text-[10px]",children:${priority}[task.priority]||task.priority}),task.risk&&task.risk!=="NONE"&&(0,${factory}.jsx)(${badge},{variant:task.risk==="OVERDUE"?"destructive":"secondary",children:translate(task.risk==="OVERDUE"?"work.overdue":"work.slowRisk")})]})]})})},task.id))});}`;
  return s.slice(0, taskStart) + href + taskList + s.slice(taskEnd);
}
const clientAfter = patch(clientBefore, true);
const clientHash = sha(clientAfter).slice(0, 16);
const newClient = client.replace('c91b9dbf28bf8237', clientHash);
// Preserve old assets for browser tabs already using the previous runtime.
record(newClient, clientBefore, clientAfter);
record(server, serverBefore, patch(serverBefore, false));

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
function rewriteRefs(oldValue, newValue, skip = new Set()) {
  const updated = [];
  for (const file of files(root)) {
    if (skip.has(file) || !/\.(js|json|html|rsc|txt|meta)$/.test(file)) continue;
    const before = fs.readFileSync(file, 'utf8');
    if (!before.includes(oldValue)) continue;
    const after = before.split(oldValue).join(newValue);
    if (file.endsWith('.js')) new vm.Script(after, { filename: file });
    fs.writeFileSync(file, after);
    changes.push({ file: path.relative(root, file), before: sha(before), after: sha(after), referenceOnly: true });
    updated.push(file);
  }
  return updated;
}
const runtime = root + '/static/chunks/webpack-52fdf56277773be9.js';
const runtimeBefore = fs.readFileSync(runtime, 'utf8');
const refFiles = rewriteRefs('c91b9dbf28bf8237', clientHash, new Set([client, newClient]));
assert.ok(refFiles.includes(root + '/app-build-manifest.json'));
assert.ok(refFiles.includes(root + '/server/app/work-management/my.html'));
assert.ok(refFiles.includes(root + '/server/app/(app)/work-management/my/page_client-reference-manifest.js'));
// Publish a new CSS URL for the scoped width rule; preserve old assets for open tabs.
const cssFiles = fs.readdirSync(root + '/static/css');
const mainCss = cssFiles.find(f => fs.readFileSync(root + '/static/css/' + f, 'utf8').includes('--heading:'));
assert.ok(mainCss, 'Product theme stylesheet must exist');
const cssPath = root + '/static/css/' + mainCss;
const cssBefore = fs.readFileSync(cssPath, 'utf8');
const widthRule = '.work-my-content-grid{width:100%;margin-inline:auto}@media(min-width:1024px){.work-my-content-grid{width:80%}}';
const cssAfter = cssBefore + '\n' + widthRule;
const newCss = sha(cssAfter).slice(0,16) + '.css';
fs.writeFileSync(root + '/static/css/' + newCss, cssAfter);
changes.push({file:'static/css/'+newCss,before:sha(cssBefore),after:sha(cssAfter)});
assert.ok(rewriteRefs(mainCss, newCss).length > 0, 'New CSS must be referenced');
const runtimeAfter = fs.readFileSync(runtime, 'utf8');
let newRuntime = runtime;
if (runtimeAfter !== runtimeBefore) {
  const runtimeHash = sha(runtimeAfter).slice(0, 16);
  newRuntime = runtime.replace('52fdf56277773be9', runtimeHash);
  fs.writeFileSync(newRuntime, runtimeAfter);
  fs.writeFileSync(runtime, runtimeBefore);
  const runtimeRefs = rewriteRefs('webpack-52fdf56277773be9.js', path.basename(newRuntime), new Set([runtime, newRuntime, client]));
  assert.ok(runtimeRefs.length > 0, 'HTML/manifests must reference the new runtime');
} else {
  // This base includes the chunk directly via page manifests, not runtime.u().
  assert.ok(!runtimeBefore.includes('6827'), 'Unexpected indirect runtime reference');
}
// API, schema, other component logic and public uploads are unchanged.
const evidence = { release: 'my-work-width-links-20261130', baseImage: 'aibeego-web:local-members-avatars-topbar-20261127', newClient: path.basename(newClient), newRuntime: path.basename(newRuntime), newCss, changes };
fs.writeFileSync('/app/my-work-width-links-release.json', JSON.stringify(evidence, null, 2));
console.log(JSON.stringify({ release: evidence.release, newClient: evidence.newClient, newRuntime: evidence.newRuntime, artifactChanges: changes.length }));
