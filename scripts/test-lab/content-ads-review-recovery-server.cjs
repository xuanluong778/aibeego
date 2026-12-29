const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4416,output:path.join(root,'tmp/test-lab-content-ads-review-recovery'),suites:[
 {id:'ads-recovery-ui',title:'Bản sửa ·5 nhóm phục hồi và chiều cao',count:5,kind:'ui',worker:'content-ads-review-recovery/ui-worker.cjs',runtime:'recovery'},
 {id:'ads-recovery-regression',title:'Bản sửa ·11 nhóm UI cũ',count:11,kind:'ui',worker:'content-ads-review-recovery/ui-worker.cjs',runtime:'regression'},
 {id:'ads-recovery-logic',title:'Bản sửa ·86 case logic cũ',count:86,kind:'unit',worker:'content-ads-review-recovery/unit-worker.cjs'},
 {id:'ads-recovery-typecheck',title:'Bản sửa ·Web typecheck',count:1,kind:'unit',worker:'content-ads-review-recovery/unit-worker.cjs'},
 {id:'ads-recovery-build',title:'Bản sửa ·Full Next build',count:1,kind:'unit',worker:'content-ads-review-recovery/unit-worker.cjs'},
 {id:'ads-recovery-candidate',title:'Bản sửa ·17 nhóm candidate',count:17,kind:'ui',worker:'content-ads-review-recovery/ui-worker.cjs',runtime:'candidate'},
 {id:'ads-recovery-local',title:'Bản sửa ·17 nhóm local8080',count:17,kind:'ui',worker:'content-ads-review-recovery/ui-worker.cjs',runtime:'local'},
]}).listen().then(x=>console.log(x)).catch(e=>{console.error(e);process.exitCode=1;});
