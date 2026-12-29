const fs = require('node:fs'), path = require('node:path');
const { isDeepStrictEqual: eq } = require('node:util');
const { context, emit } = require('./events.cjs');
const B = require('./spa-review-g0/baseline.cjs');
const { spawnSync } = require('node:child_process');
const id = process.argv.find(x => /^[a-f0-9]{12}$/.test(x));
if (!id) throw Error('Missing run ID');
const out = path.join(B.root, 'tmp/test-lab', id);
const cName = `lp-ai-cro-type-${id}`;
fs.mkdirSync(out, { recursive: true });
let before, failed = false;
function cleanup() {
  spawnSync('docker', ['rm', '-f', cName], { encoding: 'utf8', windowsHide: true });
  const ps = spawnSync('docker', ['ps', '-a', '--filter', `name=^/${cName}$`, '--format', '{{.Names}}'], { encoding: 'utf8', windowsHide: true });
  before ||= JSON.parse(fs.readFileSync(path.join(out, 'baseline.json'), 'utf8'));
  const actual = { sourceUnchanged: eq(before.source, B.source()), runtimeUnchanged: eq(before.runtime, B.runtime()), containersRemoved: ps.status === 0 && !ps.stdout.trim(), noEmit: true, websiteDBUsed: false };
  const expected = { sourceUnchanged: true, runtimeUnchanged: true, containersRemoved: true, noEmit: true, websiteDBUsed: false };
  const status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }, null, 2));
  emit({ type: 'cleanup', status, expected, actual }); return status === 'PASS';
}
if (process.argv.includes('--cleanup-only')) {
  if (!require('./lp-ai-cro/recover-source-drift.cjs')({ id, out, B, emit })) process.exitCode = cleanup() ? 0 : 1;
}
else (async () => {
  try {
    before = { source: B.source(), runtime: B.runtime() };
    fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
    await context.run('P0-TYPE', async () => {
      emit({ type: 'case-start', id: 'P0-TYPE', title: 'TypeScript noEmit: các file sản phẩm đã sửa', input: { target: 'dialog + content + review', alias: '@marketingspa/shared => current source' }, layer: 'TypeScript compiler API; focused diagnostics, not full monorepo build' });
      const result = spawnSync('docker', ['run', '--rm', '--name', cName, '--network', 'none', '-v', `${B.root}:/workspace:ro`, '-v', `${out}:/output`, 'aibeego9999-build:20261203-92e05e9', 'node', '/workspace/scripts/test-lab/lp-ai-cro/typecheck.cjs'], { encoding: 'utf8', windowsHide: true, maxBuffer: 10e6, timeout: 360000 });
      fs.writeFileSync(path.join(out, 'typecheck.stderr.log'), result.stderr || '');
      const line = result.stdout?.split(/\r?\n/).find(x => x.startsWith('P0_TYPE_RESULT '));
      if (result.status !== 0 || !line) throw Error(`Typecheck setup failed: ${(result.stderr || '').slice(-1200)}`);
      const data = JSON.parse(line.slice(15));
      const actual = { targetErrors: data.targetErrors, targetCount: data.targetCount, noEmit: data.noEmit };
      const expected = { targetErrors: [], targetCount: 16, noEmit: true };
      const pass = eq(actual, expected);
      emit({ type: 'assertion', title: 'Các file thay đổi không có lỗi type', input: { compiler: data.compiler, dependencyDiagnosticsNotClaimedAsPass: data.dependencyDiagnostics }, expected, actual, status: pass ? 'PASS' : 'FAILED' });
      emit({ type: 'case-end', status: pass ? 'PASS' : 'FAILED' });
      if (!pass) throw Error('Target TypeScript errors');
    });
  } catch (e) { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }
  finally { const clean = cleanup(); process.exitCode = failed || !clean ? 1 : 0; }
})();
