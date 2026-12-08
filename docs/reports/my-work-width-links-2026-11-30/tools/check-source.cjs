const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
for(const f of ['src/app/(app)/work-management/insights-ui.tsx','src/lib/work-context.ts','src/app/globals.css'])fs.copyFileSync('/workspace/apps/web/'+f,'/qa/apps/web/'+f);
const store='/qa/node_modules/.pnpm',folder=fs.readdirSync(store).find(n=>n.startsWith('typescript@')),ts=require(store+'/'+folder+'/node_modules/typescript');
const input=fs.readFileSync('/qa/apps/web/src/lib/work-context.ts','utf8');
const compiled=ts.transpileModule(input,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const taskExports={};vm.runInNewContext(compiled,{exports:taskExports,require:()=>({authStorage:{getAccessToken:()=>null}}),URLSearchParams});
const cases=[
 {task:{id:'task-1',projectId:'project-1',organizationId:'workspace-1'},expected:{taskId:'task-1',projectId:'project-1',workspaceId:'workspace-1'}},
 {task:{id:'legacy',project:{id:'nested-project'}},expected:{taskId:'legacy',projectId:'nested-project'}},
 {task:{id:'cài & phần mềm',projectId:'dự án / A?',organizationId:'org&other=1'},expected:{taskId:'cài & phần mềm',projectId:'dự án / A?',workspaceId:'org&other=1'}},
 {task:{id:'minimal'},expected:{taskId:'minimal'}},
];
for(const c of cases){const url=new URL(taskExports.workTaskHref(c.task),'http://localhost:8080');assert.equal(url.pathname,'/work-management');assert.deepEqual(Object.fromEntries(url.searchParams),c.expected);}
console.log('PASS actual workTaskHref: project, nested project, workspace, URL encoding, missing optional metadata');
execFileSync(process.execPath,['/workspace/docs/reports/work-saas-upgrade-2026-11-29/tools/web-typecheck.cjs','my-work-width-links'],{stdio:'inherit'});
