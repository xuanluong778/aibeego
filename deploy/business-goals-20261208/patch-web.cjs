const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const root='/app/apps/web/.next',dir='/tmp/business-goals-release';
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const source=JSON.parse(fs.readFileSync(dir+'/source-manifest.json','utf8'));
const changes=[];
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
function once(s,from,to){assert.equal(s.split(from).length-1,1,'Exactly one boundary: '+from);return s.replace(from,()=>to);}
function record(file,before,after){if(file.endsWith('.js'))new vm.Script(after,{filename:file});fs.writeFileSync(file,after);changes.push({file:path.relative(root,file),before:sha(before),after:sha(after)});}
const client=root+'/static/chunks/app/(app)/business-goals/page-e16c309359c64dc2.js',server=root+'/server/app/(app)/business-goals/page.js';
const clientBefore=fs.readFileSync(client,'utf8'),serverBefore=fs.readFileSync(server,'utf8');
assert.equal(sha(clientBefore),source.baseClient);assert.equal(sha(serverBefore),source.baseServer);
const css=fs.readFileSync(dir+'/goals.css','utf8'),cssName='business-goals-'+sha(css).slice(0,16)+'.css';
fs.writeFileSync(root+'/static/css/'+cssName,css);
function inject(text,isClient){
  const req='__BGWebpackRequire';
  const ids=isClient?{react:59193,jsx:25133,nav:414,i18n:90066,api:26235,button:53702,input:43214,label:69460,badge:72919,card:71180,dialog:52658,tabs:26918,states:49840,query:26408,queryClient:28885,mutation:59887}:{react:19307,jsx:61906,nav:68372,i18n:96373,api:90460,button:79468,input:38720,label:20250,badge:49339,card:88866,dialog:53996,tabs:10584,states:15822,query:29520,queryClient:4959,mutation:58969};
  const get=name=>`${req}(${ids[name]})`;
  const imports={
    react:get('react'),'react/jsx-runtime':get('jsx'),'next/navigation':get('nav'),
    '@/i18n/i18n-provider':`({useT:${get('i18n')}.kj})`,
    '@/lib/api-client':`({apiClient:${get('api')}.uE})`,
    '@tanstack/react-query':`({useQuery:${get('query')}.I,useQueryClient:${get('queryClient')}.jE,useMutation:${get('mutation')}.n})`,
    '@/hooks/use-auth':isClient?`({useCurrentUser:${req}(67457).iZ})`:`({useCurrentUser:function(){return ${get('query')}.I({queryKey:['auth','me'],queryFn:function(){return ${get('api')}.uE('/auth/me')},enabled:false,retry:false,staleTime:300000})}})`,
    '@/components/ui/button':`({Button:${get('button')}.$})`,
    '@/components/ui/input':`({Input:${get('input')}.p})`,
    '@/components/ui/label':`({Label:${get('label')}.${isClient?'J':'b'}})`,
    '@/components/ui/badge':`({Badge:${get('badge')}.E})`,
    '@/components/ui/card':`({Card:${get('card')}.Zp,CardHeader:${get('card')}.aR,CardTitle:${get('card')}.ZB,CardContent:${get('card')}.Wu})`,
    '@/components/ui/dialog':`({Dialog:${get('dialog')}.lG,DialogContent:${get('dialog')}.Cf,DialogHeader:${get('dialog')}.c7,DialogTitle:${get('dialog')}.L3,DialogDescription:${get('dialog')}.rr,DialogFooter:${get('dialog')}.Es})`,
    '@/components/ui/tabs':`({Tabs:${get('tabs')}.tU,TabsList:${get('tabs')}.j7,TabsTrigger:${get('tabs')}.Xi,TabsContent:${get('tabs')}.av})`,
    '@/components/shared/page-state':`({LoadingState:${get('states')}.LoadingState,ErrorState:${get('states')}.W,EmptyState:${get('states')}.p})`,
    'release:retained-ad-tabs':'__BGRetainedAds',
  };
  let component=fs.readFileSync(dir+'/page.cjs','utf8');
  component=component.replace(/require\("([^"]+)"\)/g,(_,name)=>{assert.ok(imports[name],'Unknown dependency '+name);return imports[name];});
  assert.ok(!component.includes('require('),'All externals must use existing runtime modules');
  const helper=`var __BGWebpackRequire=${isClient?'t':'c'},__BGRetainedAds={AdPerformancePanel:${isClient?'eb':'av'},AdGoalPanel:${isClient?'ev':'aw'}};var __BGCompiled=(function(){var module={exports:{}},exports=module.exports;${component};return module.exports.default})();function __BusinessGoalsRelease(props){return ${get('jsx')}.jsxs(${get('react')}.Fragment,{children:[${get('jsx')}.jsx('link',{rel:'stylesheet',href:'/_next/static/css/${cssName}',precedence:'business-goals'}),${get('jsx')}.jsx(__BGCompiled,props)]})}`;
  const boundary=isClient?'function ep(){':'function ax(){';
  text=once(text,boundary,helper+boundary);
  const exported=isClient?'t.d(a,{default:()=>ep})':'c.d(b,{default:()=>ax})';
  return once(text,exported,isClient?'t.d(a,{default:()=>__BusinessGoalsRelease})':'c.d(b,{default:()=>__BusinessGoalsRelease})');
}
const after=inject(clientBefore,true),newHash=sha(after).slice(0,16),newClient=client.replace('e16c309359c64dc2',newHash);
record(newClient,clientBefore,after);record(server,serverBefore,inject(serverBefore,false));
function rewrite(from,to,skip=new Set()){
  let count=0;for(const file of files(root)){if(skip.has(file)||!/\.(js|json|html|rsc|txt|meta)$/.test(file))continue;const before=fs.readFileSync(file,'utf8');if(!before.includes(from))continue;record(file,before,before.split(from).join(to));count++;}return count;
}
const runtimes=new Map(files(root+'/static/chunks').filter(p=>/\/webpack-[^/]+\.js$/.test(p)).map(p=>[p,fs.readFileSync(p,'utf8')]));
assert.ok(rewrite('e16c309359c64dc2',newHash,new Set([client,newClient]))>0);
for(const [file,before] of runtimes){const now=fs.readFileSync(file,'utf8');if(now===before)continue;const next=file.replace(/webpack-[^.]+\.js$/,'webpack-'+sha(now).slice(0,16)+'.js');record(next,before,now);fs.writeFileSync(file,before);rewrite(path.basename(file),path.basename(next),new Set([file,next,client]));}
const report={...source,client:path.basename(newClient),css:cssName,changes};
fs.writeFileSync('/app/business-goals-release.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({release:source.release,client:report.client,css:cssName,changes:changes.length}));
