const fs = require('fs'),
  { createRequire } = require('module');
const web = createRequire('/app/apps/web/package.json'),
  deps = createRequire('/app/packages/database/package.json'),
  esbuild = createRequire(deps.resolve('tsx'))('esbuild');
fs.writeFileSync(
  '/output/entry.tsx',
  `import React from 'react';import {createRoot} from 'react-dom/client';import {ContentAdsStudio} from '/workspace/apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio';const app=createRoot(document.getElementById('root')!);(window as any).__unmountStudio=()=>app.unmount();app.render(<main style={{padding:20}}><ContentAdsStudio/></main>);`,
);
fs.writeFileSync(
  '/output/nav.ts',
  `export const useRouter=()=>({push:(href:string)=>(window as any).__nav=href});`,
);
fs.writeFileSync(
  '/output/api.ts',
  `export class ApiError extends Error {} export async function apiClient<T>(path:string,options:any={}){const r=await fetch('/api/v1'+path,options);const b=await r.json();if(!r.ok)throw Error(b.message||'Request failed');return b as T;}export const apiUpload=async<T>(path:string,body:FormData)=>apiClient<T>(path,{method:'POST',body});`,
);
fs.writeFileSync(
  '/output/bridge.ts',
  `export const buildLiveAiPayload=(...x:any[])=>x;export const sendToAutoPost=(router:any,p:any)=>router.push('/auto-post');`,
);
esbuild
  .build({
    entryPoints: ['/output/entry.tsx'],
    outfile: '/output/ui.js',
    bundle: true,
    platform: 'browser',
    jsx: 'automatic',
    nodePaths: ['/app/apps/web/node_modules', '/app/node_modules'],
    alias: {
      '@': '/workspace/apps/web/src',
      'next/navigation': '/output/nav.ts',
      '@/lib/api-client': '/output/api.ts',
      '@/lib/auto-post-ai-marketing-bridge': '/output/bridge.ts',
    },
    plugins: [
      {
        name: 'one-react',
        setup(b) {
          b.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (a) => ({
            path: web.resolve(a.path),
          }));
        },
      },
    ],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
