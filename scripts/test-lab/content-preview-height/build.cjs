const fs = require('fs');
fs.copyFileSync(
  '/workspace/scripts/test-lab/content-preview-height/harness.tsx',
  '/output/entry.tsx',
);
let original = fs
  .readFileSync('/workspace/scripts/test-lab/landing-page-ui-build.cjs', 'utf8')
  .replace(/\r\n/g, '\n');
const start = original.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',"),
  end = original.indexOf('  await esbuild.build({', start);
if (start < 0 || end < start) throw Error('Unknown UI builder scaffold');
original = original.slice(0, start) + original.slice(end);
original = original.replace(
  'push() {}, replace() {}',
  'push(href: string) { (window as any).__toolbarNav = href; }, replace(href: string) { (window as any).__toolbarNav = href; }',
);
original = original.replace(
  "'/workspace/apps/web/src/components/landing-pages/*.tsx'",
  "'/workspace/apps/web/src/components/content-marketing/**/*.tsx', '/workspace/apps/web/src/components/content-auto-post/*.tsx', '/workspace/apps/web/src/components/auto-post/*.tsx', '/workspace/apps/web/src/components/shared/*.tsx'",
);
fs.writeFileSync('/output/build-runner.cjs', original);
require('/output/build-runner.cjs');
