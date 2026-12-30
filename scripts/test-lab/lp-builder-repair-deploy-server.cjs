const path=require('path'),root=path.resolve(__dirname,'../..'),evidence=require('./evidence.cjs');evidence.atomic=require('./lp-canonical-rows/atomic.cjs')(evidence.atomic,path.join(root,'tmp/test-lab-lp-builder-repair-deploy'));
require('./lab-server.cjs').createLab({root,port:4442,output:path.join(root,'tmp/test-lab-lp-builder-repair-deploy'),suites:[
{id:'lp-fix123-build',title:'Build Web từ snapshot đã duyệt +3file',count:1,kind:'ui',worker:'lp-builder-repair-123/deploy-worker.cjs',runtime:'build'},
{id:'lp-fix123-candidate',title:'Next candidate · 3 sửa lỗi + Flatsome',count:13,kind:'ui',worker:'lp-builder-repair-123/live-worker.cjs',runtime:'candidate'},
{id:'lp-fix123-deploy',title:'Deploy Web-only local8080',count:1,kind:'ui',worker:'lp-builder-repair-123/deploy-worker.cjs',runtime:'deploy'},
{id:'lp-fix123-local',title:'Local8080 · 3 sửa lỗi + Flatsome',count:13,kind:'ui',worker:'lp-builder-repair-123/live-worker.cjs',runtime:'local'}]}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1;});
