const path = require('node:path');
const { emit } = require('./events.cjs');

/**
 * Custom node:test reporter for Phase 1 `LPB1-...` contract tests inside isolated Docker container.
 */
module.exports = async function* landingPagePhase1Reporter(source) {
  let seq = 0;
  for await (const event of source) {
    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    const d = event.data || {};
    if (d.details?.type === 'suite' || d.skip || d.todo) continue;
    seq += 1;
    const name = String(d.name || `LPB1-CONTRACT-${String(seq).padStart(2, '0')}`);
    const idMatch = /^(LPB1-[A-Za-z0-9._-]+)(?:\s*:\s*|\s+)(.*)$/.exec(name);
    const caseId = idMatch ? idMatch[1].replace(/[^A-Za-z0-9_-]/g, '-') : `LPB1-C${seq}`;
    const title = idMatch ? idMatch[2] || name : name;
    const file = d.file ? path.basename(d.file) : 'unknown';
    const ok = event.type === 'test:pass';
    const errMsg = d.details?.error ? String(d.details.error.message || d.details.error) : null;
    const errDetail = d.details?.error?.cause?.message || errMsg;

    emit({
      type: 'case-start',
      caseId,
      id: caseId,
      title,
      layer: 'Pure TypeScript contract & validation (isolated --network none)',
      input: { suiteFile: file, network: 'none' },
      expected: { assertionsPass: true },
    });

    emit({
      type: 'assertion',
      caseId,
      title,
      input: { suiteFile: file },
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
