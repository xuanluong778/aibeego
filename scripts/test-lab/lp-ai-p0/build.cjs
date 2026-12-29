const fs = require('node:fs');
const { createRequire } = require('node:module');
const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');
(async () => {
  await esbuild.build({ entryPoints: ['/workspace/packages/shared/src/index.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: '/output/shared.cjs', nodePaths: ['/app/packages/shared/node_modules', '/app/node_modules'], logLevel: 'error' });
  const shared = require('/output/shared.cjs');
  const fixture = require('/workspace/scripts/test-lab/lp-ai-p0/fixture.cjs');
  fs.writeFileSync('/output/response.json', JSON.stringify(fixture.makeResponse(shared)));
  if (process.argv.includes('--logic')) return require(process.argv.at(-1) === 'evidence-logic' ? '/workspace/scripts/test-lab/lp-ai-p0/evidence-tests.cjs' : '/workspace/scripts/test-lab/lp-ai-p0/logic.cjs')(shared, process.argv.at(-1));
  fs.copyFileSync('/workspace/scripts/test-lab/lp-ai-p0/harness.tsx', '/output/entry.tsx');
  const original = fs.readFileSync('/workspace/scripts/test-lab/landing-page-ui-build.cjs', 'utf8').replace(/\r\n/g, '\n');
  const start = original.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',");
  const end = original.indexOf('  await esbuild.build({', start);
  if (start < 0 || end < start) throw Error('Unknown UI build adapter structure');
  fs.writeFileSync('/output/build-runner.cjs', original.slice(0, start) + original.slice(end));
  require('/output/build-runner.cjs');
})().catch(e => { console.error(e); process.exitCode = 1; });
