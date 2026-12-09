const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const program=`const c=new(require('@marketingspa/database').PrismaClient)({datasources:{db:{url:'postgresql://qa:qa@127.0.0.1:1/qa'}}});console.log(JSON.stringify(c._runtimeDataModel));`;
const before=JSON.parse(execFileSync('docker',['exec','marketingspa-api','node','-e',program],{encoding:'utf8',maxBuffer:20*1024*1024}));
const after=JSON.parse(execFileSync('docker',['run','--rm','aibeego-api:local-business-goals-20261208','node','-e',program],{encoding:'utf8',maxBuffer:20*1024*1024}));
const planner=after.models.BusinessGoalScenario.fields.find(f=>f.name==='planner');
after.models.BusinessGoalScenario.fields=after.models.BusinessGoalScenario.fields.filter(f=>f.name!=='planner');
const diffs=[];
function compare(a,b,p=''){
 if(typeof a!==typeof b||a===null||b===null){if(a!==b)diffs.push({path:p,before:a,after:b});return;}
 if(typeof a!=='object'){if(a!==b)diffs.push({path:p,before:a,after:b});return;}
 for(const key of new Set([...Object.keys(a),...Object.keys(b)]))compare(a[key],b[key],p+'/'+key);
}
compare(before,after);
const target=path.resolve('tmp/business-goals-release-20261208/runtime-audit.json');
const structural=diffs.filter(d=>!d.path.endsWith('/documentation'));
const documentation=diffs.filter(d=>d.path.endsWith('/documentation'));
fs.writeFileSync(target,JSON.stringify({models:Object.keys(before.models).length,planner,structuralDifferences:structural,documentationFormatting:documentation},null,2));
console.log(JSON.stringify({planner,models:Object.keys(before.models).length,structuralDifferences:structural.length,documentationFormatting:documentation.length}));
if(structural.length)process.exitCode=1;
