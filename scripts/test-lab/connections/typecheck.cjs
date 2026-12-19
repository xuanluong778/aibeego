const fs=require('node:fs'),path=require('node:path');
const {root,ts}=require('../../helpers/security-regression-harness.cjs');
module.exports=function typecheck(directory, web = false) {
  function shim(name,replacements) {
    const dist=path.join(root,'packages',name,'dist'),file=path.join(directory,name+'.ts');
    let text=fs.readFileSync(path.join(dist,'index.d.ts'),'utf8').split(/\r?\n/).filter(l=>!replacements.some(n=>l.includes("'./"+n+"'")||l.includes('"./'+n+'"'))).join('\n');
    text=text.replace(/from (['"])(\.[^'"]+)\1/g,(_,q,p)=>'from '+q+path.resolve(dist,p).replaceAll('\\','/')+q);
    for(const n of replacements)text+="\nexport * from '"+path.join(root,'packages',name,'src',n).replaceAll('\\','/')+"';";
    fs.writeFileSync(file,text);return file;
  }
  const shared=path.join(root,'packages/shared/src/index.ts');
  const database=shim('database',['plan-policy','work-member-policy','credit-ledger','gift-entitlements','gift-credit']);
  const targets=['apps/worker/src/processors/email-campaign-send.ts','packages/shared/src/messaging-webhook-normalize.ts','packages/shared/src/provider-request.ts','packages/shared/src/zalo-api.ts','packages/shared/src/email-providers/brevo.ts','packages/shared/src/email-providers/ses.ts','packages/shared/src/email-providers/smtp.ts','apps/api/src/messaging/providers/connection-validation.ts','apps/api/src/messaging/channel-connections.service.ts','apps/api/src/email-marketing/email-marketing.service.ts','apps/api/src/messaging/messaging-webhook-ingress.service.ts','apps/api/src/messaging/messaging-webhook.controller.ts','apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts','apps/api/src/email-marketing/brevo-webhook.service.ts','apps/worker/src/processors/messaging-webhook.ts','apps/worker/src/processors/messaging-send.ts','apps/worker/src/lib/zalo-token-refresh.ts','packages/shared/src/messaging-send-http.ts','apps/api/src/chatbot-cskh/chatbot-cskh.service.ts','apps/worker/src/lib/messaging-campaign-helpers.ts','apps/worker/src/processors/messaging-campaign-dispatch.ts',...(web?['apps/web/src/providers/realtime-provider.tsx','apps/web/src/lib/realtime-query-invalidator.ts']:[])];
  const base=JSON.parse(fs.readFileSync(path.join(root,'packages/config/tsconfig.base.json'))).compilerOptions;
  const converted=ts.convertCompilerOptionsFromJson({...base,module:'CommonJS',moduleResolution:'Node',experimentalDecorators:true,emitDecoratorMetadata:true,jsx:'react-jsx',lib:['ES2022','DOM'],declaration:false,declarationMap:false,noEmit:true,incremental:false,baseUrl:root,paths:{'@/*':['apps/web/src/*'],'@marketingspa/shared':[shared],'@marketingspa/shared/dist/*':['packages/shared/src/*'],'@marketingspa/database':[database]}},root);
  const options=converted.options;
  const pnpmDir=path.join(root,'node_modules/.pnpm');
  const pnpmEntries=fs.existsSync(pnpmDir)?fs.readdirSync(pnpmDir):[];
  for(const entry of pnpmEntries) {
    const match=/^@types\+([^@]+)@/.exec(entry);if(!match)continue;
    try{const dir=path.dirname(require.resolve('@types/'+match[1]+'/package.json')),meta=JSON.parse(fs.readFileSync(path.join(dir,'package.json'))),file=path.join(dir,meta.types||meta.typings||'index.d.ts');if(fs.existsSync(file))options.paths[match[1].replace('__','/')]=[file];}catch{}
  }
  const resolvePnpmPkg=pkg=>{
    const prefix=pkg.replace('/','+')+'@';
    const entry=pnpmEntries.find(e=>e.startsWith(prefix));
    if(!entry)return null;
    const p=path.join(pnpmDir,entry,'node_modules',pkg,'package.json');
    return fs.existsSync(p)?p:null;
  };
  const extFor=file=>file.endsWith('.d.cts')?ts.Extension.Dcts:file.endsWith('.d.mts')?ts.Extension.Dmts:file.endsWith('.d.ts')?ts.Extension.Dts:ts.Extension.Ts;
  options.typeRoots=[path.dirname(path.dirname(require.resolve('@types/node/package.json')))];
  if(web){const reactTypes=path.dirname(require.resolve('@types/react/package.json'));options.paths['react/jsx-runtime']=[path.join(reactTypes,'jsx-runtime.d.ts')];options.typeRoots.push(path.dirname(reactTypes));}
  const rxTypes=path.join(path.dirname(require.resolve('rxjs/package.json')),'dist/types/index.d.ts');
  if(fs.existsSync(rxTypes))options.paths.rxjs=[rxTypes];
  const host=ts.createCompilerHost(options);
  host.resolveModuleNames=(names,containing)=>names.map(name=>{
    const found=ts.resolveModuleName(name,containing,options,host).resolvedModule;if(found)return found;
    try {
      // Backup copies can lose pnpm junctions; honor installed package subpath type exports.
      if(!name.startsWith('.')&&!path.isAbsolute(name)) {
        const parts=name.split('/'),packageName=name.startsWith('@')?parts.slice(0,2).join('/'):parts[0];
        const subpath=parts.slice(name.startsWith('@')?2:1).join('/');
        let packageFile=null;
        try {packageFile=require.resolve(packageName+'/package.json',{paths:[path.dirname(containing)]});}catch{}
        if(!packageFile)try{packageFile=require.resolve(packageName+'/package.json');}catch{}
        if(!packageFile)packageFile=resolvePnpmPkg(packageName);
        if(packageFile){
          const meta=JSON.parse(fs.readFileSync(packageFile));
          const entry=meta.exports?.[subpath?'./'+subpath:'.'];
          const target=(typeof entry?.types==='string'?entry.types:undefined)||(!subpath?(meta.types||meta.typings):undefined);
          if(target){const file=path.resolve(path.dirname(packageFile),target);if(fs.existsSync(file))return {resolvedFileName:file,extension:extFor(file),isExternalLibraryImport:true};}
        }
      }
      let file;try{file=require.resolve(name,{paths:[path.dirname(containing)]});}catch{file=require.resolve(name);}
      if(file.endsWith('.js')&&fs.existsSync(file.replace(/\.js$/,'.d.ts')))file=file.replace(/\.js$/,'.d.ts');
      if(file.endsWith('.cjs')&&fs.existsSync(file.replace(/\.cjs$/,'.d.cts')))file=file.replace(/\.cjs$/,'.d.cts');
      if(file.endsWith('.mjs')&&fs.existsSync(file.replace(/\.mjs$/,'.d.mts')))file=file.replace(/\.mjs$/,'.d.mts');
      if(file.endsWith('.js')&&!fs.existsSync(file.replace(/\.js$/,'.d.ts'))&&fs.existsSync(file.replace(/\.js$/,'.d.mts')))file=file.replace(/\.js$/,'.d.mts');
      if(!/\.[cm]?tsx?$/.test(file)) {
        let dir=path.dirname(file);
        for(let i=0;i<8;i++){const p=path.join(dir,'package.json');if(fs.existsSync(p)){const meta=JSON.parse(fs.readFileSync(p));if(meta.name===name&&(meta.types||meta.typings)){const next=path.resolve(dir,meta.types||meta.typings);if(fs.existsSync(next)){file=next;break;}}}dir=path.dirname(dir);}
      }
      return /\.[cm]?tsx?$/.test(file)?{resolvedFileName:file,extension:extFor(file),isExternalLibraryImport:!name.startsWith('.')}:undefined;
    }catch{return undefined;}
  });
  const program=ts.createProgram([...targets.map(t=>path.join(root,t)),require.resolve('@types/multer/index.d.ts')],options,host);
  const diagnostics=[...converted.errors,...ts.getPreEmitDiagnostics(program)];
  if(diagnostics.length)console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>root,getNewLine:()=> '\n'}));
  return {diagnostics:diagnostics.length,emit:false};
};
