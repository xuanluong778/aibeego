const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
fs.writeFileSync('/output/entry.tsx',`
import React from 'react';import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {I18nProvider} from '/workspace/apps/web/src/i18n/i18n-provider';
import LoginPage from '/workspace/apps/web/src/app/(auth)/login/page';
import AppLayout from '/workspace/apps/web/src/app/(app)/layout';
import ContentPage from '/workspace/apps/web/src/app/(app)/content/page';
import {usePathname} from '/output/next-nav';
const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});
function App(){const pathname=usePathname();return <QueryClientProvider client={client}><I18nProvider>{pathname==='/login'?<LoginPage/>:<AppLayout>{pathname==='/content'?<ContentPage/>:<div data-qa-overview>QA overview placeholder; navigate using actual App sidebar</div>}</AppLayout>}</I18nProvider></QueryClientProvider>}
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
tail=tail.replace("'/workspace/apps/web/src/components/landing-pages/*.tsx',","'/workspace/apps/web/src/**/*.tsx',");
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths('/workspace/scripts/test-lab');m._compile(all.slice(0,start)+injected+tail,file);
