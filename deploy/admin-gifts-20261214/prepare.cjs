const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),vm=require('vm'),{createRequire}=require('module');
const ts=require('/app/node_modules/typescript'),deps=createRequire('/app/packages/database/package.json'),esbuild=createRequire(deps.resolve('tsx'))('esbuild');
const root='/workspace',out='/release',state=root+'/tmp/admin-gifts/runtime',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const write=(file,data)=>{fs.mkdirSync(path.dirname(out+'/'+file),{recursive:true});fs.writeFileSync(out+'/'+file,data)};
const sources={};function track(file){sources[file]=sha(fs.readFileSync(root+'/'+file))}
function compile(file){track(file);return ts.transpileModule(fs.readFileSync(root+'/'+file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,experimentalDecorators:true,emitDecoratorMetadata:true,esModuleInterop:true}}).outputText}
function nodes(code,test){const sf=ts.createSourceFile('runtime.js',code,99,true,ts.ScriptKind.JS),found=[];function walk(n){if(test(n))found.push({start:n.getStart(sf),end:n.end,text:n.getText(sf),node:n}) ;ts.forEachChild(n,walk)}walk(sf);return found}
function one(code,test){const found=nodes(code,test);assert.equal(found.length,1,'Unique runtime boundary');return found[0]}
function mergeMethods(before,after,className,names){for(const name of names){const find=n=>(name==='constructor'?ts.isConstructorDeclaration(n):ts.isMethodDeclaration(n)&&n.name?.getText()===name);const sourceClass=one(after,n=>ts.isClassDeclaration(n)&&n.name?.getText()===className),targetClass=one(before,n=>ts.isClassDeclaration(n)&&n.name?.getText()===className);const source=nodes(after,find).filter(n=>n.start>sourceClass.start&&n.end<sourceClass.end),old=nodes(before,find).filter(n=>n.start>targetClass.start&&n.end<targetClass.end);assert.equal(source.length,1);if(old.length){assert.equal(old.length,1);before=before.slice(0,old[0].start)+source[0].text+before.slice(old[0].end)}else{before=before.slice(0,targetClass.end-1)+source[0].text+'\n'+before.slice(targetClass.end-1)}}new vm.Script(before);return before}
function mergeFunction(before,after,name){const f=n=>ts.isFunctionDeclaration(n)&&n.name?.getText()===name,source=one(after,f),old=nodes(before,f);if(old.length){assert.equal(old.length,1);return before.slice(0,old[0].start)+source.text+before.slice(old[0].end)}return before+'\n'+source.text+'\nexports.'+name+'='+name+';\n'}
const exportExtra=(name)=>`\n{const extra=require("./${name}");for(const key of Object.keys(extra))if(key!=="default"&&!Object.prototype.hasOwnProperty.call(exports,key))Object.defineProperty(exports,key,{enumerable:true,get:()=>extra[key]});}\n`;
(async()=>{
 for(const runtime of ['api','worker']){
  const inventory=JSON.parse(fs.readFileSync(state+'/'+runtime+'.json'));
  const baseline=(kind,file)=>fs.readFileSync(state+'/'+runtime+'/'+kind+'/'+file,'utf8');
  write(runtime+'/shared/admin-gifts.js',compile('packages/shared/src/admin-gifts.ts'));
  write(runtime+'/shared/index.js',baseline('shared','index.js')+exportExtra('admin-gifts'));
  for(const file of ['gift-entitlements','gift-credit'])write(runtime+'/database/'+file+'.js',compile('packages/database/src/'+file+'.ts'));
  let policy=baseline('database','plan-policy.js'),compiled=compile('packages/database/src/plan-policy.ts');
  policy='const gift_entitlements_1=require("./gift-entitlements");\n'+policy;
  for(const name of ['organizationPlan','assertPlanResource','assertGiftProductFeature'])policy=mergeFunction(policy,compiled,name);
  policy=mergeMethods(policy,compiled,'PlanPolicy',['constructor','usage','assertFeature','resource','consume','release']);write(runtime+'/database/plan-policy.js',policy);
  let ledger=baseline('database','credit-ledger.js');ledger='const gift_credit_1=require("./gift-credit");\n'+ledger;
  ledger=mergeMethods(ledger,compile('packages/database/src/credit-ledger.ts'),'CreditLedger',['reserve','commit','release','creditIn','debitOut','lockWallet','snapshot','runPaidFeature']);write(runtime+'/database/credit-ledger.js',ledger);
  const work=mergeFunction(baseline('database','work-member-policy.js'),compile('packages/database/src/work-member-policy.ts'),'workMemberUsage');write(runtime+'/database/work-member-policy.js',work);
  write(runtime+'/database/index.js',baseline('database','index.js')+exportExtra('gift-entitlements'));
  if(runtime==='api'){
   for(const file of ['admin-gifts.controller','admin-gifts.service'])write('api/api/platform-admin/'+file+'.js',compile('apps/api/src/platform-admin/'+file+'.ts'));
   let module=baseline('api','platform-admin/platform-admin.module.js');
   for(const [prop,extra]of [['controllers','adminGiftController.AdminGiftsController'],['providers','adminGiftService.AdminGiftsService']]){const b=one(module,n=>ts.isPropertyAssignment(n)&&n.name.getText()===prop&&ts.isArrayLiteralExpression(n.initializer));const t=b.text.replace(/\]\s*$/,','+extra+']');module=module.slice(0,b.start)+t+module.slice(b.end)}
   module='const adminGiftController=require("./admin-gifts.controller"),adminGiftService=require("./admin-gifts.service");\n'+module;write('api/api/platform-admin/platform-admin.module.js',module);
   const billing=baseline('api','billing/billing.service.js')+'\n'+fs.readFileSync(root+'/deploy/admin-gifts-20261214/billing-wrapper.cjs','utf8');write('api/api/billing/billing.service.js',billing);
   write('api/api/seo-settings/seo-article-quota.js',compile('apps/api/src/seo-settings/seo-article-quota.ts'));
   const chatbot=baseline('api','chatbot-cskh/chatbot-cskh.service.js')+'\n'+fs.readFileSync(root+'/deploy/admin-gifts-20261214/chatbot-wrapper.cjs','utf8');write('api/api/chatbot-cskh/chatbot-cskh.service.js',chatbot);
   let studio=baseline('api','content-marketing/content-ads-studio/studio.module.js');const call=one(studio,n=>ts.isCallExpression(n)&&n.expression.getText().endsWith('.runPaidFeature')&&n.getText().includes('content-ads-audio:'));const arg=call.node.arguments[0],old=arg.getText();assert.ok(ts.isObjectLiteralExpression(arg));studio=studio.replace(old,()=>old.replace('{','{ entitlementFeature:"content_ads_check",'));write('api/api/content-marketing/content-ads-studio/studio.module.js',studio);
  }else{
   let code=baseline('api','processors/auto-post.js');const stmt=one(code,n=>ts.isVariableStatement(n)&&n.getText().includes('.autoPostFacebookPage.findFirst('));code=code.slice(0,stmt.start)+'await require("@marketingspa/database").assertGiftProductFeature(require("@marketingspa/database").prisma,organizationId,"content_auto_post");\n'+code.slice(stmt.start);write('worker/api/processors/auto-post.js',code);
  }
  for(const file of walk(out+'/'+runtime).filter(f=>f.endsWith('.js')))new vm.Script(fs.readFileSync(file,'utf8'));
  write(runtime+'/inventory.json',JSON.stringify(inventory,null,2));
 }
 // Bundle only the new dialog. Reuse the application's React, query cache and API client.
 for(const f of ['apps/web/src/components/admin/admin-gifts-dialog.tsx','apps/web/src/hooks/use-admin-gifts.ts','apps/web/src/types/admin-gifts.ts'])track(f);
 write('shared.ts',`export * from '${root}/packages/shared/src/admin-gifts';export * from '${root}/packages/shared/src/subscription-catalog';export * from '${root}/packages/shared/src/work-collaboration-policy';`);
 write('ui-entry.tsx',`import{AdminGiftsDialog}from'${root}/apps/web/src/components/admin/admin-gifts-dialog';export function RuntimeGiftDialog(props){return <AdminGiftsDialog open={props.open} onOpenChange={props.onOpenChange} subscription={props.subscription} onComplete={()=>{}}/>}`);
 await esbuild.build({entryPoints:[out+'/ui-entry.tsx'],outfile:out+'/dialog.cjs',bundle:true,platform:'browser',format:'cjs',define:{'process.env.NODE_ENV':'"production"'},jsx:'automatic',target:'es2020',minify:true,charset:'utf8',alias:{'@':root+'/apps/web/src','@marketingspa/shared':out+'/shared.ts'},nodePaths:['/app/apps/web/node_modules'],external:['react','react/jsx-runtime','react-dom','@tanstack/react-query'],plugins:[{name:'reuse-api-client',setup(b){b.onResolve({filter:/api-client$/},()=>({path:'@/lib/api-client',external:true}))}}]});
 const webDeps=createRequire('/app/apps/web/package.json'),postcss=webDeps('postcss'),tailwind=webDeps('tailwindcss'),twReq=createRequire(webDeps.resolve('tailwindcss'));
 const cm={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(root+'/apps/web/tailwind.config.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText)(webDeps,cm,cm.exports);
 const config=cm.exports.default;config.content=[root+'/apps/web/src/components/admin/admin-gifts-dialog.tsx',out+'/ui-entry.tsx'];config.corePlugins={preflight:false};config.important=true;
 const css=await postcss([tailwind(config)]).process('@tailwind utilities;',{from:undefined});const parser=twReq('postcss-selector-parser');
 css.root.walkRules(rule=>{if(rule.parent.type==='atrule'&&rule.parent.name.includes('keyframes'))return;rule.selector=parser(selectors=>{const original=[...selectors.nodes];for(const sel of original){const descendant=sel.clone();sel.prepend(parser.attribute({attribute:'data-admin-gifts'}));descendant.prepend(parser.combinator({value:' '}));descendant.prepend(parser.attribute({attribute:'data-admin-gifts'}));selectors.append(descendant)}}).processSync(rule.selector)});write('dialog.css',css.css);
 const web=JSON.parse(fs.readFileSync(state+'/web.json')),id='41013',code=web.modules[id],active=web.manifest.pages['/(app)/admin/subscriptions/page'],owners=web.owners[id].filter(f=>active.includes(f));assert.equal(owners.length,1);
 const boundary=one(code,n=>ts.isFunctionDeclaration(n)&&n.name?.getText()==='v');assert.ok(boundary.text.includes('subscription:'));
 const imports={react:{id:94993},'react/jsx-runtime':{id:76853},'react-dom':{id:85152},'@/lib/api-client':{apiClient:{id:28460,key:'uE'}},'@tanstack/react-query':{useQuery:{id:93976,key:'I'},useMutation:{id:13767,key:'n'},useQueryClient:{id:47557,key:'jE'}}};
 for(const[id,fragment]of [[47557,'No QueryClient set'],[93976,'I:()=>'],[13767,'mutation'],[28460,'getApiBaseUrl'],[85152,'createPortal']])assert.ok(web.modules[id].toLowerCase().includes(fragment.toLowerCase()),id+":"+fragment);
 track('packages/database/prisma/migrations/20261213120000_admin_gifts/migration.sql');
 const manifest={release:'admin-gifts-20261214',sources,webFile:owners[0],webModule:id,before:boundary.text,functionName:'v',loader:'n',jsx:'a',imports,webStatic:web.static,webManifest:web.manifest};
 for(const runtime of ['api','worker'])manifest[runtime+'Inventory']=JSON.parse(fs.readFileSync(state+'/'+runtime+'.json'));
 for(const f of ['prepare.cjs','patch.cjs','billing-wrapper.cjs','chatbot-wrapper.cjs'])track('deploy/admin-gifts-20261214/'+f);manifest.artifacts=Object.fromEntries([...walk(out+'/api'),...walk(out+'/worker'),out+'/dialog.cjs',out+'/dialog.css'].map(f=>[path.relative(out,f),sha(fs.readFileSync(f))]));write('release-manifest.json',JSON.stringify(manifest,null,2));
 console.log(JSON.stringify({prepared:true,apiFiles:walk(out+'/api').length,workerFiles:walk(out+'/worker').length,dialogBytes:fs.statSync(out+'/dialog.cjs').size,webFile:owners[0]}));
})().catch(e=>{console.error(e);process.exitCode=1});
function walk(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(path.join(p,d.name)):[path.join(p,d.name)])}
