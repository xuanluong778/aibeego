const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { context, emit } = require('./events.cjs');
require('../helpers/security-regression-harness.cjs');
const ts = require('typescript');
require.extensions['.ts'] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
const selection = process.argv[2]?.match(/^image-upload-stage-([1-7])(?:-case-([1-9][0-9]*))?$/);
const fixtureGuards = process.argv[2] === 'image-upload-fixture-guards';
const stage = fixtureGuards ? 3 : Number(selection?.[1]);
const selectedCase = selection?.[2] ? Number(selection[2]) : null;
const runId = process.argv[3],
  root = path.resolve(__dirname, '../..');
assert.ok(stage && /^[a-f0-9]{12}$/.test(runId || ''));
const directory = fs.mkdtempSync(path.join(os.tmpdir(), `aibeego-images-${runId}-`));
const cleanups = [];
let failed = false;
(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    input: { directory, stage },
    expected: { websiteWrites: false },
    actual: {
      websiteWrites: false,
      sourceHashes: Object.fromEntries(
        [
          'apps/api/src/common/uploads/image-processing.service.ts',
          'apps/api/src/common/uploads/png-animation.ts',
          'apps/api/src/common/uploads/prepare-image-upload.ts',
          'apps/api/src/common/uploads/plan-storage.ts',
          'apps/api/src/landing-pages/landing-pages.service.ts',
          'apps/api/src/auto-post/auto-post.service.ts',
          'apps/api/src/content-marketing/content-ads-studio/studio.module.ts',
          'apps/api/package.json',
          'pnpm-lock.yaml',
          `scripts/test-lab/image-upload/stage-${stage}.cjs`,
          'scripts/test-lab/image-upload/integration-fixture.cjs',
          ...(fixtureGuards ? ['scripts/test-lab/image-upload/fixture-guards.cjs'] : []),
        ]
          .filter((f) => fs.existsSync(path.join(root, f)))
          .map((f) => [
            f,
            crypto
              .createHash('sha256')
              .update(fs.readFileSync(path.join(root, f)))
              .digest('hex'),
          ]),
      ),
    },
  });
  const cases = require(
    fixtureGuards ? './image-upload/fixture-guards.cjs' : `./image-upload/stage-${stage}.cjs`,
  );
  if (selectedCase) assert.ok(selectedCase <= cases.length, 'Unknown image upload case');
  for (let index = 0; index < cases.length; index++) {
    if (selectedCase && index + 1 !== selectedCase) continue;
    const c = cases[index],
      id = fixtureGuards ? `IMG-FIX-${index + 1}` : `IMG-${stage}-${index + 1}`;
    await context.run(id, async () => {
      emit({ type: 'case-start', id, title: c.title, input: c.input, expected: c.expected });
      let error, actual;
      try {
        actual = await c.run({
          root,
          directory,
          runId,
          addCleanup: (fn) => cleanups.push(fn),
          evidence: (name, value) => {
            assert.ok(/^[a-z0-9.-]+$/i.test(name));
            const dest = path.join(root, 'tmp/image-upload-lab', runId, name);
            fs.writeFileSync(dest, Buffer.isBuffer(value) ? value : JSON.stringify(value, null, 2));
          },
        });
        assert.deepEqual(actual, c.expected);
        emit({ type: 'assertion', status: 'PASS', input: c.input, expected: c.expected, actual });
      } catch (e) {
        failed = true;
        error = e;
        emit({
          type: 'assertion',
          status: 'FAILED',
          input: c.input,
          expected: c.expected,
          actual: actual ?? e.stack,
        });
      }
      emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
    });
  }
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(async () => {
    const errors = [];
    for (const cleanup of cleanups.reverse()) {
      try {
        await cleanup();
      } catch (e) {
        errors.push(e.message);
      }
    }
    try {
      assert.ok(directory.startsWith(path.resolve(os.tmpdir()) + path.sep));
      fs.rmSync(directory, { recursive: true, force: true });
      assert.equal(fs.existsSync(directory), false);
    } catch (e) {
      errors.push(e.message);
    }
    if (errors.length) failed = true;
    emit({
      type: 'cleanup',
      status: errors.length ? 'FAILED' : 'PASS',
      expected: { fixtureExists: false, websiteWrites: false },
      actual: { fixtureExists: fs.existsSync(directory), websiteWrites: false, errors },
    });
    process.exitCode = failed ? 1 : 0;
  });
