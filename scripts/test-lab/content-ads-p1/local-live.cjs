const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),assert=require('assert/strict'),B=require('../spa-review-g0/baseline.cjs');
module.exports=[{id:'AI-LOCAL-LIVE',title:'Provider thật với module checker đang chạy trên local',input:'Bình giữ nhiệt 500 ml, giá 299.000đ.',expected:{configured:true,providerOk:true,jsonValid:true,grounded:true,websiteDBUsed:false},run({out}){
 const candidate=require(path.join(B.root,'tmp/content-ads-p1-20261228/api-candidate.json'));
 assert.equal(JSON.parse(B.docker(['inspect','marketingspa-api']))[0].Image,candidate.id);
 const code='globalThis.STUDIO_PROBE_SOURCES={};\n'+fs.readFileSync(path.join(__dirname,'live-review-probe.cjs'),'utf8').replace("load=name=>Module._load('./'+name,parent,false)","load=name=>require(baseDir+'/'+name+'.js')");
 const r=spawnSync('docker',['exec','-i','marketingspa-api','node','-'],{input:code,encoding:'utf8',windowsHide:true,timeout:135000,maxBuffer:1e6});
 fs.writeFileSync(path.join(out,'live-module-summary.log'),(r.stdout||'')+(r.stderr||''));
 assert.equal(r.status,0,'Probe failed; safe summary only');
 return JSON.parse(r.stdout.trim().split(/\r?\n/).at(-1));
}}];
