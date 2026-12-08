const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const report='/workspace/docs/reports/work-saas-upgrade-2026-11-29',out='/results/work-saas-20261129';
fs.mkdirSync(out,{recursive:true});
function call(file,args=[],env={}){const r=spawnSync(process.execPath,[file,...args],{cwd:'/qa',encoding:'utf8',timeout:300000,maxBuffer:8000000,env:{...process.env,NODE_PATH:'/qa/apps/api/node_modules:/app/node_modules',...env}});if(r.stdout)process.stdout.write(r.stdout);if(r.stderr)process.stderr.write(r.stderr);if(r.status!==0)throw Error('QA step failed: '+path.basename(file)+' '+r.status);}
const mode=process.argv[2]||'baseline';
if(!process.env.DATABASE_URL?.includes('aibeego-work-qa-db-20261128'))throw Error('QA database required');
if(mode==='baseline')for(const rel of ['apps/api/src','apps/web/src','apps/worker/src','packages/shared/src','packages/database/src','packages/database/prisma/schema.prisma','scripts/test-auth-session-http.ts'])fs.cpSync('/workspace/'+rel,'/qa/'+rel,{recursive:true});
if(mode==='sync') {
 const paths=JSON.parse(fs.readFileSync('/workspace/.tmp/work-saas-sync-paths.json','utf8'));
 for(const rel of paths){const dst='/qa/'+rel;fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync('/workspace/'+rel,dst);}
}
if(mode==='sync')process.exit(0);
if(mode==='baseline'){
 call('/workspace/docs/reports/work-management-implementation-2026-11-28/tools/prepare-prisma.cjs');
 const cli=fs.readFileSync('/qa/prisma-cli','utf8').trim();call(cli,['db','push','--schema','/qa/packages/database/prisma/schema.prisma','--skip-generate']);
 const build=out+'/baseline';fs.mkdirSync(build,{recursive:true});call('/workspace/docs/reports/cleanup-execution-2026-11-28/tools/build-check.cjs',['/qa',build],{CLEANUP_BUILD_STEPS:'shared,database,api,worker'});
 const builds=JSON.parse(fs.readFileSync(build+'/results.json'));if(builds.filter(x=>x.name!=='worker').some(x=>x.status!=='PASS'))throw Error('Core baseline build failed');
 call(report+'/tools/work-regression.cjs',['baseline']);
}
