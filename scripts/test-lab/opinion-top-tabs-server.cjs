const path = require('path');
const {createLab}=require('./lab-server.cjs');
const root=path.resolve(__dirname,'../..');
createLab({root,port:4409,output:path.join(root,'tmp/test-lab-opinion-top-tabs'),suites:[
 {id:'opinion-top-tabs-source',title:'Tách tab Chính kiến · 9 nhóm UI + hồi quy nguồn',count:9,kind:'ui',worker:'opinion-top-tabs/worker.cjs',runtime:'source'},
 {id:'opinion-top-tabs-local',title:'Tách tab Chính kiến · 9 nhóm Next production8080',count:9,kind:'ui',worker:'opinion-top-tabs/worker.cjs',runtime:'local'},
]}).listen().then(origin=>console.log('Test Lab '+origin)).catch(e=>{console.error(e);process.exitCode=1});
