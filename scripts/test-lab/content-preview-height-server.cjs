const path=require('path'),{createLab}=require('./lab-server.cjs'),root=path.resolve(__dirname,'../..');
createLab({root,port:4410,output:path.join(root,'tmp/test-lab-content-preview-height'),suites:[
 {id:'content-preview-height-source',title:'Xem lớn Content · 5 nhóm layout/callback cô lập',count:5,kind:'ui',worker:'content-preview-height/worker.cjs',runtime:'source'},
 {id:'content-preview-height-local',title:'Xem lớn Content · 3 nhóm Next production8080',count:3,kind:'ui',worker:'content-preview-height/worker.cjs',runtime:'local'},
]}).listen().then(origin=>console.log('TestLab '+origin)).catch(e=>{console.error(e);process.exitCode=1});
