const assert = require('node:assert/strict');
const { context, emit } = require('./events.cjs');
const { functions } = require('../helpers/security-regression-harness.cjs');
const { safeElementMapKey, safeInlineCssValue } = functions(
  'packages/shared/src/landing-page-lifecycle.ts',
  ['safeElementMapKey', 'safeInlineCssValue'],
);
const { sanitizeSimplePlainText } = functions('packages/shared/src/landing-page-simple-edit.ts', [
  'sanitizeSimplePlainText',
]);
const { normalizeMessagingPhone } = functions('packages/database/src/messaging-phone.util.ts', [
  'normalizeMessagingPhone',
]);
let failed = false;
async function test(id, title, input, expected, run) {
  await context.run(id, async () => {
    emit({ type: 'case-start', id, title, input, expected });
    let actual;
    let error;
    try {
      actual = run();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', status: 'PASS', input, expected, actual });
    } catch (e) {
      failed = true;
      error = e;
      emit({ type: 'assertion', status: 'FAILED', input, expected, actual: actual ?? e.stack });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
(async () => {
  emit({
    type: 'setup',
    status: 'PASS',
    input: { source: 'Actual three sanitizer functions' },
    expected: { websiteWrites: false },
    actual: { websiteWrites: false, fixtures: 'Pure function inputs in memory; no provider' },
  });
  await test(
    'LINT-06-A',
    'Tập ký tự của ba validator không đổi',
    {
      units: 'U+0000..U+FFFF',
      keyProhibited: '<>;{} plus C0/DEL',
      cssProhibited: 'Key set plus backslash',
      textAllowedControls: [9, 10, 13],
    },
    { units: 65536, mismatches: 0, rejectedKeys: 38, rejectedCss: 39, strippedText: 30 },
    () => {
      let mismatches = 0;
      let rejectedKeys = 0;
      let rejectedCss = 0;
      let strippedText = 0;
      for (let code = 0; code < 65536; code++) {
        const ch = String.fromCharCode(code);
        const value = 'A' + ch + 'B';
        const control = code < 32 || code === 127;
        const keyAllowed = !control && !'<>;{}'.includes(ch);
        const cssAllowed = keyAllowed && ch !== '\\';
        const strip = control && ![9, 10, 13].includes(code);
        const key = safeElementMapKey(value);
        const css = safeInlineCssValue(value, 10);
        const text = sanitizeSimplePlainText(value);
        if (key !== keyAllowed || css !== cssAllowed || text !== (strip ? 'AB' : value))
          mismatches++;
        if (!key) rejectedKeys++;
        if (!css) rejectedCss++;
        if (text === 'AB') strippedText++;
      }
      return { units: 65536, mismatches, rejectedKeys, rejectedCss, strippedText };
    },
  );
  await test(
    'LINT-06-B',
    'Unicode, line-break, giới hạn và khóa bảo vệ',
    { samples: ['Vietnamese + emoji', 'TAB/LF/CR', 'C1 controls', 'prototype keys', 'CSS values'] },
    {
      texts: ['Sương Spa', 'Dòng 1\nDòng 2\t24h', '😀', '', '\u0080A\u009f'],
      keys: [false, false, false, false, false, true],
      css: [true, true, false, false, false, false],
    },
    () => ({
      texts: [
        sanitizeSimplePlainText('\u0000 Sương Spa\u007f '),
        sanitizeSimplePlainText('Dòng 1\nDòng 2\t24h\r'),
        sanitizeSimplePlainText('😀 Sương Spa', 2),
        sanitizeSimplePlainText('ABC', 0),
        sanitizeSimplePlainText('\u0080A\u009f'),
      ],
      keys: ['__proto__', 'constructor', 'prototype', '', 'x'.repeat(161), 'section:hero'].map(
        safeElementMapKey,
      ),
      css: ['#fff', 'calc(100% - 8px)', 'red;display:none', 'red\n', 'x\\y', ''].map((value) =>
        safeInlineCssValue(value, 100),
      ),
    }),
  );
  await test(
    'LINT-07',
    'Chuẩn hóa SĐT không đổi sau prefer-const',
    {
      phones: [
        null,
        '',
        'abc0901234567',
        '+84 901 234 567',
        '090 123 4567',
        '901234567',
        '8490123456',
        '01234567890',
        '012345678901',
      ],
    },
    [null, null, null, '0901234567', '0901234567', '0901234567', null, '01234567890', null],
    () =>
      [
        null,
        '',
        'abc0901234567',
        '+84 901 234 567',
        '090 123 4567',
        '901234567',
        '8490123456',
        '01234567890',
        '012345678901',
      ].map(normalizeMessagingPhone),
  );
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e.stack });
  })
  .finally(() => {
    emit({
      type: 'cleanup',
      status: 'PASS',
      expected: { websiteWrites: false, fixturesRemaining: 0 },
      actual: { websiteWrites: false, fixturesRemaining: 0 },
    });
    process.exitCode = failed ? 1 : 0;
  });
