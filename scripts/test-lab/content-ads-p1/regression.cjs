const fs=require('fs'),path=require('path'),B=require('../spa-review-g0/baseline.cjs');
let n=0;
module.exports=[...Array.from({length:8},(_,i)=>require('../studio/stage-'+String(i+1).padStart(2,'0')+'.cjs')).flat().map(c=>({
 ...c,id:'REG-'+String(++n).padStart(2,'0'),async run({step,owned}){const directory=path.join(owned,this.id);fs.mkdirSync(directory);try{return await c.run({directory,step,root:B.root},structuredClone(c.input));}finally{if(path.dirname(path.resolve(directory))!==path.resolve(owned))throw Error('Unsafe cleanup');fs.rmSync(directory,{recursive:true,force:true});if(fs.existsSync(directory))throw Error('Fixture cleanup failed');}}
})),...['scope','context','rewrite'].flatMap(s=>require('../content-ads-p0/'+s+'.cjs'))];
