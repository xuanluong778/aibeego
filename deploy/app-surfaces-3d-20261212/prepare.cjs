const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');
const root = '/workspace',
  out = '/release',
  base = root + '/tmp/app-surfaces-3d-20261212/base';
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const sources = [
  'apps/web/src/styles/app-surfaces-3d.css',
  'apps/web/src/app/globals.css',
  'apps/web/src/components/ui/card.tsx',
  'apps/web/src/lib/card-design-system.ts',
  'apps/web/src/components/module-hub/module-feature-card.tsx',
  'apps/web/src/components/module-hub/module-kpi-card.tsx',
  'apps/web/src/components/module-hub/module-hub-page.tsx',
];
(async () => {
  const original = fs.readFileSync(base + '/global.css', 'utf8');
  const cssMeta = json(base + '/css.json');
  assert.equal(sha(original), cssMeta.hash, 'Captured deployed global CSS matches baseline');
  const reviewed = fs.readFileSync(root + '/' + sources[0], 'utf8');
  const compiled = await esbuild.transform(reviewed, {
    loader: 'css',
    minify: true,
    target: 'chrome105',
  });
  const css = original + '\n/* App surfaces 3D 20261212 */\n' + compiled.code;
  fs.writeFileSync(out + '/surfaces.css', css);
  const manifest = {
    release: 'app-surfaces-3d-20261212',
    baseImage: 'aibeego-web:local-overview-3d-20261212',
    baseImageId: fs
      .readFileSync(base + '/image-id.txt', 'utf8')
      .replace(/^\uFEFF/, '')
      .trim(),
    baseCss: cssMeta.globalCss,
    baseCssHash: cssMeta.hash,
    cssHash: sha(css),
    sources: Object.fromEntries(
      sources.map((file) => [file, sha(fs.readFileSync(root + '/' + file))]),
    ),
    baseStatic: json(base + '/static-inventory.json'),
  };
  fs.writeFileSync(out + '/source-manifest.json', JSON.stringify(manifest, null, 2));
  console.log(
    JSON.stringify({
      release: manifest.release,
      stylesheetBytes: Buffer.byteLength(css),
      newCssBytes: Buffer.byteLength(compiled.code),
      sourceFiles: sources.length,
    }),
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
