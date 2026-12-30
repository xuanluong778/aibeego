const fs = require('node:fs');

fs.copyFileSync(
  '/workspace/scripts/test-lab/header-dropdown-zindex/harness.tsx',
  '/output/entry.tsx',
);

let original = fs
  .readFileSync('/workspace/scripts/test-lab/landing-page-ui-build.cjs', 'utf8')
  .replace(/\r\n/g, '\n');

const start = original.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',");
const end = original.indexOf('  await esbuild.build({', start);
if (start < 0 || end < start) throw new Error('Unknown UI builder scaffold');
original = original.slice(0, start) + original.slice(end);

original = original.replace(
  'export function useRouter() { return { push() {}, replace() {}, prefetch() {}, back() {} }; }',
  'export function useRouter() { return { push(href: string) { (window as any).__headerNavHref = href; try { history.pushState({}, "", href); } catch {} }, replace(href: string) { (window as any).__headerNavHref = href; try { history.replaceState({}, "", href); } catch {} }, prefetch() {}, back() {} }; }',
);
original = original.replace(
  'export function usePathname() { return "/p/qa-landing-page"; }',
  'export function usePathname() { return (typeof window !== "undefined" && (window as any).__qaPathname) || "/landing-pages/builder/qa-hdr-zindex"; }',
);
original = original.replace(
  "'/workspace/apps/web/src/components/landing-pages/*.tsx'",
  "'/workspace/apps/web/src/components/landing-pages/*.tsx', '/workspace/apps/web/src/components/layout/*.tsx', '/workspace/apps/web/src/components/ui/*.tsx', '/workspace/apps/web/src/components/assistant/*.tsx', '/workspace/apps/web/src/components/chatbot-cskh/*.tsx'",
);

fs.writeFileSync('/output/build-runner.cjs', original);
require('/output/build-runner.cjs');
