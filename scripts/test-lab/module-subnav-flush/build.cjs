const fs = require('node:fs');
const { createRequire } = require('node:module');

const web = createRequire('/app/apps/web/package.json');
const rootDeps = createRequire('/app/package.json');
const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');

(async () => {
  fs.writeFileSync(
    '/output/nav.ts',
    `
    import { useSyncExternalStore } from 'react';
    function subscribe(cb: () => void) { window.addEventListener('qa-nav', cb); return () => window.removeEventListener('qa-nav', cb); }
    export function navigate(href: string) { history.pushState({}, '', href); window.dispatchEvent(new Event('qa-nav')); }
    export function usePathname() { return useSyncExternalStore(subscribe, () => location.pathname, () => '/work-management'); }
    export function useSearchParams() { const s = useSyncExternalStore(subscribe, () => location.search, () => ''); return new URLSearchParams(s); }
    export function useRouter() { return { push: navigate, replace: navigate }; }
  `,
  );
  fs.writeFileSync(
    '/output/link.tsx',
    `import React from 'react'; import { navigate } from './nav'; export default function Link({ href, children, onClick, ...rest }: any) { return <a href={href} {...rest} onClick={(e: any) => { e.preventDefault(); onClick?.(e); navigate(href); }}>{children}</a>; }`,
  );
  fs.writeFileSync(
    '/output/auth.ts',
    `export function useCurrentUser() { return { data: (window as any).__qaUser || { role: 'SUPER_ADMIN' } }; }`,
  );
  fs.writeFileSync(
    '/output/panels.tsx',
    `import React from 'react'; const Panel = () => <div style={{ minHeight: 1800 }}>Nội dung fixture</div>; export { Panel as ContentCreatePanel, Panel as ContentLibraryPanel, Panel as AutoPostPublishPanel, Panel as AutoPostSchedulePanel, Panel as AutoPostChannelsPanel };`,
  );

  const alias = {
    '@': '/workspace/apps/web/src',
    'next/navigation': '/output/nav.ts',
    'next/link': '/output/link.tsx',
    '@/hooks/use-auth': '/output/auth.ts',
  };
  for (const component of [
    'content-create-panel',
    'content-library-panel',
    'auto-post-publish-panel',
    'auto-post-schedule-panel',
    'auto-post-channels-panel',
  ]) {
    alias['@/components/content-auto-post/' + component] = '/output/panels.tsx';
  }

  await esbuild.build({
    entryPoints: ['/workspace/scripts/test-lab/module-subnav-flush/harness.tsx'],
    outfile: '/output/ui.js',
    bundle: true,
    platform: 'browser',
    jsx: 'automatic',
    alias,
    nodePaths: ['/app/apps/web/node_modules', '/app/node_modules'],
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'react-runtime',
        setup(b) {
          b.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (a) => ({
            path: web.resolve(a.path),
          }));
        },
      },
    ],
    logLevel: 'error',
  });

  const ts = rootDeps('typescript');
  const cfg = { exports: {} };
  new Function(
    'require',
    'module',
    'exports',
    ts.transpileModule(fs.readFileSync('/workspace/apps/web/tailwind.config.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    }).outputText,
  )(web, cfg, cfg.exports);

  cfg.exports.default.content = [
    '/workspace/apps/web/src/components/layout/module-context-subnav.tsx',
    '/workspace/apps/web/src/components/content-auto-post/content-auto-post-shell.tsx',
    '/workspace/apps/web/src/components/shared/responsive-tabs.tsx',
    '/workspace/apps/web/src/components/ui/*.tsx',
    '/workspace/scripts/test-lab/module-subnav-flush/harness.tsx',
  ];
  const css = await web('postcss')([web('tailwindcss')(cfg.exports.default)]).process(
    '@tailwind base;@tailwind components;@tailwind utilities;\n' +
      fs
        .readFileSync('/workspace/apps/web/src/app/globals.css', 'utf8')
        .replace(/^@import[^\n]*\n/gm, ''),
    { from: undefined },
  );
  fs.writeFileSync('/output/ui.css', css.css);
  console.log(JSON.stringify({ built: true }));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
