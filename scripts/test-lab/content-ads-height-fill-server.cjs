const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4417,output:path.join(root,'tmp/test-lab-content-ads-height-fill'),suites:[
 {id:'ads-height-ui',title:'Vùng đọc ·5 nhóm kích thước/scroll/mobile',count:5,kind:'ui',worker:'content-ads-height-fill/ui-worker.cjs',runtime:'height'},
 {id:'ads-height-regression',title:'Vùng đọc ·16 nhóm UI hồi quy',count:16,kind:'ui',worker:'content-ads-height-fill/ui-worker.cjs',runtime:'regression'},
 {id:'ads-height-logic',title:'Vùng đọc ·86 case logic',count:86,kind:'unit',worker:'content-ads-height-fill/unit-worker.cjs'},
 {id:'ads-height-typecheck',title:'Vùng đọc ·Web typecheck',count:1,kind:'unit',worker:'content-ads-height-fill/unit-worker.cjs'},
 {id:'ads-height-build',title:'Vùng đọc ·full Next build',count:1,kind:'unit',worker:'content-ads-height-fill/unit-worker.cjs'},
 {id:'ads-height-candidate',title:'Vùng đọc ·22 nhóm candidate',count:22,kind:'ui',worker:'content-ads-height-fill/ui-worker.cjs',runtime:'candidate'},
 {id:'ads-height-local',title:'Vùng đọc ·22 nhóm local8080',count:22,kind:'ui',worker:'content-ads-height-fill/ui-worker.cjs',runtime:'local'},
]}).listen().then(x=>console.log(x)).catch(e=>{console.error(e);process.exitCode=1;});
