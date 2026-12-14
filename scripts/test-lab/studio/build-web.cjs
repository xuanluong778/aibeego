// Executed only inside a disposable, network-disabled build container.
const fs = require('node:fs'),
  path = require('node:path'),
  { spawnSync } = require('node:child_process');
const qa = '/feature/apps/web';
fs.mkdirSync(qa, { recursive: true });
fs.cpSync('/workspace/apps/web/src', qa + '/src', { recursive: true });
fs.mkdirSync('/feature/apps/api/src/content-marketing', { recursive: true });
fs.cpSync(
  '/workspace/apps/api/src/content-marketing/content-ads-studio',
  '/feature/apps/api/src/content-marketing/content-ads-studio',
  { recursive: true },
);
fs.symlinkSync('/app/apps/web/node_modules', qa + '/node_modules', 'dir');
fs.symlinkSync('/app/node_modules', '/feature/node_modules', 'dir');
fs.copyFileSync('/app/apps/web/package.json', qa + '/package.json');
fs.copyFileSync('/workspace/apps/web/tailwind.config.ts', qa + '/tailwind.config.ts');
fs.copyFileSync('/workspace/apps/web/postcss.config.js', qa + '/postcss.config.js');
fs.mkdirSync(qa + '/app', { recursive: true });
fs.writeFileSync(
  qa + '/app/page.tsx',
  "'use client';\nimport {ContentAdsStudio} from '@/components/content-marketing/content-ads-studio/content-ads-studio';\nexport default function Page(){return <main data-app-shell-main=\"1\" style={{padding:24,minHeight:'100vh',background:'#0A3D30'}}><ContentAdsStudio/></main>}",
);
fs.writeFileSync(
  qa + '/app/layout.tsx',
  'import \'../src/app/globals.css\';\nexport default function Layout({children}:{children:React.ReactNode}){return <html lang="vi"><body>{children}</body></html>}',
);
fs.writeFileSync(
  qa + '/next.config.js',
  "module.exports={output:'standalone',experimental:{cpus:1,workerThreads:false},eslint:{ignoreDuringBuilds:true}};",
);
fs.writeFileSync(
  qa + '/tsconfig.json',
  JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      lib: ['dom', 'dom.iterable', 'esnext'],
      strict: true,
      noUncheckedIndexedAccess: true,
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
  cwd: qa,
  encoding: 'utf8',
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  maxBuffer: 8 * 1024 * 1024,
  timeout: 300000,
});
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
if (r.status !== 0) process.exit(r.status || 1);
fs.mkdirSync('/out/web', { recursive: true });
fs.cpSync(qa + '/.next/static', '/out/web/static', { recursive: true });
for (const name of [
  'BUILD_ID',
  'build-manifest.json',
  'app-build-manifest.json',
  'routes-manifest.json',
  'required-server-files.json',
])
  if (fs.existsSync(qa + '/.next/' + name))
    fs.copyFileSync(qa + '/.next/' + name, '/out/web/' + name);
fs.cpSync(qa + '/.next/server', '/out/web/server', { recursive: true });
console.log(
  JSON.stringify({
    productionWebBuild: true,
    scope: 'Content Ads Studio page and its imported dependencies; not the full application',
  }),
);
