const path=require('path'),root=path.resolve(__dirname,'../..');
const evidence=require('./evidence.cjs');
evidence.atomic=require('./lp-canonical-rows/atomic.cjs')(evidence.atomic,path.join(root,'tmp/test-lab-lp-canonical-rows'));
const {createLab}=require('./lab-server.cjs');
createLab({root,port:4424,output:path.join(root,'tmp/test-lab-lp-canonical-rows'),suites:[
{id:'lp-rows-artifact',title:'Canonical ·3 compiled API artifact groups',count:3,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-local-artifact',title:'Canonical ·3 local compiled API groups',count:3,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-candidate-ui',title:'Canonical ·21 production candidate UI groups',count:21,kind:'ui',worker:'lp-canonical-rows/production-worker.cjs',runtime:'candidate'},
{id:'lp-rows-local-ui',title:'Canonical ·21 production local8080 UI groups',count:21,kind:'ui',worker:'lp-canonical-rows/production-worker.cjs',runtime:'local'},
{id:'lp-rows-deploy',title:'Canonical ·scoped API/Web local8080 deployment',count:1,kind:'ui',worker:'lp-canonical-rows/deploy-worker.cjs'},
{id:'lp-rows-live-migration',title:'Canonical ·backup/CAS200 local managed templates',count:1,kind:'ui',worker:'lp-canonical-rows/live-migration-worker.cjs'},
{id:'lp-rows-shared',title:'Canonical Row/Column Â·12 Shared contracts',count:12,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-lab-infra',title:'Canonical Â·ghi bÃ¡o cÃ¡o atomic trÃªn Windows',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-scope',title:'Canonical Â·khoanh vÃ¹ng source/runtime',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-compile',title:'Canonical Â·compile Shared',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-typecheck',title:'Canonical Â·TypeScript noEmit sáº£n pháº©m',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-nested-regression',title:'Canonical Â·6 Row con há»“i quy',count:6,kind:'unit',worker:'landing-page-nested-columns-worker.cjs'},
{id:'lp-rows-catalog',title:'Canonical - 4 catalog/factory contracts',count:4,kind:'ui',worker:'lp-canonical-rows/catalog-worker.cjs'},
{id:'lp-rows-migration',title:'Canonical Â·rehearsal DB riÃªng200templates',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-build-web',title:'Canonical Â·full Next build',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-build-api',title:'Canonical Â·API Shared overlay build',count:1,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-directional',title:'Canonical Â·8 hÆ°á»›ng chÃ¨n/ownership',count:8,kind:'unit',worker:'lp-canonical-rows/worker.cjs'},
{id:'lp-rows-layout-ui',title:'Canonical Â·7 nhÃ³m UI cÃ¢y/chia cá»™t',count:7,kind:'ui',worker:'lp-canonical-rows/ui-worker.cjs',runtime:'layout'},
{id:'lp-rows-compat-ui',title:'Canonical Â·4 há»“i quy layout/form/viewport',count:4,kind:'ui',worker:'lp-canonical-rows/ui-worker.cjs',runtime:'compat'},
{id:'lp-rows-native-ui',title:'Canonical Â·4 nhÃ³m native khi Ä‘á»•iRow',count:4,kind:'ui',worker:'lp-canonical-rows/ui-worker.cjs',runtime:'native'},
{id:'lp-rows-overlay-ui',title:'Canonical Â·8 nhÃ³m UI dáº¥u cá»™ng',count:8,kind:'ui',worker:'lp-canonical-rows/ui-worker.cjs',runtime:'overlay'}
]}).listen().then(console.log).catch(e=>{console.error(e);process.exitCode=1;});
