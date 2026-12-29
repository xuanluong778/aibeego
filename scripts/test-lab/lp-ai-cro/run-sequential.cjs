const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../..'),dir=fs.readFileSync(path.join(root,'tmp/lp-ai-cro-implementation-current.txt'),'utf8').trim(),results=[];
const suites=process.argv.slice(2);
for(const suite of suites){
 console.log('Bắt đầu gate: '+suite);
 const p=spawnSync(process.execPath,['scripts/test-lab/run.cjs',suite],{cwd:root,env:{...process.env,TEST_LAB_PORT:'4404'},encoding:'utf8',windowsHide:true,timeout:900000,maxBuffer:8e6});
 process.stdout.write(p.stdout||'');process.stderr.write(p.stderr||'');
 const id=/Lượt chạy: ([a-f0-9]{12})/.exec(p.stdout||'')?.[1];
 const report=id?JSON.parse(fs.readFileSync(path.join(root,'tmp/test-lab-lp-ai-cro',id+'.json'))):null;
 const pass=p.status===0&&report?.status==='PASS'&&report?.cleanup==='PASS';
 results.push({suite,id,status:report?.status||'FAILED',cleanup:report?.cleanup||'UNVERIFIED',passedCases:report?.events.filter(e=>e.type==='case-end'&&e.status==='PASS').length||0});
 fs.writeFileSync(path.join(root,dir,'batch-'+process.pid+'.json'),JSON.stringify(results,null,2));
 if(!pass){console.error('Dừng tại '+suite+'; không chạy gate tiếp theo.');process.exitCode=1;break;}
}
