const fs = require('node:fs');

fs.copyFileSync(
  '/workspace/scripts/test-lab/header-editing-dock/harness.tsx',
  '/output/entry.tsx',
);

let original = fs
  .readFileSync('/workspace/scripts/test-lab/landing-page-ui-build.cjs', 'utf8')
  .replace(/\r\n/g, '\n');

const navStart = original.indexOf("  fs.writeFileSync(\n    '/output/next-nav.ts',");
const entryStart = original.indexOf("  fs.writeFileSync(\n    '/output/entry.tsx',");
const buildStart = original.indexOf('  await esbuild.build({', entryStart);
if (navStart < 0 || entryStart < navStart || buildStart < entryStart) {
  throw new Error('Unknown UI builder scaffold');
}

const navShim = `
import { useSyncExternalStore } from 'react';
const listeners = new Set<() => void>();
function notify() { listeners.forEach((fn) => fn()); }
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', notify);
  (window as any).__qaRoutePush = (href: string) => {
    history.pushState({}, '', href);
    (window as any).__headerNavHref = href;
    notify();
  };
}
function getSnap() {
  return typeof window === 'undefined' ? '/overview' : (window.location.pathname + window.location.search);
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
export function useRouter() {
  return {
    push(href: string) {
      history.pushState({}, '', href);
      (window as any).__headerNavHref = href;
      notify();
    },
    replace(href: string) {
      history.replaceState({}, '', href);
      (window as any).__headerNavHref = href;
      notify();
    },
    prefetch() {},
    back() { history.back(); },
  };
}
export function usePathname() {
  const full = useSyncExternalStore(subscribe, getSnap, getSnap);
  return full.split('?')[0] || '/overview';
}
export function useSearchParams() {
  const full = useSyncExternalStore(subscribe, getSnap, getSnap);
  const idx = full.indexOf('?');
  return new URLSearchParams(idx >= 0 ? full.slice(idx + 1) : '');
}
`;

const linkShim = `
import React from 'react';
import { useRouter } from 'next/navigation';
export default function Link({ href, children, onClick, ...rest }: any) {
  const router = useRouter();
  const target = typeof href === 'string' ? href : (href?.pathname || '#');
  return React.createElement(
    'a',
    {
      ...rest,
      href: target,
      onClick: (e: any) => {
        onClick?.(e);
        if (!e.defaultPrevented && target.startsWith('/')) {
          e.preventDefault();
          router.push(target);
        }
      },
    },
    children,
  );
}
`;

original =
  original.slice(0, navStart) +
  `  fs.writeFileSync('/output/next-nav.ts', ${JSON.stringify(navShim)});\n` +
  `  fs.writeFileSync('/output/next-link.tsx', ${JSON.stringify(linkShim)});\n` +
  original.slice(buildStart);

original = original.replace(
  "    plugins: [",
  "    banner: { js: '/* header-editing-dock-harness */' },\n    plugins: [",
);
original = original.replace(
  "'/workspace/apps/web/src/components/landing-pages/*.tsx'",
  "'/workspace/apps/web/src/components/landing-pages/*.tsx', '/workspace/apps/web/src/components/layout/*.tsx', '/workspace/apps/web/src/components/ui/*.tsx', '/workspace/apps/web/src/components/content-marketing/**/*.tsx', '/workspace/apps/web/src/components/content-auto-post/*.tsx', '/workspace/apps/web/src/components/content-seo/*.tsx', '/workspace/apps/web/src/components/email-marketing/*.tsx', '/workspace/apps/web/src/app/(app)/automation/*.tsx', '/workspace/apps/web/src/components/automation/*.tsx', '/workspace/apps/web/src/components/funnel/*.tsx', '/workspace/apps/web/src/app/(app)/marketing-autopilot/*.tsx'",
);

fs.writeFileSync('/output/build-runner.cjs', original);
require('/output/build-runner.cjs');
