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
  const shared=shim('shared',['subscription-catalog','work-collaboration-policy','admin-gifts']);
  const database=shim('database',['plan-policy','work-member-policy','credit-ledger','gift-entitlements','gift-credit']);
  const targets=['apps/api/src/chatbot-cskh/chatbot-cskh.service.ts','apps/worker/src/lib/messaging-campaign-helpers.ts','apps/worker/src/processors/messaging-campaign-dispatch.ts',...(web?['apps/web/src/providers/realtime-provider.tsx','apps/web/src/lib/realtime-query-invalidator.ts']:[])];
  const base=JSON.parse(fs.readFileSync(path.join(root,'packages/config/tsconfig.base.json'))).compilerOptions;
  const converted=ts.convertCompilerOptionsFromJson({...base,module:'CommonJS',moduleResolution:'Node',experimentalDecorators:true,emitDecoratorMetadata:true,jsx:'react-jsx',lib:['ES2022','DOM'],declaration:false,declarationMap:false,noEmit:true,incremental:false,baseUrl:root,paths:{'@/*':['apps/web/src/*'],'@marketingspa/shared':[shared],'@marketingspa/shared/dist/*':['packages/shared/src/*'],'@marketingspa/database':[database]}},root);
  const options=converted.options;
  for(const entry of fs.readdirSync(path.join(root,'node_modules/.pnpm'))) {
    const match=/^@types\+([^@]+)@/.exec(entry);if(!match)continue;
    try{const dir=path.dirname(require.resolve('@types/'+match[1]+'/package.json')),meta=JSON.parse(fs.readFileSync(path.join(dir,'package.json'))),file=path.join(dir,meta.types||meta.typings||'index.d.ts');if(fs.existsSync(file))options.paths[match[1].replace('__','/')]=[file];}catch{}
  }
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
        try {
          const packageFile=require.resolve(packageName+'/package.json'),meta=JSON.parse(fs.readFileSync(packageFile));
          const entry=meta.exports?.[subpath?'./'+subpath:'.'];
          const target=typeof entry?.types==='string'?entry.types:undefined;
          if(target){const file=path.resolve(path.dirname(packageFile),target);if(fs.existsSync(file))return {resolvedFileName:file,extension:ts.Extension.Dts,isExternalLibraryImport:true};}
        }catch{}
      }
      let file;try{file=require.resolve(name,{paths:[path.dirname(containing)]});}catch{file=require.resolve(name);}
      if(file.endsWith('.js')&&fs.existsSync(file.replace(/\.js$/,'.d.ts')))file=file.replace(/\.js$/,'.d.ts');
      if(!/\.[cm]?tsx?$/.test(file)) {
        let dir=path.dirname(file);
        for(let i=0;i<8;i++){const p=path.join(dir,'package.json');if(fs.existsSync(p)){const meta=JSON.parse(fs.readFileSync(p));if(meta.name===name&&(meta.types||meta.typings)){const next=path.resolve(dir,meta.types||meta.typings);if(fs.existsSync(next)){file=next;break;}}}dir=path.dirname(dir);}
      }
      return /\.[cm]?tsx?$/.test(file)?{resolvedFileName:file,extension:file.endsWith('.d.ts')?ts.Extension.Dts:ts.Extension.Ts,isExternalLibraryImport:!name.startsWith('.')}:undefined;
    }catch{return undefined;}
  });
  const program=ts.createProgram(targets.map(t=>path.join(root,t)),options,host);
  const diagnostics=[...converted.errors,...ts.getPreEmitDiagnostics(program)];
  if(diagnostics.length)console.log(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>root,getNewLine:()=> '\n'}));
  return {diagnostics:diagnostics.length,emit:false};
};
