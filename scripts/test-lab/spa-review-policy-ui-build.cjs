const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
fs.writeFileSync('/output/entry.tsx',`
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import FacebookIntegrationPage,{metadata as fiMeta} from '/workspace/apps/web/src/app/facebook-integration/page';
import PrivacyPage,{metadata as privMeta} from '/workspace/apps/web/src/app/privacy/page';
import TermsPage,{metadata as termsMeta} from '/workspace/apps/web/src/app/terms/page';
import FacebookDataDeletionPage,{metadata as delMeta} from '/workspace/apps/web/src/app/facebook/data-deletion/page';
import FacebookDataDeletionStatusPage,{metadata as statusMeta} from '/workspace/apps/web/src/app/facebook/data-deletion/status/[code]/page';
import {usePathname} from '/output/next-nav';

(window as any).__qaPolicyMetadata={
 facebookIntegration:fiMeta,
 privacy:privMeta,
 terms:termsMeta,
 dataDeletion:delMeta,
 dataDeletionStatus:statusMeta
};

function StatusPageRunner({code}:{code:string}){
 const [node,setNode]=useState<React.ReactNode>(null);
 useEffect(()=>{
  let alive=true;
  FacebookDataDeletionStatusPage({params:Promise.resolve({code})}).then(res=>{if(alive)setNode(res);});
  return()=>{alive=false;};
 },[code]);
 return <>{node}</>;
}

function App(){
 const pathname=usePathname();
 if(pathname==='/facebook-integration')return <FacebookIntegrationPage/>;
 if(pathname==='/privacy')return <PrivacyPage/>;
 if(pathname==='/terms')return <TermsPage/>;
 if(pathname==='/facebook/data-deletion')return <FacebookDataDeletionPage/>;
 const m=/^\\/facebook\\/data-deletion\\/status\\/([^/]+)$/.exec(pathname);
 if(m)return <StatusPageRunner code={m[1]}/>;
 return <div data-qa-not-found>Unknown policy route: {pathname}</div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
`);
const nav=`import {useMemo,useSyncExternalStore} from 'react';
const subscribe=(fn:any)=>{window.addEventListener('popstate',fn);window.addEventListener('qa:navigate',fn);return()=>{window.removeEventListener('popstate',fn);window.removeEventListener('qa:navigate',fn)}};
const snapshot=()=>location.href;function href(){return useSyncExternalStore(subscribe,snapshot,snapshot)}
function go(url:string,replace:boolean){if(new URL(url,location.href).href===location.href)return;history[replace?'replaceState':'pushState']({},'',url);dispatchEvent(new Event('qa:navigate'))}
const router={push:(u:string)=>go(u,false),replace:(u:string)=>go(u,true),prefetch:()=>{},back:()=>history.back(),forward:()=>history.forward(),refresh:()=>location.reload()};
export function useRouter(){return router}export function usePathname(){return new URL(href()).pathname}export function useSearchParams(){const h=href();return useMemo(()=>new URL(h).searchParams,[h])}
`;
const injected=`\nfs.writeFileSync('/output/next-nav.ts',${JSON.stringify(nav)});
fs.writeFileSync('/output/next-image.tsx',"import React from 'react';export default function Image({priority,fill,unoptimized,quality,placeholder,blurDataURL,...props}:any){return <img {...props}/>}");
fs.writeFileSync('/output/next-link.tsx',"import React from 'react';import {useRouter} from './next-nav';export default function Link({href,children,prefetch,replace,onClick,...props}:any){const router=useRouter();return <a {...props} href={href} onClick={e=>{onClick?.(e);if(e.defaultPrevented||e.metaKey||e.ctrlKey||props.target==='_blank')return;if(typeof href==='string'&&href.startsWith('/')){e.preventDefault();router[replace?'replace':'push'](href)}}}>{children}</a>}");\n`;
const file='/workspace/scripts/test-lab/landing-page-ui-build.cjs',all=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),start=all.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',"),end=all.indexOf('  await esbuild.build({',start);assert(start>0&&end>start);
let tail=all.slice(end).replace("alias: {","alias: {\n      'next/image':'/output/next-image.tsx',");
tail=tail.replace("'process.env.NEXT_PUBLIC_API_URL': '\"\"'","'process.env.NEXT_PUBLIC_API_URL': 'location.origin'");
tail=tail.replace("'/workspace/apps/web/src/components/landing-pages/*.tsx',","'/workspace/apps/web/src/**/*.tsx',\n    '/workspace/apps/web/src/app/**/*.tsx',");
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths('/workspace/scripts/test-lab');m._compile(all.slice(0,start)+injected+tail,file);
