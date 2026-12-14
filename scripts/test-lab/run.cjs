const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),port=Number(process.env.TEST_LAB_PORT||4318);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid TEST_LAB_PORT');
const origin='http://127.0.0.1:'+port;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function state(){return fetch(origin+'/api/state').then(r=>r.json());}
async function main(){
 let s;try{s=await state();}catch{
  const folder=path.join(root,'tmp');fs.mkdirSync(folder,{recursive:true});
  const child=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{cwd:root,detached:true,windowsHide:true,stdio:['ignore',fs.openSync(path.join(folder,'test-lab-server.out.log'),'a'),fs.openSync(path.join(folder,'test-lab-server.err.log'),'a')]});child.unref();
  for(let i=0;i<30;i++){try{s=await state();break;}catch{await pause(300);}}
 }
 if(!s?.suites)throw new Error('Không mở được Test Lab hoặc cổng đang do ứng dụng khác sử dụng');
 if(s.workspaceRoot!==root)throw new Error('Test Lab trên cổng này thuộc checkout khác; chọn TEST_LAB_PORT riêng');
 console.log('Trang kiểm thử: '+origin);
 if(process.platform==='win32')spawn('powershell',['-NoProfile','-Command',`Start-Process '${origin}'`],{windowsHide:true,stdio:'ignore'}).unref();
 const suite=process.argv[2];if(!suite||suite==='--open')return;
 const res=await fetch(origin+'/api/runs',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Test-Lab-Token':s.csrf},body:JSON.stringify({suite})});const run=await res.json();if(!res.ok)throw new Error(run.error);
 console.log('Lượt chạy: '+run.id);let last=0;
 while(true){const report=await fetch(origin+'/api/runs/'+run.id).then(r=>r.json());for(const e of report.events.slice(last))if(['case-end','cleanup','error'].includes(e.type))console.log((e.caseId||e.type)+': '+e.status);last=report.events.length;if(report.status!=='RUNNING'){console.log('Kết quả: '+report.status+'; dọn dữ liệu: '+report.cleanup);process.exitCode=report.status==='PASS'?0:1;return;}await pause(1200);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
