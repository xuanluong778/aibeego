const fs=require('fs'),path=require('path'),vm=require('vm'),B=require('../content-ads-rewrite-repair/baseline.cjs');
const root=B.root,dir=path.join(root,'tmp/lp-builder-audit-20261230');fs.mkdirSync(dir,{recursive:true});
const file=path.join(dir,'baseline.json');if(fs.existsSync(file))throw Error('Audit baseline already exists; preserve it');
const source=B.source(),runtime=B.runtime();fs.writeFileSync(file,JSON.stringify({at:new Date().toISOString(),source,runtime},null,2));
function capture(name){let suites;const requireLocal=require('module').createRequire(path.join(root,'scripts/test-lab',name));vm.runInNewContext(fs.readFileSync(path.join(root,'scripts/test-lab',name),'utf8'),{require:n=>n==='./lab-server.cjs'?{createLab:config=>{suites=config.suites;return{listen:()=>Promise.resolve('captured')};}}:requireLocal(n),__dirname:path.join(root,'scripts/test-lab'),process:{env:{}},console:{log(){},error(){}}},{filename:name});return suites;}
const catalog=require('../catalog.cjs'),phase2=capture('landing-page-phase2-server.cjs'),nested=capture('landing-page-nested-columns-server.cjs'),flatsome=capture('lp-flatsome-ux-server.cjs');
const ids=new Set(['landing-page-unit','landing-page-phase1-p0','landing-page-phase1-p1','landing-page-nested-columns','landing-page-nested-columns-ui','landing-page-builder-ux','landing-page-text-resize','landing-page-section-height','landing-page-equal-columns']);
const suites=catalog.filter(s=>ids.has(s.id));
for(const s of phase2)if(!['landing-page-phase2-data-baseline','landing-page-phase2-cream-parity-ui'].includes(s.id))suites.push(s);
for(const s of flatsome)if(['lp-flatsome-local-ui','lp-rows-directional','lp-rows-catalog','lp-rows-native-ui','lp-rows-layout-ui'].includes(s.id))suites.push(s);
const unique=[...new Map(suites.map(s=>[s.id,s])).values()];
fs.writeFileSync(path.join(dir,'suites.json'),JSON.stringify(unique,null,2));
const files=Object.keys(source).filter(p=>p.startsWith('apps/web/src/components/landing-pages/')||p.startsWith('apps/api/src/landing-pages/')||p.startsWith('packages/shared/src/landing-page'));
const inventory=files.map(p=>({path:p,sha:source[p],lines:fs.readFileSync(path.join(root,p),'utf8').split(/\r?\n/).length}));fs.writeFileSync(path.join(dir,'inventory.json'),JSON.stringify(inventory,null,2));
console.log(JSON.stringify({productFiles:files.length,sourceLines:inventory.reduce((n,f)=>n+f.lines,0),suites:unique.length,groups:unique.reduce((n,s)=>n+s.count,0),protectedServices:runtime.length}));
