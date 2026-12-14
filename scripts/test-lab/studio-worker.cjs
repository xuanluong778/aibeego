// Stage gates execute real TS source in a separate process; all providers/storage are isolated.
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict');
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
const regression = process.argv[2] === 'studio-final-regression';
const stage = regression ? 'regression' : process.argv[2]?.match(/^studio-stage-(\d{2})$/)?.[1];
const runId = process.argv[3];
if (!stage || !/^[a-f0-9]{12}$/.test(runId || '')) throw new Error('Invalid studio stage/run');
const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'tmp/test-lab', runId);
const owned = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-studio-' + runId + '-'));
let failed = false;
const actualError = (e) => (e instanceof Error ? e.message : String(e));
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
      actual: actual === undefined ? actualError(e) : actual,
      status: 'FAILED',
    });
    throw e;
  }
}
async function main() {
  fs.mkdirSync(output, { recursive: true });
  emit({
    type: 'setup',
    status: 'PASS',
    input: { stage, storage: owned },
    expected: { databaseUsed: false, providerNetwork: false },
    actual: { databaseUsed: false, providerNetwork: false },
  });
  const cases = regression
    ? Array.from({ length: 8 }, (_, i) =>
        require('./studio/stage-' + String(i + 1).padStart(2, '0') + '.cjs'),
      ).flat()
    : require('./studio/stage-' + stage + '.cjs');
  for (let index = 0; index < cases.length; index++) {
    const c = cases[index],
      id = 'CAS' + stage + '-' + String(index + 1).padStart(2, '0');
    await context.run(id, async () => {
      emit({
        type: 'case-start',
        id,
        title: c.title,
        layer: 'Source TS thật; provider fixture, không DB website',
        input: c.input,
      });
      const directory = path.join(owned, id);
      fs.mkdirSync(directory);
      let error;
      try {
        await step(c.title, c.input, c.expected, () =>
          c.run({ directory, step, root }, structuredClone(c.input)),
        );
      } catch (e) {
        failed = true;
        error = e;
      } finally {
        try {
          fs.rmSync(directory, { recursive: true, force: true });
          assert.equal(fs.existsSync(directory), false);
          emit({
            type: 'teardown-case',
            status: 'PASS',
            expected: { fixtureDirectoryExists: false },
            actual: { fixtureDirectoryExists: fs.existsSync(directory) },
          });
        } catch (e) {
          failed = true;
          error ||= e;
          emit({ type: 'teardown-case', status: 'FAILED', actual: actualError(e) });
        }
      }
      emit({
        type: 'case-end',
        status: error ? 'FAILED' : 'PASS',
        error: error ? actualError(error) : undefined,
      });
    });
  }
}
main()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(() => {
    const errors = [];
    try {
      if (!path.resolve(owned).startsWith(path.resolve(os.tmpdir()) + path.sep))
        throw new Error('Invalid owned cleanup path');
      fs.rmSync(owned, { recursive: true, force: true });
      assert.equal(fs.existsSync(owned), false);
    } catch (e) {
      errors.push(actualError(e));
      failed = true;
    }
    emit({
      type: 'cleanup',
      status: errors.length ? 'FAILED' : 'PASS',
      input: { owned },
      expected: { fixtureDirectoryExists: false, databaseUsed: false },
      actual: { fixtureDirectoryExists: fs.existsSync(owned), databaseUsed: false, errors },
    });
    process.exitCode = failed ? 1 : 0;
  });
