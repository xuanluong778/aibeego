// Compile the reviewed pricing component; retain the running application's hooks and checkout.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const deps = path.join(root, '.tmp/pricing-collaboration-20261201/deps/node_modules');
const esbuild = require(path.join(deps, 'esbuild'));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
(async () => {
  fs.writeFileSync(path.join(__dirname, 'shared.ts'), `export * from '../../packages/shared/src/subscription-catalog';export * from '../../packages/shared/src/work-collaboration-policy';`);
  await esbuild.build({
    entryPoints: [path.join(root, 'apps/web/src/components/billing/pricing-plan-overview.tsx')],
    outfile: path.join(__dirname, 'overview.cjs'), bundle: true, minify: true, format: 'cjs', platform: 'browser', jsx: 'automatic', tsconfigRaw: {},
    alias: { '@marketingspa/shared': path.join(__dirname, 'shared.ts') },
    external: ['react', 'react/jsx-runtime', 'lucide-react', '@/components/ui/button', '@/lib/format'],
  });
  const config = { important: '#pricing-redesign', content: [path.join(root, 'apps/web/src/components/billing/pricing-plan-overview.tsx')], theme: { extend: { colors: { heading: 'hsl(var(--heading))' } } }, corePlugins: { preflight: false }, plugins: [] };
  fs.writeFileSync(path.join(__dirname, 'tailwind.config.cjs'), 'module.exports=' + JSON.stringify(config));
  fs.writeFileSync(path.join(__dirname, 'input.css'), '@tailwind utilities;');
  execFileSync(process.execPath, [path.join(deps, 'tailwindcss/lib/cli.js'), '-c', path.join(__dirname, 'tailwind.config.cjs'), '-i', path.join(__dirname, 'input.css'), '-o', path.join(__dirname, 'pricing.css'), '--minify'], { stdio: 'pipe' });
  const sources = ['apps/web/src/components/billing/pricing-plan-overview.tsx', 'packages/shared/src/subscription-catalog.ts', 'packages/shared/src/work-collaboration-policy.ts'];
  fs.writeFileSync(path.join(__dirname, 'source-manifest.json'), JSON.stringify(Object.fromEntries(sources.map(file => [file, hash(fs.readFileSync(path.join(root, file)))])), null, 2));
  console.log('Compiled pricing component and scoped CSS from source.');
})().catch(error => { console.error(error); process.exitCode = 1; });
