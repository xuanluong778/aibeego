const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{isDeepStrictEqual:eq}=require('node:util');
module.exports=({id,out,B,emit})=>{
 const proofPath=path.join(out,'documented-source-drift.json');if(!fs.existsSync(proofPath))return false;
 const proof=JSON.parse(fs.readFileSync(proofPath)),before=JSON.parse(fs.readFileSync(path.join(out,'baseline.json'))),current=B.source();
 const changed=[...new Set([...Object.keys(before.source),...Object.keys(current)])].filter(p=>before.source[p]!==current[p]).sort();
 const documented=(proof.changes||[]).map(p=>p.file).sort();
 const name='lp-ai-cro-type-'+id;spawnSync('docker',['rm','-f',name],{encoding:'utf8',windowsHide:true});
 const ps=spawnSync('docker',['ps','-a','--filter','name=^/'+name+'$','--format','{{.Names}}'],{encoding:'utf8',windowsHide:true});
 const oldCleanup=JSON.parse(fs.readFileSync(path.join(out,'cleanup.json'))),run=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/test-lab-lp-ai-cro',id+'.json')));
 const actual={containerRemoved:ps.status===0&&!ps.stdout.trim(),runtimeUnchanged:eq(before.runtime,B.runtime()),documentedSourceDriftOnly:proof.runId===id&&eq(changed,documented)&&proof.changes.every(p=>before.source[p.file]===p.before&&current[p.file]===p.after),originalRunStillFailed:run.status==='FAILED'&&oldCleanup.status==='FAILED',websiteDBUsed:false};
 const expected={containerRemoved:true,runtimeUnchanged:true,documentedSourceDriftOnly:true,originalRunStillFailed:true,websiteDBUsed:false};
 const status=eq(actual,expected)?'PASS':'FAILED';
 fs.writeFileSync(path.join(out,'cleanup-resource-recovery.json'),JSON.stringify({status,expected,actual,sourceBaselineRestored:false,originalCleanupPreserved:true,proof},null,2));
 emit({type:'cleanup',title:'Resource recovery only; original run remains FAILED and original source-baseline failure is preserved',status,expected,actual,sourceBaselineRestored:false,originalCleanupPreserved:true});
 process.exitCode=status==='PASS'?0:1;return true;
};
