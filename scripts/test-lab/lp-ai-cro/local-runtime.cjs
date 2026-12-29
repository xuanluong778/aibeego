const fs=require('node:fs'),path=require('node:path'),{isDeepStrictEqual:eq}=require('node:util');
// Protect every website/service container captured in the58-container baseline.
// A separately owned, network-none Opinion Test Lab may run transient workers.
module.exports=(B,baseline,current,replace=[])=>{
 const known=new Set(baseline.map(c=>c.name)),extras=current.filter(c=>!known.has(c.name));
 const external=extras.map(c=>{const m=/^opinion-upg-([a-f0-9]{12})$/.exec(c.name),file=m&&path.join(B.root,'tmp/test-lab-opinion-upgrade',m[1]+'.json');let report;try{if(file&&fs.existsSync(file))report=JSON.parse(fs.readFileSync(file));}catch{}
  const inspect=JSON.parse(B.docker(['inspect',c.id]))[0];return {name:c.name,id:c.id,recognized:Boolean(m&&report?.id===m[1]&&Object.keys(inspect.NetworkSettings.Networks||{}).every(n=>n==='none')),owner:'separate Opinion Test Lab',reportStatus:report?.status};
 });
 return {protectedUnchanged:baseline.filter(c=>!replace.includes(c.name)).every(c=>current.some(n=>eq(c,n))),externalRecognized:external.every(c=>c.recognized),external};
};
