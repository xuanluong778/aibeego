// Isolated route build. The source mount is read-only; existing .next stays untouched.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const app = '/feature/apps/web';
fs.mkdirSync(app, { recursive: true });
fs.cpSync('/workspace/apps/web/src', app + '/src', { recursive: true });
fs.symlinkSync('/app/apps/web/node_modules', app + '/node_modules', 'dir');
fs.symlinkSync('/app/node_modules', '/feature/node_modules', 'dir');
fs.copyFileSync('/app/apps/web/package.json', app + '/package.json');
for (const file of ['tailwind.config.ts', 'postcss.config.js'])
  fs.copyFileSync('/workspace/apps/web/' + file, app + '/' + file);
fs.mkdirSync(app + '/app', { recursive: true });
for (const file of ['page.tsx', 'layout.tsx'])
  fs.copyFileSync(app + '/src/app/' + file, app + '/app/' + file);
// Only the real home route is built; app/ uses the same actual layout/providers/globals.
let layout = fs
  .readFileSync(app + '/app/layout.tsx', 'utf8')
  .replace("'./globals.css'", "'../src/app/globals.css'");
fs.writeFileSync(app + '/app/layout.tsx', layout);
fs.writeFileSync(
  app + '/next.config.js',
  process.env.SPA_HOME_LOCAL_DEPLOY === '1'
    ? "module.exports={assetPrefix:'/spa-home-assets',output:'standalone',experimental:{cpus:1,workerThreads:false},eslint:{ignoreDuringBuilds:true},generateBuildId:async()=> 'spa-home-local-v1'};"
    : "module.exports={output:'standalone',experimental:{cpus:1,workerThreads:false},eslint:{ignoreDuringBuilds:true},generateBuildId:async()=> 'spa-home-candidate',async redirects(){return ['/login','/register','/facebook-integration','/privacy','/terms','/payment-policy','/refund-policy','/facebook/data-deletion'].map(source=>({source,destination:'http://localhost:8080'+source,permanent:false}));}};",
);
fs.writeFileSync(
  app + '/tsconfig.json',
  JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      lib: ['dom', 'dom.iterable', 'esnext'],
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      esModuleInterop: true,
      module: 'esnext',
      moduleResolution: 'bundler',
      resolveJsonModule: true,
      isolatedModules: true,
      jsx: 'preserve',
      plugins: [{ name: 'next' }],
      baseUrl: '.',
      paths: { '@/*': ['./src/*'] },
    },
    include: ['next-env.d.ts', 'app/**/*.ts', 'app/**/*.tsx', '.next/types/**/*.ts'],
    exclude: ['node_modules'],
  }),
);
const r = spawnSync('node', ['/app/apps/web/node_modules/next/dist/bin/next', 'build'], {
  cwd: app,
  encoding: 'utf8',
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  timeout: 300000,
  maxBuffer: 12 * 1024 * 1024,
});
fs.writeFileSync('/output/build.log', (r.stdout || '') + (r.stderr || ''));
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
if (r.status !== 0) process.exit(r.status || 1);
// Symlinking public avoids copying all unrelated landing page images into the candidate.
fs.symlinkSync('/workspace/apps/web/public', app + '/public', 'dir');
// Retain a runnable candidate for an explicit, separate local preview after test cleanup.
const candidate = '/output/candidate';
fs.mkdirSync(candidate, { recursive: true });
fs.cpSync(app + '/.next', candidate + '/.next', {
  recursive: true,
  filter: (p) => !p.startsWith(app + '/.next/cache') && !p.startsWith(app + '/.next/standalone'),
});
for (const file of ['package.json', 'next.config.js'])
  fs.copyFileSync(app + '/' + file, candidate + '/' + file);
fs.symlinkSync('/app/apps/web/node_modules', candidate + '/node_modules', 'dir');
fs.symlinkSync('/workspace/apps/web/public', candidate + '/public', 'dir');
fs.writeFileSync(
  '/output/build-result.json',
  JSON.stringify({
    exit: 0,
    nextVersion: require('/app/apps/web/node_modules/next/package.json').version,
    buildId: fs.readFileSync(app + '/.next/BUILD_ID', 'utf8'),
    scope: 'Actual homepage route plus imported dependencies; not full application',
  }),
);
