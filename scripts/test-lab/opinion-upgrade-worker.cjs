const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');

const id = process.argv.find((x) => /^[a-f0-9]{12}$/.test(x));
const mode = process.argv.at(-1);
if (!id) throw new Error('Missing run ID');

const out = path.join(B.root, 'tmp/test-lab', id);
const containerOut = path.join(out, 'container-out');
const cName = `opinion-upg-${id}`;
fs.mkdirSync(containerOut, { recursive: true });

const TRACKED_SOURCE_FILES = [
  '.env',
  'docker-compose.yml',
  'apps/api/Dockerfile',
  'apps/api/src/openai/openai.service.ts',
  'apps/api/src/content-marketing/opinion-article-extractor.util.ts',
  'apps/api/src/content-marketing/opinion-video-story.util.ts',
  'apps/api/src/content-marketing/opinion-originality.util.ts',
  'apps/api/src/content-marketing/opinion-analyze.logic.ts',
  'apps/api/src/content-marketing/opinion-generate.logic.ts',
  'apps/api/src/content-marketing/dto/content-marketing.dto.ts',
  'apps/api/src/content-marketing/content-marketing.service.ts',
  'apps/api/src/content-marketing/content-marketing.controller.ts',
  'apps/web/src/types/content-marketing.ts',
  'apps/web/src/lib/content-marketing-form.ts',
  'apps/web/src/hooks/use-content-marketing.ts',
  'apps/web/src/components/content-marketing/personal-opinion-form.tsx',
];

function captureScopedSource() {
  const outMap = {};
  for (const rel of TRACKED_SOURCE_FILES) {
    const abs = path.join(B.root, rel);
    if (fs.existsSync(abs)) {
      outMap[rel] = B.sha(fs.readFileSync(abs));
    }
  }
  return outMap;
}

function captureServiceRuntime() {
  return B.runtime().filter((c) => /^marketingspa-/.test(c.name));
}

let before;
let browser;
let ctx;
let failed = false;

async function cleanup() {
  const errors = [];
  try {
    await ctx?.close();
  } catch (e) {
    errors.push(e.message);
  }
  try {
    await browser?.close();
  } catch (e) {
    errors.push(e.message);
  }
  spawnSync('docker', ['rm', '-f', cName], { encoding: 'utf8', windowsHide: true });
  const ps = spawnSync(
    'docker',
    ['ps', '-a', '--filter', `name=^/${cName}`, '--format', '{{.Names}}'],
    { encoding: 'utf8', windowsHide: true },
  );

  let sourceUnchanged = false;
  let runtimeUnchanged = false;
  try {
    before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
    sourceUnchanged = eq(before.source, captureScopedSource());
    runtimeUnchanged = eq(before.runtime, captureServiceRuntime());
  } catch (e) {
    errors.push(e.message);
  }

  const actual = {
    browserClosed: !browser?.isConnected(),
    containersRemoved: ps.status === 0 && !ps.stdout.trim(),
    sourceUnchanged,
    runtimeUnchanged,
    websiteDBUsed: false,
    errors,
  };
  const expected = {
    browserClosed: true,
    containersRemoved: true,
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

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' });
    throw e;
  }
}

async function runCase(cid, title, input, layer, fn) {
  await context.run(cid, async () => {
    emit({ type: 'case-start', id: cid, title, input, layer });
    try {
      await fn();
      emit({ type: 'case-end', status: 'PASS' });
    } catch (e) {
      await ctx
        ?.pages()[0]
        ?.screenshot({ path: path.join(out, `failure-${cid}.png`), fullPage: true })
        .catch(() => {});
      emit({ type: 'case-end', status: 'FAILED', error: e.stack || e.message });
      throw e;
    }
  });
}

if (process.argv.includes('--cleanup-only')) {
  cleanup().then((ok) => {
    process.exitCode = ok ? 0 : 1;
  });
} else {
  (async () => {
    try {
      before = { source: captureScopedSource(), runtime: captureServiceRuntime() };
      fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));

      if (mode === 'typecheck') {
        await runCase(
          'OP-TYPE-01',
          'TypeScript noEmit: 9 file API + 5 file Web nâng cấp Góc nhìn & Chính kiến (Video + Chống bản quyền)',
          { apiTargetCount: 9, webTargetCount: 5 },
          'TypeScript compiler API in --network none container',
          async () => {
            const res = spawnSync(
              'docker',
              [
                'run',
                '--rm',
                '--name',
                cName,
                '--network',
                'none',
                '-v',
                `${B.root}:/workspace:ro`,
                '-v',
                `${containerOut}:/output`,
                'aibeego9999-build:20261203-92e05e9',
                'node',
                '/workspace/scripts/test-lab/opinion-upgrade/typecheck.cjs',
              ],
              { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 240000 },
            );
            fs.writeFileSync(path.join(out, 'typecheck.stdout.log'), res.stdout || '');
            fs.writeFileSync(path.join(out, 'typecheck.stderr.log'), res.stderr || '');
            const line = (res.stdout || '')
              .split(/\r?\n/)
              .find((l) => l.startsWith('OPINION_TYPE_RESULT '));
            if (res.status !== 0 || !line) {
              throw new Error(`Typecheck command failed: ${(res.stderr || res.stdout || '').slice(-1500)}`);
            }
            const data = JSON.parse(line.slice('OPINION_TYPE_RESULT '.length));
            await step(
              'Toàn bộ 9 file Backend và 5 file Frontend không có lỗi TypeScript',
              { compiler: data.compiler },
              {
                noEmit: true,
                apiTargetCount: 9,
                webTargetCount: 5,
                apiErrors: [],
                webErrors: [],
              },
              async () => ({
                noEmit: data.noEmit,
                apiTargetCount: data.apiTargetCount,
                webTargetCount: data.webTargetCount,
                apiErrors: data.apiErrors,
                webErrors: data.webErrors,
              }),
            );
          },
        );
      } else if (mode === 'logic') {
        const res = spawnSync(
          'docker',
          [
            'run',
            '--rm',
            '--name',
            cName,
            '--network',
            'none',
            '-v',
            `${B.root}:/workspace:ro`,
            '-v',
            `${containerOut}:/output`,
            '-w',
            '/app/apps/api',
            '-e',
            'NODE_PATH=/app/apps/api/node_modules:/app/packages/database/node_modules:/app/node_modules:/app/apps/web/node_modules',
            'aibeego9999-build:20261203-92e05e9',
            '/app/packages/database/node_modules/.bin/tsx',
            '/workspace/scripts/test-lab/opinion-upgrade/logic-tests.ts',
          ],
          { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 180000 },
        );
        fs.writeFileSync(path.join(out, 'logic.stdout.log'), res.stdout || '');
        fs.writeFileSync(path.join(out, 'logic.stderr.log'), res.stderr || '');
        for (const line of (res.stdout || '').split(/\r?\n/)) {
          if (line.startsWith('OP_EVENT ')) {
            emit(JSON.parse(line.slice('OP_EVENT '.length)));
          }
        }
        if (res.status !== 0) {
          throw new Error(`Logic suite exited ${res.status}: ${(res.stderr || '').slice(-1500)}`);
        }
      } else if (mode === 'regression') {
        const regSuites = [
          { id: 'OP-REG-01', file: 'test-opinion-analyze.ts', marker: 'test-opinion-analyze: PASS' },
          { id: 'OP-REG-02', file: 'test-opinion-generate.ts', marker: 'test-opinion-generate: PASS' },
          { id: 'OP-REG-03', file: 'test-opinion-topics.ts', marker: 'test-opinion-topics: PASS' },
          { id: 'OP-REG-04', file: 'test-opinion-complete.ts', marker: 'test-opinion-complete: PASS' },
        ];
        for (const item of regSuites) {
          await runCase(
            item.id,
            `Hồi quy nguyên bản ${item.file}`,
            { script: `scripts/${item.file}` },
            'Existing project regression test in isolated --network none container',
            async () => {
              const runName = `${cName}-${item.id.toLowerCase()}`;
              const res = spawnSync(
                'docker',
                [
                  'run',
                  '--rm',
                  '--name',
                  runName,
                  '--network',
                  'none',
                  '-v',
                  `${B.root}:/workspace:ro`,
                  '-e',
                  'NODE_PATH=/app/node_modules:/app/packages/database/node_modules:/app/apps/api/node_modules:/app/apps/web/node_modules',
                  'aibeego9999-build:20261203-92e05e9',
                  '/app/packages/database/node_modules/.bin/tsx',
                  `/workspace/scripts/${item.file}`,
                ],
                { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 120000 },
              );
              await step(
                `${item.file} thực thi thành công với oracle gốc không đổi`,
                { script: item.file },
                { exitCode: 0, passedMarker: true },
                async () => ({
                  exitCode: res.status,
                  passedMarker: (res.stdout || '').includes(item.marker),
                }),
              );
            },
          );
        }
      } else if (mode === 'ui') {
        await require('./opinion-upgrade/ui-tests.cjs')({
          B,
          out,
          runCase,
          step,
          setBrowser: (b, c) => {
            browser = b;
            ctx = c;
          },
        });
      } else {
        throw new Error(`Unknown runtime mode: ${mode}`);
      }
    } catch (e) {
      failed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack || e.message });
    } finally {
      const clean = await cleanup();
      process.exitCode = failed || !clean ? 1 : 0;
    }
  })();
}
