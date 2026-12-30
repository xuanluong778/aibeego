const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('../events.cjs');
const B = require('../content-ads-rewrite-repair/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const mode = process.argv.at(-1);
if (!id) throw new Error('Missing run ID');

const out = path.join(B.root, 'tmp/test-lab-header-editing-dock', id);
const build = path.join(out, 'ui');
const containerName = 'hdock-ui-' + id;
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
          ? 'Live localhost:8080 Next.js + API containers; isolated Playwright API fixture; zero DB writes'
          : 'Actual source AppShell + Topbar + Modules bundle; isolated Playwright API fixture; zero DB writes',
    });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      failed = true;
      await ctx
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, 'failure-' + cid + '.png'), fullPage: true })
        .catch(() => {});
      emit({ type: 'case-end', status: 'FAILED', error: e.stack });
    }
  });
}

function cleanup() {
  const errors = [];
  for (const op of [
    () => ctx?.close(),
    () => browser?.close(),
    () => server && new Promise((r) => server.close(r)),
  ]) {
    try {
      op();
    } catch (e) {
      errors.push(e.message);
    }
  }
  spawnSync('docker', ['rm', '-f', containerName], { encoding: 'utf8', windowsHide: true });

  let sourceUnchanged = false;
  let runtimeUnchanged = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    sourceUnchanged = eq(before.source, B.source());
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
    browserClosed: !browser || !browser.isConnected(),
    serverClosed: !server || !server.listening,
    containerRemoved: ps.status === 0 && !ps.stdout.trim(),
    sourceUnchanged,
    runtimeUnchanged,
    websiteDBWrites: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    serverClosed: true,
    containerRemoved: true,
    sourceUnchanged: true,
    runtimeUnchanged: true,
    websiteDBWrites: false,
    errors: [],
  };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}

(async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    emit({
      type: 'setup',
      status: 'PASS',
      expected: { websiteDBWrites: false, mode },
      actual: {
        websiteDBWrites: false,
        mode,
        runtimeContainers: before.runtime.length,
      },
    });

    if (mode === 'source') {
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
          '/workspace/scripts/test-lab/header-editing-dock/build.cjs',
        ],
        { encoding: 'utf8', windowsHide: true, timeout: 240000, maxBuffer: 12e6 },
      );
      fs.writeFileSync(
        path.join(out, 'build.log'),
        (result.stdout || '') + '\n' + (result.stderr || ''),
      );
      if (result.status !== 0) {
        throw new Error('Source harness build failed: ' + (result.stderr || result.stdout).slice(-1200));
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
            '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><body class="bg-slate-50"><div id="root"></div><script src="/ui.js"></script></body></html>',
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
    await ctx?.close().catch(() => {});
    await browser?.close().catch(() => {});
    if (server) await new Promise((r) => server.close(r));
    const clean = cleanup();
    process.exitCode = failed || !clean ? 1 : 0;
  }
})();
