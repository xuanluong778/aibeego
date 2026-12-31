// Reuse the audited Web-only release workflow with this task's own evidence,
// current accepted base image, two-file overlay and gate ports.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'),old=path.join(__dirname,'../lp-corner-text-wrap');
function write(name,text){fs.writeFileSync(path.join(__dirname,name),text);}
for(const name of ['format.cjs','run-checks.cjs','start-build.cjs','run-deploy-checks.cjs']){
 let t=fs.readFileSync(path.join(old,name),'utf8').replaceAll('lp-corner-text-wrap','lp-free-axis-resize').replaceAll('lp-wrap-','lp-axis-').replaceAll('4445','4447').replaceAll('4446','4448');write(name,t);
}
let r=fs.readFileSync(path.join(old,'release.cjs'),'utf8').replaceAll('lp-corner-text-wrap','lp-free-axis-resize').replaceAll('corner-text-wrap-20261230','free-axis-resize-20261231').replaceAll('corner-wrap','free-axis').replaceAll('4446','4448').replaceAll('lp-wrap-','lp-axis-');
r=r.replace("JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-corner-resize-deploy/candidate.json')))","JSON.parse(fs.readFileSync(path.join(B.root,'tmp/lp-corner-text-wrap-deploy/candidate.json')))");
assert(r.includes("tmp/lp-corner-text-wrap-deploy/candidate.json"));write('release.cjs',r);
let d=fs.readFileSync(path.join(old,'deploy-worker.cjs'),'utf8').replaceAll('WRAP-','AXIS-').replaceAll('corner-wrap','free-axis');write('deploy-worker.cjs',d);
let l=fs.readFileSync(path.join(old,'live-worker.cjs'),'utf8');
const a=l.indexOf("if(process.argv.includes('--cleanup-only'))"),b=l.indexOf('async function step(');assert(a>0&&b>a);l=l.slice(0,a)+l.slice(b);
l=l.replaceAll('lp-wrap-ui-','lp-axis-ui-').replaceAll('aibeego.wrap.ui','aibeego.axis.ui').replaceAll('WRAP-IMAGE','AXIS-IMAGE').replace("['wrap','regression']","['axis','regression']");write('live-worker.cjs',l);
let s=fs.readFileSync(path.join(old,'../lp-corner-text-wrap-deploy-server.cjs'),'utf8').replaceAll('lp-corner-text-wrap','lp-free-axis-resize').replaceAll('lp-wrap-','lp-axis-').replaceAll('4446','4448').replaceAll('count:25','count:26').replaceAll('stable lines + 20 regressions','7 free axis + 18 regressions');
fs.writeFileSync(path.join(__dirname,'../lp-free-axis-resize-deploy-server.cjs'),s);
console.log('Prepared isolated release adapters; no build/deploy started');
