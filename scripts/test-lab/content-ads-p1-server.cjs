const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4413,output:path.join(root,'tmp/test-lab-content-ads-p1'),suites:[
 {id:'ads-p1-ai',title:'P1-1 · Chín contract AI/evidence/diagnostic',count:9,kind:'ui',worker:'content-ads-p1/ai-worker.cjs'},
 {id:'ads-p1-ai-live',title:'P1-1 · Một probe provider thật, dữ liệu tổng hợp',count:1,kind:'unit',worker:'content-ads-p1/worker.cjs'},
 {id:'ads-p1-ai-ui',title:'P1-1 · Thông báo nguyên nhân AI trên UI',count:1,kind:'ui',worker:'content-ads-p1/ui-worker.cjs',runtime:'ai'},
 {id:'ads-p1-rules',title:'P1-2 · Mười lăm contract ngôn ngữ/cam kết',count:15,kind:'unit',worker:'content-ads-p1/worker.cjs'},
 {id:'ads-p1-regression',title:'P1-2 · Hồi quy60legacy và26P0',count:86,kind:'unit',worker:'content-ads-p1/worker.cjs'},
 {id:'ads-p1-ui',title:'P1-3 · Bảy nhóm UI ba bước',count:7,kind:'ui',worker:'content-ads-p1/ui-worker.cjs',runtime:'ui'},
 {id:'ads-p1-compile',title:'P1-4 · API và Web typecheck',count:2,kind:'unit',worker:'content-ads-p1/worker.cjs'},
 {id:'ads-p1-build',title:'P1-4 · API overlay và full Next build',count:2,kind:'unit',worker:'content-ads-p1/worker.cjs'},
 {id:'ads-p1-artifact',title:'P1-4 · Năm mươi contract trên API artifact',count:50,kind:'ui',worker:'content-ads-p1/artifact-host.cjs',runtime:'candidate'},
 {id:'ads-p1-candidate-ui',title:'P1-4 · Bảy UI và tab đối chứng trên Next candidate',count:8,kind:'ui',worker:'content-ads-p1/ui-worker.cjs',runtime:'candidate'},
 {id:'ads-p1-local-artifact',title:'P1-4 · API artifact local8080',count:50,kind:'ui',worker:'content-ads-p1/artifact-host.cjs',runtime:'local'},
 {id:'ads-p1-local-ui',title:'P1-4 · UI local8080 và tab đối chứng',count:8,kind:'ui',worker:'content-ads-p1/ui-worker.cjs',runtime:'local'},
 {id:'ads-p1-local-live',title:'P1-4 · Provider thật/module checker local, dữ liệu tổng hợp',count:1,kind:'unit',worker:'content-ads-p1/worker.cjs'},
]}).listen().then(x=>console.log('Test Lab '+x)).catch(e=>{console.error(e);process.exitCode=1;});
