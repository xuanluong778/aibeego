const path=require('node:path'),{createLab}=require('./lab-server.cjs');
const root=path.resolve(__dirname,'../..');
createLab({root,port:4403,output:path.join(root,'tmp/test-lab-lp-ai-viewport'),suites:[
 {id:'lp-ai-preview-viewport-local',title:'AI preview vừa viewport · deployed copy',count:4,kind:'ui',worker:'lp-ai-preview-viewport-worker.cjs',runtime:'local'},
 {id:'lp-ai-preview-viewport-source',title:'AI preview vừa viewport · source',count:4,kind:'ui',worker:'lp-ai-preview-viewport-worker.cjs',runtime:'source'},
 {id:'lp-ai-viewport-typecheck',title:'TypeScript sidebar9',count:1,kind:'ui',worker:'lp-ai-sidebar-typecheck-worker.cjs'},
 {id:'lp-ai-viewport-sidebar-regression',title:'Sidebar regression17',count:17,kind:'ui',worker:'lp-ai-sidebar-worker.cjs',runtime:'sidebar-complete-ui'},
 {id:'lp-ai-viewport-outline-regression',title:'Outline regression2',count:2,kind:'ui',worker:'lp-ai-finalize-worker.cjs',runtime:'outline-ui'}
]}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1});
