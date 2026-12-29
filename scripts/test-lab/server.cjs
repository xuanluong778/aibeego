const path=require('node:path'),{spawn}=require('node:child_process');
const {createLab}=require('./lab-server.cjs');
const root=path.resolve(__dirname,'../..');
const port=Number(process.env.TEST_LAB_PORT||4318);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid TEST_LAB_PORT');
const lab=createLab({root,port,output:path.join(root,'tmp/test-lab'),suites:require('./catalog.cjs')});
lab.listen().then(origin=>{console.log('Trang kiểm thử: '+origin);if(process.argv.includes('--open'))spawn('powershell',['-NoProfile','-Command',`Start-Process '${origin}'`],{windowsHide:true,stdio:'ignore'});const arg=process.argv.find(a=>a.startsWith('--run='));if(arg){const suite=require('./catalog.cjs').find(s=>s.id===arg.slice(6));if(suite)lab.start(suite);}}).catch(e=>{console.error(e.code==='EADDRINUSE'?'Test Lab đang chạy tại http://127.0.0.1:4318':e.message);process.exitCode=1;});
