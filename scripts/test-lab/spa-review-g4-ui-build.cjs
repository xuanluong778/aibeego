const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
fs.writeFileSync('/output/entry.tsx',`
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {I18nProvider} from '/workspace/apps/web/src/i18n/i18n-provider';
import {SpaHome} from '/workspace/apps/web/src/components/home/spa-home';
import LoginPage from '/workspace/apps/web/src/app/(auth)/login/page';
import RegisterPage from '/workspace/apps/web/src/app/(auth)/register/page';
import FacebookIntegrationPage from '/workspace/apps/web/src/app/facebook-integration/page';
import PrivacyPage from '/workspace/apps/web/src/app/privacy/page';
import TermsPage from '/workspace/apps/web/src/app/terms/page';
import FacebookDataDeletionPage from '/workspace/apps/web/src/app/facebook/data-deletion/page';
import AppLayout from '/workspace/apps/web/src/app/(app)/layout';
import LandingPagesOverviewPage from '/workspace/apps/web/src/app/(app)/landing-pages/page';
import LandingPagesCreatePage from '/workspace/apps/web/src/app/(app)/landing-pages/create/page';
import LandingPagesTemplatesPage from '/workspace/apps/web/src/app/(app)/landing-pages/templates/page';
import {LandingPageBuilder} from '/workspace/apps/web/src/components/landing-pages/landing-page-builder';
import {PublicLandingPageClient,type PublicLandingPayload} from '/workspace/apps/web/src/components/landing-pages/public-landing-page-client';
import {usePathname,useSearchParams} from '/output/next-nav';

const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});

function PublicSlugRoute({slug,isPreview}:{slug:string;isPreview:boolean}){
 const search=useSearchParams();
 const [payload,setPayload]=useState<PublicLandingPayload|null>(null);
 const [err,setErr]=useState<string|null>(null);
 useEffect(()=>{
  let alive=true;
  const org=search.get('organizationId');
  const q=org?'?organizationId='+encodeURIComponent(org):'';
  const url=isPreview?'/api/v1/landing-pages/preview-fixture/'+encodeURIComponent(slug):'/api/v1/landing-pages/public/'+encodeURIComponent(slug)+q;
  fetch(url).then(async r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(d=>{if(alive)setPayload({...d,isPreview});}).catch(e=>{if(alive)setErr(String(e));});
  return()=>{alive=false;};
 },[slug,isPreview,search]);
 if(err)return <div data-qa-public-error>{err}</div>;
 if(!payload)return <div data-qa-public-loading>Loading...</div>;
 return <PublicLandingPageClient initial={payload} previewToken={isPreview?'qa-preview-token':undefined}/>;
}

function App(){
 const pathname=usePathname();
 if(pathname==='/')return <SpaHome/>;
 if(pathname==='/facebook-integration')return <FacebookIntegrationPage/>;
 if(pathname==='/privacy')return <PrivacyPage/>;
 if(pathname==='/terms')return <TermsPage/>;
 if(pathname==='/facebook/data-deletion')return <FacebookDataDeletionPage/>;
 if(pathname==='/login'||pathname==='/register'){
  return <QueryClientProvider client={client}><I18nProvider>{pathname==='/login'?<LoginPage/>:<RegisterPage/>}</I18nProvider></QueryClientProvider>;
 }
 if(pathname.startsWith('/p/')){
  return <PublicSlugRoute slug={decodeURIComponent(pathname.slice(3))} isPreview={false}/>;
 }
 if(pathname.startsWith('/preview/')){
  return <PublicSlugRoute slug={decodeURIComponent(pathname.slice(9))} isPreview={true}/>;
 }
 let view:React.ReactNode=<div data-qa-overview>QA overview</div>;
 if(pathname==='/landing-pages')view=<LandingPagesOverviewPage/>;
 else if(pathname==='/landing-pages/create')view=<LandingPagesCreatePage/>;
 else if(pathname==='/landing-pages/templates')view=<LandingPagesTemplatesPage/>;
 else if(pathname.startsWith('/landing-pages/builder/')){
  const id=decodeURIComponent(pathname.slice('/landing-pages/builder/'.length).split('/')[0]||'');
  view=<div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden" data-lp-builder-page="1"><LandingPageBuilder key={id} pageId={id}/></div>;
 }
 return <QueryClientProvider client={client}><I18nProvider><AppLayout>{view}</AppLayout></I18nProvider></QueryClientProvider>;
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
