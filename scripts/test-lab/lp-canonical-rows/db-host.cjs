const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'),dir=path.join(root,'tmp/lp-canonical-rows-20261229');
function script(payload){
 const crypto=require('crypto'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'compiled-manifest.json'))),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');for(const [p,h]of Object.entries(manifest.sources))assert.equal(sha(path.join(root,p)),h,'Source changed since compiled gate: '+p);for(const [p,h]of Object.entries(manifest.artifacts))assert.equal(sha(path.join(dir,'shared-compiled',p)),h,'Compiled artifact changed: '+p);

 const rows=fs.readFileSync(path.join(dir,'shared-compiled/landing-page-section-rows.js'),'utf8'),hier=fs.readFileSync(path.join(dir,'shared-compiled/landing-page-template-rows.js'),'utf8'),core=fs.readFileSync(path.join(__dirname,'db-core.cjs'),'utf8');
 return `const r={exports:{}};new Function('module','exports',${JSON.stringify(rows)})(r,r.exports);const h={exports:{}};new Function('module','exports','require',${JSON.stringify(hier)})(h,h.exports,n=>{if(n==='./landing-page-section-rows')return r.exports;throw Error('Unexpected normalizer dependency');});const core={exports:{}};new Function('module','exports','require','N',${JSON.stringify(core)})(core,core.exports,require,{...r.exports,...h.exports});core.exports(JSON.parse(${JSON.stringify(JSON.stringify(payload))})).then(v=>console.log(JSON.stringify(v))).catch(e=>{console.error(e.stack);process.exitCode=1;});`;
}
function invoke(args,payload){const r=spawnSync('docker',args,{input:script(payload),encoding:'utf8',windowsHide:true,timeout:150000,maxBuffer:40e6});if(r.status!==0){const error=new Error('DB operation failed: '+(r.stderr||'').slice(-3000));error.diagnostics={stdout:r.stdout,stderr:r.stderr,status:r.status};throw error;}return JSON.parse(r.stdout);}
module.exports={root,dir,script,invoke};
