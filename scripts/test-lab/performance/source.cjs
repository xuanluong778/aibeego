const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {harness}=require('../execution-standardization/fixture.cjs');
const {root,ts}=harness;
const files={overview:'apps/api/src/chatbot-cskh/chatbot-cskh.service.ts',aggregate:'apps/worker/src/lib/messaging-campaign-helpers.ts',dispatch:'apps/worker/src/processors/messaging-campaign-dispatch.ts',realtime:'apps/web/src/providers/realtime-provider.tsx'};
function file(key,before=false){return (before?'tmp/performance-2026-12-15/original/':'')+files[key];}
function verifyOriginals(){const manifest=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/performance-2026-12-15/baseline-source.json')));for(const f of Object.values(files)){const data=fs.readFileSync(path.join(root,'tmp/performance-2026-12-15/original',f));if(crypto.createHash('sha256').update(data).digest('hex')!==manifest[f])throw Error('Original source hash mismatch: '+f);}return manifest;}
function load(file,bindings,globals={}){
  const exports={};const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,experimentalDecorators:true}}).outputText;
  vm.runInNewContext(code,{exports,Date,Buffer,URL,queueMicrotask,setTimeout,clearTimeout,console,process:{env:{}},require(name){if(Object.hasOwn(bindings,name))return bindings[name];throw Error('Unbound dependency/network forbidden: '+name);},...globals},{filename:file});return exports;
}
module.exports={root,ts,harness,files,file,load,verifyOriginals};
