const fs=require('fs');
let code=fs.readFileSync('/workspace/scripts/test-lab/landing-page-ui-build.cjs','utf8');
code=code.replace('applyTemplateContent, cloneLandingPageSpecWithNewIds','applyTemplateContent, cloneLandingPageSpecWithNewIds, stampCanonicalTemplateLpRows');
code=code.replace("import { createRoot } from 'react-dom/client';", "import { shouldDisableFixedHeader } from '/workspace/apps/web/src/components/landing-pages/landing-page-fixed-header';\nimport { createRoot } from 'react-dom/client';");
code=code.replace('(window as any).__lpTestClone = cloneLandingPageSpecWithNewIds;',`(window as any).__lpTestClone = cloneLandingPageSpecWithNewIds;
(window as any).__lpRowsHeaderPolicy = (spec:any,canonical:boolean|string) => { let n=canonical?stampCanonicalTemplateLpRows(spec):spec; if(canonical==='custom')n={...n,blocks:n.blocks.map((b:any)=>({...b,style:{...b.style,lpRows:b.style?.lpRows?.map((r:any)=>({...r,nativeFlow:'custom'}))}}))}; return shouldDisableFixedHeader(n.blocks.find((b:any)=>b.type==='Header'),n.blocks); };
let publicRoot: any;
(window as any).__lpRowsPublic = (spec: any, canonical: boolean|string) => {
 let node = document.querySelector('[data-qa-native-public]');
 if (!node) { node = document.createElement('div'); node.setAttribute('data-qa-native-public','1'); node.setAttribute('style','position:fixed;inset:0;overflow:auto;z-index:99999;background:white'); document.body.appendChild(node); publicRoot=createRoot(node); }
 let next = canonical ? stampCanonicalTemplateLpRows(spec) : spec;
 if(canonical==='custom') next={...next,blocks:next.blocks.map((b:any)=>b.sectionPlacement?b:{...b,style:{...b.style,lpRows:b.style?.lpRows?.map((r:any,i:number)=>i===0?{...r,nativeFlow:'custom'}:r)}})};
 publicRoot.render(<QueryClientProvider client={queryClient}><LandingPageRenderer spec={next} viewport="desktop" mode="preview" onLeadSubmit={async(fields,blockId)=>{ (window as any).__lpRowsLeads ||= []; (window as any).__lpRowsLeads.push({fields,blockId}); }} /></QueryClientProvider>);
};`);
fs.writeFileSync('/output/canonical-build.cjs',code);require('/output/canonical-build.cjs');
