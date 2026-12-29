const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4421,output:path.join(root,'tmp/test-lab-content-ads-rewrite-repair'),suites:[
{id:'ads-repair-backend',title:'Rewrite claim ·14 case',count:14,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-logic',title:'Rewrite ·86 hồi quy',count:86,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-landing',title:'Rewrite ·9 định tuyến trang đích',count:9,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-compile',title:'Rewrite ·compile API',count:1,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-build',title:'Rewrite ·build API overlay',count:1,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-artifact',title:'Rewrite ·14 compiled API',count:14,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-live',title:'Rewrite ·provider thật synthetic',count:1,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-local-artifact',title:'Rewrite ·14 API hậu deploy',count:14,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-local-live',title:'Rewrite ·provider hậu deploy',count:1,kind:'unit',worker:'content-ads-rewrite-repair/unit-worker.cjs'},
{id:'ads-repair-local-ui',title:'Rewrite ·25 nhóm UI local',count:25,kind:'ui',worker:'content-ads-rewrite-repair/ui-worker.cjs',runtime:'local'}
]}).listen().then(console.log).catch(e=>{console.error(e);process.exitCode=1;});
