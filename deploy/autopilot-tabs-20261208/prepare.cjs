// Apply only the reviewed presentation edits to the current compiled page.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),vm=require('node:vm');
const ts=require('/app/node_modules/typescript');
const root='/workspace',out='/release';
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const frame='autopilot-workspace mx-auto max-w-7xl flex min-h-0 flex-col gap-1.5 lg:h-[calc(100dvh-6.5rem)] lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-hidden';
const panel='mt-0 min-h-0 flex-1 overflow-y-auto focus-visible:outline-none';
const reports={};
for(const kind of ['client','server']){
 const before=fs.readFileSync(path.join(root,'tmp/autopilot-tabs-20261208/base',kind+'.js'),'utf8');
 const tree=ts.createSourceFile(kind+'.js',before,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const edits=[],counts={header:0,frame:0,oldFrame:0,tabs:0,nav:0,panels:0};
 const add=(node,text,key)=>{edits.push({start:node.getStart(tree),end:node.end,text});counts[key]++;};
 const literal=node=>ts.isStringLiteral(node)?node.text:null;
 function walk(node){
  if(ts.isConditionalExpression(node)){
   const yes=node.whenTrue.getText(tree),no=node.whenFalse.getText(tree);
   if(yes.includes('autopilot.extendedDescription')&&no.includes('text-lg font-semibold tracking-tight sm:text-xl')){add(node,no,'header');return;}
   if(no.includes('autopilot.extendedDescription')&&yes.includes('text-lg font-semibold tracking-tight sm:text-xl')){add(node,yes,'header');return;}
   if(literal(node.whenTrue)==='flex min-h-0 flex-col gap-1.5 lg:h-[calc(100dvh-6.5rem)] lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-hidden'&&literal(node.whenFalse)==='space-y-6'){add(node,'""','oldFrame');return;}
   if(literal(node.whenTrue)==='flex min-h-0 flex-1 flex-col gap-1.5'&&literal(node.whenFalse)==='space-y-4'){add(node,JSON.stringify(literal(node.whenTrue)),'tabs');return;}
  }
  if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken&&literal(node.right)==='h-9 shrink-0 sm:grid-cols-3'){add(node,'"shrink-0"','nav');return;}
  if(literal(node)==='mx-auto max-w-7xl'){add(node,JSON.stringify(frame),'frame');return;}
  if(literal(node)==='mt-4 focus-visible:outline-none'){add(node,JSON.stringify(panel),'panels');return;}
  ts.forEachChild(node,walk);
 }
 walk(tree);
 assert.deepEqual(counts,{header:1,frame:1,oldFrame:1,tabs:1,nav:1,panels:2},kind+' matches reviewed layout boundaries');
 let after=before;for(const edit of edits.sort((a,b)=>b.start-a.start))after=after.slice(0,edit.start)+edit.text+after.slice(edit.end);
 new vm.Script(after);fs.writeFileSync(path.join(out,kind+'.js'),after);
 reports[kind]={beforeHash:sha(before),afterHash:sha(after),edits:counts};
}
const page=path.join(root,'apps/web/src/app/(app)/marketing-autopilot/page.tsx');
fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify({release:'autopilot-tab-layout-20261208',baseImage:'aibeego-web:local-unified-dark-20261208',sourceHash:sha(fs.readFileSync(page)),...reports},null,2));
console.log(JSON.stringify(reports));
