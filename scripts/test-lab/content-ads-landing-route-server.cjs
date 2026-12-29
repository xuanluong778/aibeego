const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4418,output:path.join(root,'tmp/test-lab-content-ads-landing-route'),suites:[
 {id:'ads-landing-backend',title:'Trang đích ·9 case backend',count:9,kind:'unit',worker:'content-ads-landing-route/unit-worker.cjs'},
 {id:'ads-landing-logic',title:'Trang đích ·86 case cũ',count:86,kind:'unit',worker:'content-ads-landing-route/unit-worker.cjs'},
 {id:'ads-landing-ui',title:'Trang đích ·3 nhóm UI mới',count:3,kind:'ui',worker:'content-ads-landing-route/ui-worker.cjs',runtime:'landing'},
 {id:'ads-landing-regression',title:'Trang đích ·21 nhóm UI cũ',count:21,kind:'ui',worker:'content-ads-landing-route/ui-worker.cjs',runtime:'regression'},
 {id:'ads-landing-compile',title:'Trang đích ·API emit/Web types',count:2,kind:'unit',worker:'content-ads-landing-route/unit-worker.cjs'},
 {id:'ads-landing-build',title:'Trang đích ·API overlay +fullWeb',count:1,kind:'unit',worker:'content-ads-landing-route/unit-worker.cjs'},
 {id:'ads-landing-artifact',title:'Trang đích ·9 case API artifact',count:9,kind:'unit',worker:'content-ads-landing-route/unit-worker.cjs'},
 {id:'ads-landing-candidate',title:'Trang đích ·25 nhóm candidate',count:25,kind:'ui',worker:'content-ads-landing-route/ui-worker.cjs',runtime:'candidate'},
 {id:'ads-landing-local-artifact',title:'Trang đích ·9 case API đang chạy',count:9,kind:'unit',worker:'content-ads-landing-route/unit-worker.cjs'},
 {id:'ads-landing-local',title:'Trang đích ·25 nhóm local',count:25,kind:'ui',worker:'content-ads-landing-route/ui-worker.cjs',runtime:'local'},
]}).listen().then(x=>console.log(x)).catch(e=>{console.error(e);process.exitCode=1;});
