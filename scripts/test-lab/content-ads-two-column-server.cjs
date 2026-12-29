const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4415,output:path.join(root,'tmp/test-lab-content-ads-two-column'),suites:[
 {id:'ads-columns-layout',title:'Hai cột · 3nhóm layout/dock/isolation',count:3,kind:'ui',worker:'content-ads-two-column/ui-worker.cjs',runtime:'layout'},
 {id:'ads-columns-workflow',title:'Hai cột · 5nhóm chọn/sửa/apply/stale/undo',count:5,kind:'ui',worker:'content-ads-two-column/ui-worker.cjs',runtime:'workflow'},
 {id:'ads-columns-media',title:'Hai cột · 3nhóm URL/media/công cụ',count:3,kind:'ui',worker:'content-ads-two-column/ui-worker.cjs',runtime:'media'},
 {id:'ads-columns-regression',title:'Hai cột ·86logic hồi quy P1 giữ nguyên',count:86,kind:'unit',worker:'content-ads-two-column/unit-worker.cjs'},
 {id:'ads-columns-typecheck',title:'Hai cột ·Web typecheck',count:1,kind:'unit',worker:'content-ads-two-column/unit-worker.cjs'},
 {id:'ads-columns-build',title:'Hai cột ·Full Next build',count:1,kind:'unit',worker:'content-ads-two-column/unit-worker.cjs'},
 {id:'ads-columns-candidate',title:'Hai cột ·11UI +đối chứng Next candidate',count:12,kind:'ui',worker:'content-ads-two-column/ui-worker.cjs',runtime:'candidate'},
 {id:'ads-columns-local',title:'Hai cột ·11UI +đối chứng local8080',count:12,kind:'ui',worker:'content-ads-two-column/ui-worker.cjs',runtime:'local'},
]}).listen().then(x=>console.log(x)).catch(e=>{console.error(e);process.exitCode=1;});
