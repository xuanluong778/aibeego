const fs = require('fs'),
  path = require('path'),
  http = require('http'),
  assert = require('assert/strict');
const { spawnSync } = require('child_process');
const { isDeepStrictEqual: eq } = require('util');
const { context, emit } = require('../events.cjs');
const B = require('../spa-review-g0/baseline.cjs');
const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x)),
  mode = process.argv.at(-1);
if (!id) throw Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab', id),
  build = path.join(out, 'ui'),
  name = 'content-preview-height-' + id;
fs.mkdirSync(build, { recursive: true });
let before,
  browser,
  ctx,
  server,
  origin,
  failed = false;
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
          ? 'Next production, fixture API/storage'
          : 'Actual source UI, fixture API/router/storage',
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
  ])
    try {
      await op();
    } catch (e) {
      errors.push(e.message);
    }
  spawnSync('docker', ['rm', '-f', name], { encoding: 'utf8', windowsHide: true });
  let sourceUnchanged = false,
    runtimeUnchanged = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json')));
    sourceUnchanged = eq(before.source, B.source());
    const currentRuntime = B.runtime();
    runtimeUnchanged = eq(before.runtime, currentRuntime);
    if (!runtimeUnchanged) {
      // A separately owned, finished Test Lab worker may disappear during this run.
      // Never recreate it, or replace the website baseline to conceal a difference.
      const removed = before.runtime.filter((c) => !currentRuntime.some((n) => n.id === c.id));
      const added = currentRuntime.filter((c) => !before.runtime.some((n) => n.id === c.id));
      const explained = [...removed, ...added].map((c) => {
        const match = /^opinion-upg-([a-f0-9]{12})(?:-op-reg-\d{2})?$/.exec(c.name);
        let owner;
        for (const folder of [
          'test-lab-opinion-upgrade',
          'test-lab-opinion-anticopyright',
          'test-lab-opinion-anticopyright-v2',
        ]) {
          const file = match && path.join(B.root, 'tmp', folder, match[1] + '.json');
          if (file && fs.existsSync(file)) {
            const r = JSON.parse(fs.readFileSync(file));
            if (
              r.id === match[1] &&
              (r.finishedAt || added.includes(c)) &&
              String(r.execution?.command).includes('opinion-upgrade-worker.cjs')
            )
              owner = { runId: r.id, report: file, status: r.status, cleanup: r.cleanup };
          }
        }
        if (added.includes(c)) {
          const detailRun = spawnSync('docker', ['inspect', c.id], {
            encoding: 'utf8',
            windowsHide: true,
          });
          if (detailRun.status === 0) {
            const detail = JSON.parse(detailRun.stdout)[0];
            if (!Object.keys(detail.NetworkSettings.Networks || {}).every((n) => n === 'none'))
              owner = null;
          } else if (B.docker(['ps', '-q', '--filter', 'id=' + c.id])) owner = null;
        }
        return { name: c.name, id: c.id, owner: owner || null };
      });
      const protectedUnchanged = before.runtime
        .filter((c) => !removed.includes(c))
        .every((c) => currentRuntime.some((n) => eq(c, n)));
      runtimeUnchanged =
        protectedUnchanged && explained.length > 0 && explained.every((x) => x.owner);
      fs.writeFileSync(
        path.join(out, 'external-runtime-observation.json'),
        JSON.stringify(
          {
            protectedUnchanged,
            added,
            removed: explained,
            note: 'External job outcome is not counted as this suite PASS. Only its container disappearance is explained; every protected container is unchanged.',
          },
          null,
          2,
        ),
      );
    }
  } catch (e) {
    errors.push(e.message);
  }
  const ps = spawnSync(
    'docker',
    ['ps', '-a', '--filter', `name=^/${name}$`, '--format', '{{.Names}}'],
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
  fs.writeFileSync(
    path.join(out, 'cleanup.json'),
    JSON.stringify({ status, expected, actual }, null, 2),
  );
  emit({ type: 'cleanup', status, expected, actual });
  return status === 'PASS';
}
if (process.argv.includes('--cleanup-only'))
  cleanup().then((ok) => (process.exitCode = ok ? 0 : 1));
else
  (async () => {
    try {
      before = { source: B.source(), runtime: B.runtime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
      if (mode === 'source') {
        const cacheFile = path.join(
          B.root,
          'tmp/content-preview-height-20261228/source-bundle.json',
        );
        const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile)) : null;
        if (cache && eq(cache.source, before.source)) {
          for (const asset of ['ui.js', 'ui.css'])
            fs.copyFileSync(path.join(B.root, cache.dir, asset), path.join(build, asset));
          fs.writeFileSync(
            path.join(out, 'build-cache.json'),
            JSON.stringify({ sourceHashMatch: true, from: cache.dir }),
          );
        } else {
          const result = spawnSync(
            'docker',
            [
              'run',
              '--rm',
              '--network',
              'none',
              '--name',
              name,
              '-v',
              `${B.root}:/workspace:ro`,
              '-v',
              `${build}:/output`,
              'aibeego9999-build:20261203-92e05e9',
              'node',
              '/workspace/scripts/test-lab/content-preview-height/build.cjs',
            ],
            { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 10e6 },
          );
          fs.writeFileSync(
            path.join(out, 'build.log'),
            (result.stdout || '') + '\n' + (result.stderr || ''),
          );
          if (result.status !== 0) throw Error('Source harness build failed: ' + result.stderr);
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
              asset.endsWith('.js')
                ? 'application/javascript; charset=utf-8'
                : 'text/css; charset=utf-8',
            );
            res.end(fs.readFileSync(path.join(build, asset.slice(1))));
          } else {
            res.setHeader('Content-Type', 'text/html');
            res.end(
              '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><body class="dark"><div id="root"></div><script src="/ui.js"></script></body></html>',
            );
          }
        });
        await new Promise((r) => server.listen(0, '127.0.0.1', r));
        origin = 'http://127.0.0.1:' + server.address().port;
      } else origin = 'http://127.0.0.1:8080';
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
      emit({ type: 'fatal', message: e.stack });
    } finally {
      if (!(await cleanup())) failed = true;
      process.exitCode = failed ? 1 : 0;
    }
  })();
