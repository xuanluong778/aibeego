// Renderer-only entry, reusing the established test bundler/stubs/CSS toolchain.
const fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
fs.writeFileSync('/output/entry.tsx',`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {LandingPageRenderer} from '/workspace/apps/web/src/components/landing-pages/landing-page-renderer';
function App(){
 const [spec,setSpec]=useState<any>(null);
 (window as any).__setSpec=(s:any)=>setSpec(s);
 (window as any).__submissions=(window as any).__submissions||[];
 return spec?<LandingPageRenderer spec={spec} mode="public" viewport={window.innerWidth<600?'mobile':'desktop'} onLeadSubmit={(fields,blockId)=>{(window as any).__submissions.push({fields,blockId});}}/>:<div>Loading fixture</div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
`);
const file='/workspace/scripts/test-lab/landing-page-ui-build.cjs',all=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const start=all.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',"),end=all.indexOf('  await esbuild.build({',start);
assert(start>0&&end>start,'Established bundler marker changed');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths('/workspace/scripts/test-lab');m._compile(all.slice(0,start)+all.slice(end),file);
