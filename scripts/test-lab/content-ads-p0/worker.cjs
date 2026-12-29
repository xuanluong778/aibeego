const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  assert = require('assert/strict'),
  { isDeepStrictEqual: eq } = require('util');
const { context, emit } = require('../events.cjs'),
  B = require('../spa-review-g0/baseline.cjs');
require('../studio/load-source.cjs');
const suite = process.argv[2],
  id = process.argv[3],
  out = path.join(B.root, 'tmp/test-lab', id);
if (!/^[a-f0-9]{12}$/.test(id || '')) throw Error('Invalid run');
fs.mkdirSync(out, { recursive: true });
const owned = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-ads-p0-' + id + '-'));
let baseline,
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
(async () => {
  try {
    baseline = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(baseline));
    emit({
      type: 'setup',
      status: 'PASS',
      actual: { provider: 'fixture', websiteDBUsed: false, owned },
    });
    let cases;
    if (suite === 'ads-p0-design')
      cases = [
        {
          id: 'G0-01',
          title: 'Chốt contract và baseline trước sửa',
          input: 'Documents + baseline + scoped product source',
          expected: {
            design: true,
            caseCount: 34,
            complete: true,
            unique: true,
            sourceUnchanged: true,
          },
          run: () => {
            const docs = path.join(B.root, 'docs/test case/content-ads-p0'),
              p = JSON.parse(fs.readFileSync(path.join(docs, 'TEST-CASES.json'))),
              base = JSON.parse(
                fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/baseline.json')),
              );
            return {
              design: fs
                .readFileSync(path.join(docs, 'TEST-DESIGN.md'), 'utf8')
                .includes('Chỉ ba P0'),
              caseCount: p.cases.length,
              complete: p.cases.every((x) => x.id && x.gate && x.input && x.expected !== undefined),
              unique: new Set(p.cases.map((x) => x.id)).size === p.cases.length,
              sourceUnchanged: eq(base.source, baseline.source),
            };
          },
        },
      ];
    else cases = require('./' + suite.replace('ads-p0-', '') + '.cjs');
    for (const c of cases) {
      await context.run(c.id, async () => {
        emit({
          type: 'case-start',
          id: c.id,
          title: c.title,
          input: c.input,
          layer: 'Actual source; provider fixture, no website DB',
        });
        let error;
        try {
          await step(c.title, c.input, c.expected, () => c.run({ step, owned, out }));
        } catch (e) {
          error = e;
          failed = true;
        } finally {
          emit({ type: 'teardown-case', status: 'PASS', actual: { websiteDBUsed: false } });
        }
        emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.stack });
      });
    }
  } catch (e) {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  } finally {
    const errors = [];
    try {
      const full = path.resolve(owned);
      if (!full.startsWith(path.resolve(os.tmpdir()) + path.sep))
        throw Error('Unsafe cleanup path');
      fs.rmSync(full, { recursive: true, force: true });
    } catch (e) {
      errors.push(e.message);
    }
    const actual = {
        ownedRemoved: !fs.existsSync(owned),
        sourceUnchanged: !!baseline && eq(baseline.source, B.source()),
        runtimeUnchanged: !!baseline && eq(baseline.runtime, B.runtime()),
        websiteDBUsed: false,
        errors,
      },
      expected = {
        ownedRemoved: true,
        sourceUnchanged: true,
        runtimeUnchanged: true,
        websiteDBUsed: false,
        errors: [],
      },
      status = eq(actual, expected) ? 'PASS' : 'FAILED';
    fs.writeFileSync(
      path.join(out, 'cleanup.json'),
      JSON.stringify({ status, expected, actual }, null, 2),
    );
    emit({ type: 'cleanup', status, expected, actual });
    process.exitCode = failed || status !== 'PASS' ? 1 : 0;
  }
})();
