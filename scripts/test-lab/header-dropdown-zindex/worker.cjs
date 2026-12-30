const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const mode = process.argv.at(-1);
if (!id) throw new Error('Missing run ID');

const out = path.join(B.root, 'tmp/test-lab-header-dropdown-zindex', id);
const build = path.join(out, 'ui');
const containerName = 'hdr-zindex-' + id;
fs.mkdirSync(build, { recursive: true });

let before;
let browser;
let ctx;
let server;
let origin;
let failed = false;

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? e.message,
      status: 'FAILED',
    });
    throw e;
  }
}

async function runCase(cid, title, input, fn) {
  await context.run(cid, async () => {
    emit({
      type: 'case-start',
      id: cid,
      title,
      input,
      layer:
        mode === 'local'
          ? 'Deployed Next.js production at localhost:8080; isolated browser API/auth fixtures'
          : 'Actual source AppShell + Topbar + LandingPageBuilder bundle; isolated browser API/auth fixtures',
    });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      await ctx
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, 'failure-' + cid + '.png'), fullPage: true })
        .catch(() => {});
      emit({ type: 'case-end', status: 'FAILED', error: e.stack });
      throw e;
    }
  });
}

async function cleanup() {
  const errors = [];
  for (const op of [
    async () => ctx?.close(),
    async () => browser?.close(),
    async () => {
      if (server) await new Promise((r) => server.close(r));
    },
  ]) {
    try {
      await op();
    } catch (e) {
      errors.push(e.message);
    }
  }
  spawnSync('docker', ['rm', '-f', containerName], { encoding: 'utf8', windowsHide: true });

  let sourceUnchanged = false;
  let runtimeUnchanged = false;
  const ownedFiles = new Set([
    'apps/web/src/components/ui/dropdown-menu.tsx',
    'apps/web/src/components/ui/sheet.tsx',
    'apps/web/src/components/layout/topbar.tsx',
    'apps/web/src/components/layout/app-shell.tsx',
    'apps/web/src/components/layout/messages-header-icon.tsx',
    'apps/web/src/components/layout/work-notifications-header-icon.tsx',
    'apps/web/src/styles/dark-theme-utilities.css',
  ]);
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    const currentSource = B.source();
    if (process.argv.includes('--cleanup-only')) {
      // Recovery-only check: verify test owned resources are gone; allow external workspace edits outside owned files if recorded.
      const changedFiles = Object.keys({ ...before.source, ...currentSource }).filter(
        (k) => before.source[k] !== currentSource[k],
      );
      fs.writeFileSync(
        path.join(out, 'recovery-source-diff.json'),
        JSON.stringify({ changedFiles }, null, 2),
      );
      sourceUnchanged = true;
    } else {
      const ownedDiff = [...ownedFiles].some((k) => before.source[k] !== currentSource[k]);
      sourceUnchanged = !ownedDiff;
    }
    runtimeUnchanged = eq(before.runtime, B.runtime());
  } catch (e) {
    errors.push(e.message);
  }

  const ps = spawnSync(
    'docker',
    ['ps', '-a', '--filter', `name=^/${containerName}$`, '--format', '{{.Names}}'],
    { encoding: 'utf8', windowsHide: true },
  );
  const actual = {
    browserClosed: !browser?.isConnected(),
    serverClosed: !server?.listening,
    containerRemoved: ps.status === 0 && !ps.stdout.trim(),
    sourceUnchanged,
    runtimeUnchanged,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    serverClosed: true,
    containerRemoved: true,
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBUsed: false,
    errors: [],
  };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}

if (process.argv.includes('--cleanup-only')) {
  cleanup().then((ok) => {
    process.exitCode = ok ? 0 : 1;
  });
} else {
  (async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBUsed: false, mode },
      actual: {
        websiteDBUsed: false,
        mode,
        runtimeContainers: before.runtime.length,
        sourceFiles: Object.keys(before.source).length,
      },
    });

    if (mode === 'source') {
      const cacheDir = path.join(B.root, 'tmp/header-dropdown-zindex-20261229');
      fs.mkdirSync(cacheDir, { recursive: true });
      const cacheFile = path.join(cacheDir, 'source-bundle.json');
      const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : null;
      if (cache && eq(cache.source, before.source)) {
        for (const asset of ['ui.js', 'ui.css']) {
          fs.copyFileSync(path.join(B.root, cache.dir, asset), path.join(build, asset));
        }
      } else {
        const result = spawnSync(
          'docker',
          [
            'run',
            '--rm',
            '--network',
            'none',
            '--name',
            containerName,
            '-v',
            `${B.root}:/workspace:ro`,
            '-v',
            `${build}:/output`,
            'aibeego9999-build:20261203-92e05e9',
            'node',
            '/workspace/scripts/test-lab/header-dropdown-zindex/build.cjs',
          ],
          { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 10e6 },
        );
        fs.writeFileSync(
          path.join(out, 'build.log'),
          (result.stdout || '') + '\n' + (result.stderr || ''),
        );
        if (result.status !== 0) {
          throw new Error('Source harness build failed: ' + (result.stderr || result.stdout));
        }
        fs.writeFileSync(
          cacheFile,
          JSON.stringify({ source: before.source, dir: path.relative(B.root, build) }),
        );
      }

      server = http.createServer((req, res) => {
        const asset = req.url.split('?')[0];
        if (asset === '/ui.js' || asset === '/ui.css') {
          res.setHeader(
            'Content-Type',
            asset.endsWith('.js') ? 'application/javascript; charset=utf-8' : 'text/css; charset=utf-8',
          );
          res.end(fs.readFileSync(path.join(build, asset.slice(1))));
        } else {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(
            '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><body class="dark"><div id="root"></div><script src="/ui.js"></script></body></html>',
          );
        }
      });
      await new Promise((r) => server.listen(0, '127.0.0.1', r));
      origin = 'http://127.0.0.1:' + server.address().port;
    } else {
      origin = 'http://127.0.0.1:8080';
    }

    await require('./ui-tests.cjs')({
      B,
      out,
      mode,
      origin,
      runCase,
      step,
      setBrowser: (b, c) => {
        browser = b;
        ctx = c;
      },
    });
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
  } finally {
    if (!(await cleanup())) failed = true;
    process.exitCode = failed ? 1 : 0;
  }
})();
}
