const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
const B=require('../spa-review-g0/baseline.cjs');
const dir=fs.readFileSync(path.join(B.root,'tmp/lp-ai-cro-implementation-current.txt'),'utf8').trim();
const before=JSON.parse(fs.readFileSync(path.join(B.root,dir,'baseline.json'))),resume=JSON.parse(fs.readFileSync(path.join(B.root,dir,'resume-baseline.json')));
const own=[
 'packages/shared/src/landing-page-template-content.ts',
 'packages/shared/src/landing-page-template-content-plan.ts',
 'packages/shared/src/landing-page-template-content-review.ts',
 'packages/shared/src/landing-page-template-form-semantics.ts',
 'packages/shared/src/landing-page-template-media-quality.ts',
 'packages/shared/src/landing-page-template-service-brief.ts',
 'apps/api/src/landing-pages/landing-page-ai.service.ts',
 'apps/api/src/landing-pages/landing-pages.service.ts',
 'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
 'apps/web/src/components/landing-pages/landing-page-renderer.tsx',
].sort();
const proof=JSON.parse(fs.readFileSync(path.join(B.root,dir,'external-change-notice-revision2.json')));
const external=proof.changes.filter(c=>!own.includes(c.file));
const current=B.source(),runtime=B.runtime();
const changed=[...new Set([...Object.keys(before.source),...Object.keys(current)])].filter(f=>before.source[f]!==current[f]).sort();
const unexpected=changed.filter(f=>!own.includes(f)&&!external.some(c=>c.file===f));
const sql=`BEGIN READ ONLY;
SET LOCAL statement_timeout='5s';
SELECT json_build_object('id',p.id,'name',p.name,'slug',p.slug,'status',p.status,'updatedAt',p.updated_at,'draft',p.draft_spec,'published',p.published_spec,'template',coalesce(t.published_definition,t.definition)) FROM landing_pages p LEFT JOIN landing_page_templates t ON p.template_id=t.id WHERE p.id='c82acea0-a113-46a7-a42e-f46b96625ce7';
ROLLBACK;`;
const query=spawnSync('docker',['exec','-i','marketingspa-postgres','sh','-c','exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -X -qAt'],{input:sql,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:8e6});
let page,queryOK=false;
if(query.status===0){try{page=JSON.parse(query.stdout.trim());queryOK=true;}catch{}}
const original=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-ai-cro-audit-20261227T051207Z/page.json')));
const expected={ownChangedFiles:own,unexpectedFiles:[],externalEditsPreserved:true,resumeSourceUnchanged:true,runtimeUnchanged:true,readOnlyTransactionCompleted:true,originalPageUnchanged:true};
const actual={ownChangedFiles:changed.filter(f=>own.includes(f)),unexpectedFiles:unexpected,externalEditsPreserved:external.every(c=>current[c.file]===c.after),resumeSourceUnchanged:eq(resume.source,current),runtimeUnchanged:eq(before.runtime,runtime),readOnlyTransactionCompleted:queryOK,originalPageUnchanged:queryOK&&eq(original,page)};
const report={kind:'IMPLEMENTATION_SCOPE_VERIFICATION',checkedAt:new Date().toISOString(),status:eq(actual,expected)?'PASS':'FAILED',expected,actual,applicationFiles:own.map(file=>({file,before:before.source[file],after:current[file]})),externalEdits:external,sourceFiles:{before:Object.keys(before.source).length,current:Object.keys(current).length},runtime:{before:before.runtime.length,current:runtime.length,comparison:['container id','image id','environment digest','running']},landingPage:{id:original.id,baselineDigest:B.sha(JSON.stringify(original)),currentDigest:queryOK?B.sha(JSON.stringify(page)):null,readOnly:true},limits:['Source/config/runtime comparison is not live Facebook OAuth/App Review testing.','Only the named landing page row is compared; no claim for every database table.','No local8080 deployment, provider/Meta calls or website data writes in this implementation.']};
for(const dest of [path.join(B.root,dir,'scope-verification.json'),path.join(B.root,'docs/reports/landing-page-ai-cro-content-audit/IMPLEMENTATION-VERIFICATION.json')])fs.writeFileSync(dest,JSON.stringify(report,null,2));
console.log(JSON.stringify({status:report.status,actual,sourceFiles:report.sourceFiles,runtime:report.runtime,landingPage:report.landingPage},null,2));
process.exitCode=report.status==='PASS'?0:1;
