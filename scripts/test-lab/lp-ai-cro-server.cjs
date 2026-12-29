const path=require('node:path'),{createLab}=require('./lab-server.cjs');
const root=path.resolve(__dirname,'../..');
const suites=['form','cta','countdown','outline','media','facts'].map(gate=>({id:'lp-ai-cro-'+gate,title:'LP AI CRO · '+gate,count:3,kind:'ui',worker:'lp-ai-cro-worker.cjs',runtime:gate,description:'Contract revision1; actual source, isolated fixtures, no website/provider writes; cleanup independent.'}));
suites.push({id:'lp-ai-cro-countdown-ui',title:'LP AI CRO · Countdown UI3',count:3,kind:'ui',worker:'lp-ai-cro-ui-worker.cjs',runtime:'cro-ui'});
suites.push({id:'lp-ai-cro-facts-ui',title:'LP AI CRO · Dữ kiện dịch vụ UI3',count:3,kind:'ui',worker:'lp-ai-cro-ui-worker.cjs',runtime:'cro-facts-ui'});
suites.push({id:'lp-ai-cro-typecheck',title:'LP AI CRO · Typecheck16',count:1,kind:'ui',worker:'lp-ai-cro-typecheck-worker.cjs'});
suites.push({id:'lp-ai-cro-builder-ui',title:'LP AI CRO · Builder Apply/Undo/Redo/reload',count:1,kind:'ui',worker:'lp-ai-cro-builder-worker.cjs',runtime:'cro-builder-ui'});
for(const [id,count,worker,runtime] of [
 ['lp-ai-finalize-p0',6,'lp-ai-finalize-worker.cjs','p0'],
 ['lp-ai-finalize-outline',4,'lp-ai-finalize-worker.cjs','outline'],
 ['lp-ai-p001-logic',4,'lp-ai-p0-worker.cjs','p001-logic'],
 ['lp-ai-p002-logic',5,'lp-ai-p0-worker.cjs','p002-logic'],
 ['lp-ai-evidence-logic',7,'lp-ai-p0-worker.cjs','evidence-logic'],
 ['lp-ai-existing-api',4,'spa-review-lp-ai-upgrade-api-worker.cjs'],
 ['lp-ai-sidebar-complete-ui',17,'lp-ai-sidebar-worker.cjs','sidebar-complete-ui'],
 ['lp-ai-sidebar-typecheck',1,'lp-ai-sidebar-typecheck-worker.cjs'],
])suites.push({id,title:'Hồi quy · '+id,count,kind:'ui',worker,runtime});
createLab({root,port:4404,output:path.join(root,'tmp/test-lab-lp-ai-cro'),suites}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1});
