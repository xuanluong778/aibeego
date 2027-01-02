const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../../..');

const TARGET_FILES = [
  'packages/shared/src/landing-page-types.ts',
  'packages/shared/src/landing-page-thank-you.ts',
  'packages/shared/src/landing-page-lifecycle.ts',
  'apps/web/src/components/landing-pages/landing-page-thank-you-view.tsx',
  'apps/web/src/components/landing-pages/landing-page-thank-you-inspector.tsx',
  'apps/web/src/components/landing-pages/landing-page-device-frame.tsx',
  'apps/web/src/components/landing-pages/landing-page-builder-toolbar.tsx',
  'apps/web/src/components/landing-pages/landing-page-inspector-rail.tsx',
  'apps/web/src/components/landing-pages/landing-page-builder.tsx',
];

function hashFile(rel) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function source() {
  return Object.fromEntries(TARGET_FILES.map((f) => [f, hashFile(f)]));
}

function runtime() {
  const r = spawnSync('docker', ['ps', '-a', '--filter', 'name=marketingspa-', '--format', '{{.Names}} {{.Image}} {{.State}}'], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15000,
  });
  if (r.status !== 0) {
    return { dockerOnline: false, containers: [] };
  }
  return {
    dockerOnline: true,
    containers: (r.stdout || '').trim().split(/\r?\n/).filter(Boolean).sort(),
  };
}

module.exports = { root, TARGET_FILES, source, runtime };
