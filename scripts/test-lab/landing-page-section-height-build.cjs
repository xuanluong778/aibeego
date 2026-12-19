const fs = require('node:fs');
const { createRequire } = require('node:module');

const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');
const web = createRequire('/app/apps/web/package.json');
const query = createRequire(web.resolve('@tanstack/react-query'));

(async () => {
  fs.writeFileSync(
    '/output/node-shim.ts',
    [
      'export default {};',
      'export const createHash = () => ({ update: () => ({ digest: () => "" }) });',
      'export const createHmac = createHash;',
      'export const timingSafeEqual = () => false;',
      'export const createVerify = () => ({});',
      'export const createSign = () => ({});',
      'export const generateKeyPairSync = () => ({});',
      'export class SESv2Client {}',
      'export class SendEmailCommand {}',
      'export class CreateConfigurationSetCommand {}',
      'export class CreateConfigurationSetEventDestinationCommand {}',
      'export class GetConfigurationSetCommand {}',
      'export class GetConfigurationSetEventDestinationsCommand {}',
    ].join('\n'),
  );
  fs.writeFileSync(
    '/output/next-dynamic.tsx',
    [
      "import React from 'react';",
      'export default function dynamic(loader: any) {',
      '  return function DynamicWrapper(props: any) {',
      '    const [Comp, setComp] = React.useState<any>(null);',
      '    React.useEffect(() => {',
      '      let alive = true;',
      '      Promise.resolve(loader()).then((m: any) => {',
      '        const resolved = typeof m === "function" ? m : (m?.default || (m && typeof m === "object" ? Object.values(m)[0] : null));',
      '        if (alive && resolved) setComp(() => resolved);',
      '      });',
      '      return () => { alive = false; };',
      '    }, []);',
      '    return Comp ? React.createElement(Comp, props) : null;',
      '  };',
      '}',
    ].join('\n'),
  );

  fs.writeFileSync(
    '/output/next-nav.ts',
    [
      'export function useRouter() { return { push() {}, replace() {}, prefetch() {}, back() {} }; }',
      'export function usePathname() { return "/p/qa-landing-page"; }',
      'export function useSearchParams() { return new URLSearchParams(); }',
    ].join('\n'),
  );
  fs.writeFileSync(
    '/output/next-link.tsx',
    [
      "import React from 'react';",
      'export default function Link({ href, children, ...rest }: any) {',
      '  return React.createElement("a", { href: typeof href === "string" ? href : "#", ...rest }, children);',
      '}',
    ].join('\n'),
  );

  fs.writeFileSync(
    '/output/entry.tsx',
    `import React from 'react'; import {createRoot} from 'react-dom/client'; import {QueryClient,QueryClientProvider} from '@tanstack/react-query'; import {LandingPageBuilder} from '/workspace/apps/web/src/components/landing-pages/landing-page-builder'; const client=new QueryClient({defaultOptions:{queries:{retry:false}}}); createRoot(document.getElementById('root')!).render(<QueryClientProvider client={client}><LandingPageBuilder pageId="qa-height-page" /></QueryClientProvider>);`,
  );

  await esbuild.build({
    entryPoints: ['/output/entry.tsx'],
    outfile: '/output/ui.js',
    bundle: true,
    platform: 'browser',
    jsx: 'automatic',
    external: ['/landing-page-assets/*', '*.ttf', '*.woff2', '*.woff'],
    alias: {
      '@': '/workspace/apps/web/src',
      '@marketingspa/shared': '/workspace/packages/shared/src/index.ts',
      'next/dynamic': '/output/next-dynamic.tsx',
      'next/navigation': '/output/next-nav.ts',
      'next/link': '/output/next-link.tsx',
      crypto: '/output/node-shim.ts',
      '@aws-sdk/client-sesv2': '/output/node-shim.ts',
      nodemailer: '/output/node-shim.ts',
    },
    nodePaths: [
      '/app/apps/web/node_modules',
      '/app/packages/shared/node_modules',
      '/app/node_modules',
    ],
    define: {
      'process.env': '{}',
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_API_URL': '""',
    },
    plugins: [
      {
        name: 'single-ui-runtime',
        setup(b) {
          b.onResolve(
            { filter: /^(react|react-dom)(\/.*)?$|^@tanstack\/(react-query|query-core)(\/.*)?$/ },
            (a) => ({
              path: a.path.startsWith('@tanstack/query-core')
                ? query.resolve(a.path)
                : web.resolve(a.path),
            }),
          );
        },
      },
    ],
    logLevel: 'error',
  });

  const componentCss = fs.existsSync('/output/ui.css')
    ? fs.readFileSync('/output/ui.css', 'utf8')
    : '';
  const postcss = web('postcss');
  const tailwind = web('tailwindcss');
  const ts = require('/app/node_modules/typescript');
  const cfgMod = { exports: {} };
  new Function(
    'require',
    'module',
    'exports',
    ts.transpileModule(fs.readFileSync('/workspace/apps/web/tailwind.config.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    }).outputText,
  )(web, cfgMod, cfgMod.exports);

  const config = cfgMod.exports.default;
  config.content = [
    '/workspace/apps/web/src/components/landing-pages/*.tsx',
    '/workspace/apps/web/src/components/ui/*.tsx',
  ];
  const input =
    '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' +
    fs
      .readFileSync('/workspace/apps/web/src/app/globals.css', 'utf8')
      .replace(/^@import[^\n]*\n/gm, '');
  const css = await postcss([tailwind(config)]).process(input, { from: undefined });
  fs.writeFileSync('/output/ui.css', css.css + '\n' + componentCss);

  console.log(
    JSON.stringify({
      source: 'Landing Page section height',
      bundleBytes: fs.statSync('/output/ui.js').size,
    }),
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
