const path = require('node:path');
const { emit } = require('./events.cjs');

/**
 * Custom node:test reporter used inside `landing-page-unit` container.
 * Emits Test Lab LAB_EVENT lines only for executed non-skipped, non-todo unit test cases
 * (`LPxx-Syy-TCzzz`), while ignoring skipped api/e2e stubs and todo entries.
 */
module.exports = async function* landingPageUnitReporter(source) {
  const logsByCase = new Map();

  for await (const event of source) {
    if (event.type === 'test:stdout') {
      const msg = String(event.data?.message || '').trim();
      const m = /^(LP\d{2}-S\d{2}-TC\d{3})/.exec(msg);
      if (m) {
        const list = logsByCase.get(m[1]) || [];
        list.push(msg);
        logsByCase.set(m[1], list);
      }
      continue;
    }

    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    const d = event.data || {};
    if (d.details?.type === 'suite' || d.skip || d.todo) continue;

    const name = String(d.name || '');
    const idMatch = /^(LP\d{2}-S\d{2}-TC\d{3})\s+(\[P\d\]\s+)?(.*)$/.exec(name);
    if (!idMatch) continue;

    const caseId = idMatch[1];
    const title = (idMatch[2] || '') + idMatch[3];
    const file = d.file ? path.basename(d.file) : 'unknown';
    const ok = event.type === 'test:pass';
    const errMsg = d.details?.error ? String(d.details.error.message || d.details.error) : null;
    const errDetail = d.details?.error?.cause?.message || errMsg;

    emit({
      type: 'case-start',
      caseId,
      id: caseId,
      title,
      layer: 'Pure TypeScript unit logic (isolated --network none)',
      input: { suiteFile: file, network: 'none' },
      expected: { assertionsPass: true },
    });

    emit({
      type: 'assertion',
      caseId,
      title,
      input: { suiteFile: file, trace: (logsByCase.get(caseId) || []).slice(-6) },
      expected: { pass: true },
      actual: ok
        ? { pass: true, durationMs: d.details?.duration_ms ?? 0 }
        : { pass: false, durationMs: d.details?.duration_ms ?? 0, error: errDetail || errMsg },
      status: ok ? 'PASS' : 'FAILED',
    });

    emit({
      type: 'case-end',
      caseId,
      status: ok ? 'PASS' : 'FAILED',
      error: ok ? undefined : errDetail || errMsg || 'Assertion failed',
    });
  }
};
