const path=require('path'),root=path.resolve(__dirname,'../..'),evidence=require('./evidence.cjs');evidence.atomic=require('./lp-canonical-rows/atomic.cjs')(evidence.atomic,path.join(root,'tmp/test-lab-lp-corner-deploy'));
require('./lab-server.cjs').createLab({root,port:4444,output:path.join(root,'tmp/test-lab-lp-corner-deploy'),suites:[
{id:'lp-corner-build',title:'Build Web: accepted snapshot + five Landing Page files',count:1,kind:'ui',worker:'lp-corner-resize/deploy-worker.cjs',runtime:'build'},
{id:'lp-corner-candidate',title:'Next candidate: new contract + regression',count:21,kind:'ui',worker:'lp-corner-resize/live-worker.cjs',runtime:'candidate'},
{id:'lp-corner-deploy',title:'Deploy Web-only local8080',count:1,kind:'ui',worker:'lp-corner-resize/deploy-worker.cjs',runtime:'deploy'},
{id:'lp-corner-local',title:'Local8080: new contract + regression',count:21,kind:'ui',worker:'lp-corner-resize/live-worker.cjs',runtime:'local'}]}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1});
