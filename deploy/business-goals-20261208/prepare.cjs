// Compile this feature from reviewed source, retaining the running app's routing/providers/UI tabs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const createRequire=require('node:module').createRequire;
const databaseRequire=createRequire('/app/packages/database/package.json');
const esbuild=createRequire(databaseRequire.resolve('tsx'))('esbuild');
const ts=require('/app/node_modules/typescript');
const root='/workspace',out='/release';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const external=[
  'react','react/jsx-runtime','next/navigation','@tanstack/react-query',
  '@/hooks/use-auth','@/lib/api-client','@/i18n/i18n-provider',
  '@/components/ui/button','@/components/ui/input','@/components/ui/label','@/components/ui/badge',
  '@/components/ui/card','@/components/ui/dialog','@/components/ui/tabs','@/components/shared/page-state',
  'release:retained-ad-tabs',
];
async function main(){
  const entry=path.join(root,'apps/web/src/app/(app)/business-goals/page.tsx');
  const sources=new Set();
  await esbuild.build({entryPoints:[entry],outfile:path.join(out,'page.cjs'),bundle:true,minify:true,format:'cjs',platform:'browser',jsx:'automatic',target:'es2020',tsconfigRaw:{},nodePaths:['/app/node_modules','/app/apps/web/node_modules'],external,
    plugins:[{name:'feature-source',setup(build){
      build.onResolve({filter:/^@marketingspa\/shared\/dist\/business-goal-planner$/},()=>({path:path.join(root,'packages/shared/src/business-goal-planner.ts')}));
      build.onResolve({filter:/^@\//},args=>{
        if(external.includes(args.path))return {path:args.path,external:true};
        const base=path.join(root,'apps/web/src',args.path.slice(2));
        const found=['','.tsx','.ts','.js','/index.tsx','/index.ts'].map(s=>base+s).find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());
        assert.ok(found,'Local module '+args.path);return {path:found};
      });
      build.onLoad({filter:/\.(ts|tsx)$/},args=>{
        if(!args.path.startsWith(root+'/apps/web/src/')&&!args.path.startsWith(root+'/packages/shared/src/'))return;
        sources.add(args.path);let contents=fs.readFileSync(args.path,'utf8');
        if(args.path===entry){
          const start=contents.indexOf('const AdPerformancePanel = dynamic('),end=contents.indexOf('import type { BusinessGoalScenario',start);
          assert.ok(start>0&&end>start,'Retained ad-tab boundary');
          contents=contents.slice(0,start)+'const { AdPerformancePanel, AdGoalPanel } = require("release:retained-ad-tabs");\n\n'+contents.slice(end);
        }
        return {contents,loader:args.path.endsWith('.tsx')?'tsx':'ts'};
      });
    }}]});
  const productConfig=path.join(root,'apps/web/tailwind.config.ts');
  await esbuild.build({entryPoints:[productConfig],outfile:path.join(out,'product-tailwind.cjs'),bundle:true,format:'cjs',platform:'node',nodePaths:['/app/node_modules','/app/apps/web/node_modules']});
  const config=require(path.join(out,'product-tailwind.cjs')).default;
  config.important='#business-goal-service-content';config.content=[entry,path.join(root,'apps/web/src/components/business-goals/business-goal-planner.tsx'),path.join(root,'apps/web/src/components/business-goals/business-goal-planner-layout.tsx')];config.corePlugins={preflight:false};
  fs.writeFileSync(path.join(out,'tailwind.cjs'),'module.exports='+require('node:util').inspect({...config,plugins:[]},{depth:null}));
  // Use the compiled product configuration as an object; preserve theme variables and no preflight.
  fs.writeFileSync(path.join(out,'tailwind.cjs'),`const c=require('./product-tailwind.cjs').default;c.important='#business-goal-service-content';c.content=${JSON.stringify(config.content)};c.corePlugins={preflight:false};module.exports=c;`);
  fs.writeFileSync(path.join(out,'input.css'),'@tailwind utilities;');
  const tailwind=createRequire('/app/apps/web/package.json').resolve('tailwindcss/lib/cli.js');
  execFileSync(process.execPath,[tailwind,'-c',path.join(out,'tailwind.cjs'),'-i',path.join(out,'input.css'),'-o',path.join(out,'goals.css'),'--minify'],{stdio:'pipe'});
  const readableCss=path.join(root,'apps/web/src/components/business-goals/business-goals-readable.css');
  fs.appendFileSync(path.join(out,'goals.css'),'\n'+fs.readFileSync(readableCss,'utf8'));
  sources.add(readableCss);
  const apiFiles=['business-goals.service.ts','dto/business-goal.dto.ts','utils/calculate.util.ts','utils/resolve-plan.util.ts'];
  for(const file of apiFiles){
    const source=path.join(root,'apps/api/src/business-goals',file),target=path.join(out,'api-business-goals',file.replace(/\.ts$/,'.js'));
    const compiled=ts.transpileModule(fs.readFileSync(source,'utf8'),{fileName:source,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,experimentalDecorators:true,emitDecoratorMetadata:true,esModuleInterop:true}});
    fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,compiled.outputText);sources.add(source);
  }
  const planner=path.join(root,'packages/shared/src/business-goal-planner.ts');
  fs.writeFileSync(path.join(out,'business-goal-planner.js'),ts.transpileModule(fs.readFileSync(planner,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText);
  sources.add(planner);
  const baseClient=fs.readFileSync(path.join(root,'tmp/business-goals-release-20261208/base/client.js'));
  const baseServer=fs.readFileSync(path.join(root,'tmp/business-goals-release-20261208/base/server.js'));
  const manifest={release:'business-goals-20261208',baseWebImage:'aibeego-web:local-pricing-redesign-20261201',baseApiImage:'aibeego-api:local-checklist-item-assign-20261127',baseClient:hash(baseClient),baseServer:hash(baseServer),sources:Object.fromEntries([...sources].map(p=>[path.relative(root,p),hash(fs.readFileSync(p))]))};
  fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify(manifest,null,2));
  console.log(JSON.stringify({compiled:'business goals web and API',sources:sources.size,clientBytes:fs.statSync(path.join(out,'page.cjs')).size}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
