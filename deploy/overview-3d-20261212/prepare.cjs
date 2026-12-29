// Build the Overview feature from source against the deployed app's retained providers.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const databaseRequire = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(databaseRequire.resolve('tsx'))('esbuild');
const root = '/workspace',
  out = '/release';
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const external = [
  'react',
  'react/jsx-runtime',
  'next/link',
  '@/i18n/i18n-provider',
  '@/hooks/use-dashboard',
  '@/hooks/use-credit',
  '@/hooks/use-billing',
  '@/components/ui/card',
  '@/components/ui/badge',
  '@/components/shared/page-state',
  '@/lib/utils',
  '@/lib/content-auto-post-routes',
];
async function main() {
  const entry = path.join(root, 'apps/web/src/app/(app)/overview/page.tsx');
  const built = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [entry],
    outfile: path.join(out, 'page.cjs'),
    bundle: true,
    minify: true,
    format: 'cjs',
    platform: 'browser',
    jsx: 'automatic',
    target: 'es2020',
    tsconfigRaw: {},
    metafile: true,
    loader: { '.css': 'local-css' },
    nodePaths: ['/app/node_modules', '/app/apps/web/node_modules'],
    external,
    plugins: [
      {
        name: 'overview-reviewed-source',
        setup(build) {
          build.onResolve({ filter: /^@\// }, (args) => {
            if (external.includes(args.path)) return { path: args.path, external: true };
            const base = path.join(root, 'apps/web/src', args.path.slice(2));
            const file = ['', '.tsx', '.ts', '.js', '/index.tsx', '/index.ts']
              .map((suffix) => base + suffix)
              .find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
            assert.ok(file, 'Resolve reviewed module ' + args.path);
            return { path: file };
          });
        },
      },
    ],
  });
  const sources = Object.fromEntries(
    Object.keys(built.metafile.inputs)
      .filter((file) => file.startsWith('apps/web/src/'))
      .map((file) => [file, hash(fs.readFileSync(path.join(root, file)))]),
  );
  for (const file of [
    'apps/web/src/app/(app)/overview/page.tsx',
    'apps/web/src/components/overview/quick-access-section.tsx',
    'apps/web/src/components/overview/overview.module.css',
  ]) {
    assert.ok(sources[file], 'Required feature source included: ' + file);
  }
  const base = path.join(root, 'tmp/overview-release-20261212/base');
  const manifest = {
    release: 'overview-3d-20261212',
    baseImage: 'aibeego-web:local-autopilot-tabs-20261208',
    baseImageId: fs
      .readFileSync(path.join(base, 'image-id.txt'), 'utf8')
      .replace(/^\uFEFF/, '')
      .trim(),
    baseClient: hash(fs.readFileSync(path.join(base, 'client.js'))),
    baseServer: hash(fs.readFileSync(path.join(base, 'server.js'))),
    baseAssets: JSON.parse(
      fs.readFileSync(path.join(base, 'static-inventory.json'), 'utf8').replace(/^\uFEFF/, ''),
    ).files,
    sources,
    cssHash: hash(fs.readFileSync(path.join(out, 'page.css'))),
    bundleHash: hash(fs.readFileSync(path.join(out, 'page.cjs'))),
  };
  fs.writeFileSync(path.join(out, 'source-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(
    JSON.stringify({
      release: manifest.release,
      sourceFiles: Object.keys(sources),
      bytes: fs.statSync(path.join(out, 'page.cjs')).size,
      cssBytes: fs.statSync(path.join(out, 'page.css')).size,
    }),
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
