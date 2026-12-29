const fs = require('fs'),
  path = require('path'),
  Module = require('module'),
  assert = require('assert/strict');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  const p = request.startsWith('.')
    ? path.resolve(path.dirname(parent.filename), request)
    : request;
  const needle = '/workspace/apps/api/src/content-marketing/content-ads-studio/';
  if (p.startsWith(needle) && p.endsWith('.ts'))
    return '/app/dist/content-marketing/content-ads-studio/' + p.slice(needle.length, -3) + '.js';
  return resolve.call(this, request, parent, ...rest);
};
const { context, emit } = require('../events.cjs');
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
(async () => {
  for (const c of [...['scope','context','rewrite'].flatMap(x=>require('../content-ads-p0/'+x+'.cjs')),...['ai','rules'].flatMap(x=>require('./'+x+'.cjs'))]) {
    await context.run(c.id, async () => {
      emit({
        type: 'case-start',
        id: c.id,
        title: c.title,
        input: c.input,
        layer: 'Compiled candidate API modules, provider fixture, network none, no DB',
      });
      let error;
      try {
        await step(c.title, c.input, c.expected, () => c.run({ step, owned: '/tmp', out: '/out' }));
      } catch (e) {
        failed = true;
        error = e;
      }
      emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.stack });
    });
  }
  process.exitCode = failed ? 1 : 0;
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
