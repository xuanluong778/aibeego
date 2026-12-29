const fs=require('fs'),path=require('path'),B=require('../spa-review-g0/baseline.cjs');
const names=JSON.parse(fs.readFileSync(path.join(B.root,'tmp/content-ads-landing-route-20261229/deployed.json'))).runtime.map(c=>c.name),read=B.runtime;
module.exports={...B,runtime(){const all=read();return names.map(name=>{const c=all.find(c=>c.name===name);if(!c)throw Error('Persistent baseline service missing '+name);return c;}).sort((a,b)=>a.name.localeCompare(b.name));}};
