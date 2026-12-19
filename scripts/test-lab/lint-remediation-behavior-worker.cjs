const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const crypto = require('node:crypto'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { context, emit } = require('./events.cjs');
const harness = require('../helpers/security-regression-harness.cjs');
const { ts } = harness;
const root = path.resolve(__dirname, '../..'), id = process.argv[3];
assert.equal(process.argv[2], 'lint-remediation-behavior');
assert.match(id || '', /^[a-f0-9]{12}$/);
const out = path.join(root, 'tmp/test-lab', id);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'aibeego-lint-behavior-' + id + '-'));
const processes = [];
let failed = false;
class BadRequestException extends Error { constructor(value) { super(typeof value === 'string' ? value : value.message); this.response = value; } }
async function check(n, title, input, expected, fn) {
  await context.run('LINT-BEHAVIOR-' + String(n).padStart(2, '0'), async () => {
    emit({ type: 'case-start', id: context.getStore(), title, input, expected, layer: 'Current source; DB/provider fixture, no website calls' });
    let actual, error;
    try { actual = await fn(); assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected); emit({ type: 'assertion', status: 'PASS', input, expected, actual }); }
    catch (e) { failed = true; error = e; emit({ type: 'assertion', status: 'FAILED', input, expected, actual: actual ?? e.stack }); }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}
const preferencesMethod = () => harness.methods('apps/api/src/seo-settings/seo-settings.service.ts', ['updatePreferences'], { BadRequestException }).updatePreferences;
function spawnFixture(...args) {
  const child = spawn(...args);
  const record = { child, closed: false };
  record.completion = new Promise((resolve) => child.once('close', () => { record.closed = true; resolve(); }));
  processes.push(record);
  return child;
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  emit({ type: 'setup', status: 'PASS', expected: { websiteWrites: false, realProviderCalls: 0 }, actual: { websiteWrites: false, realProviderCalls: 0, fixture } });
  const controls = String.fromCharCode(...Array.from({ length: 32 }, (_, i) => i));
  const names = ['', 'folder/photo.png', 'folder\\photo.png', 'a' + controls + 'b', 'Ảnh 🌿.png', 'x'.repeat(201), 'a\u007fb', 'x'.repeat(199) + '😀'];
  const expectedNames = ['', 'folder_photo.png', 'folder_photo.png', 'a' + '_'.repeat(32) + 'b', 'Ảnh 🌿.png', 'x'.repeat(200), 'a\u007fb', 'x'.repeat(199) + '\ud83d'];
  await check(1, 'Tên file giữ charset contract và giới hạn 200 UTF-16 unit', { names, controlRange: 'U+0000..U+001F' }, { names: expectedNames }, () => {
    const { sanitizeStudioFilename } = harness.functions('apps/api/src/content-marketing/content-ads-studio/studio.filename.ts', ['sanitizeStudioFilename']);
    return { names: names.map((s) => sanitizeStudioFilename(s)) };
  });
  const saved = { userId: 'fixture-user', emailNotifyEnabled: true, emailNotifyAddress: 'qa@example.invalid', emailNotifyDelaySeconds: 120, systemSettingsJson: { theme: 'dark' }, searchConsoleJson: { property: 'fixture' }, wpPluginConfigJson: { pairedSites: [{ id: 'fixture-site', privateValue: 'fixture-only' }] } };
  const publicPreferences = { userId: 'fixture-user', emailNotifyEnabled: true, emailNotifyAddress: 'qa@example.invalid', emailNotifyDelaySeconds: 120, systemSettingsJson: { theme: 'dark' }, searchConsoleJson: { property: 'fixture' } };
  await check(2, 'Preferences loại hoàn toàn cấu hình plugin nội bộ, không đổi bản ghi DB fixture', { userId: 'fixture-user', dto: {} }, { result: publicPreferences, sourceUnchanged: true, privateKeyAbsent: true }, async () => {
    const record = structuredClone(saved), before = JSON.stringify(record);
    const result = await preferencesMethod().call({ prisma: { seoUserSetting: { findUnique: async () => record, upsert: async () => record } } }, 'fixture-user', {});
    return { result, sourceUnchanged: JSON.stringify(record) === before, privateKeyAbsent: !Object.hasOwn(result, 'wpPluginConfigJson') };
  });
  await check(3, 'Preferences tiếp tục từ chối ghi cấu hình plugin qua DTO thường', { dto: { wpPluginConfigJson: { arbitrary: 'fixture' } } }, { rejected: true, upsertCalls: 0 }, async () => {
    let upsertCalls = 0, rejected = false;
    try { await preferencesMethod().call({ prisma: { seoUserSetting: { findUnique: async () => structuredClone(saved), upsert: async () => { upsertCalls++; } } } }, 'fixture-user', { wpPluginConfigJson: { arbitrary: 'fixture' } }); }
    catch (e) { rejected = e instanceof BadRequestException && e.message.includes('luồng xác minh/ghép nối'); }
    return { rejected, upsertCalls };
  });
  await check(4, 'Media Promise giữ success, nonzero, timeout và thiếu binary', { childPrograms: ['stdout/stderr', 'exit 7', 'wait until killed', 'missing fixture executable'] }, { success: { stdout: 'ok', stderr: 'note' }, failed: 'Không giải mã được tệp media.', timeout: 'Quá thời gian xử lý media', missing: 'Chưa cài ffmpeg/ffprobe hoặc không chạy được bộ giải mã.', liveChildren: 0 }, async () => {
    const { mediaCommand } = harness.functions('apps/api/src/content-marketing/content-ads-studio/studio.video.ts', ['mediaCommand'], { spawn: spawnFixture });
    const success = await mediaCommand(process.execPath, ['-e', "process.stdout.write('ok');process.stderr.write('note')"]);
    async function error(binary, args, limit) { try { await mediaCommand(binary, args, limit); return 'UNEXPECTED_SUCCESS'; } catch (e) { return e.message; } }
    const bad = await error(process.execPath, ['-e', 'process.exit(7)'], 5000);
    const timeout = await error(process.execPath, ['-e', 'setInterval(()=>{},1000)'], 100);
    const missing = await error(path.join(fixture, 'missing-codec.exe'), [], 5000);
    await Promise.all(processes.map((p) => p.completion));
    return { success, failed: bad, timeout, missing, liveChildren: processes.filter((p) => !p.closed).length };
  });
  await check(5, 'Báo cáo Ads chưa hỗ trợ vẫn fail-closed, không ghi/gửi', { enabledReports: [false, true], dateFrom: '2026-01-01', dateTo: '2026-01-31' }, { results: ['Chưa cấu hình Gmail báo cáo hoặc chưa bật gửi email', 'ADS_EMAIL_REPORT_UNSUPPORTED'], writes: 0, sends: 0 }, async () => {
    const method = harness.methods('apps/api/src/ai-ads-manager/ai-ads-manager.service.ts', ['sendReport'], { BadRequestException }).sendReport;
    let writes = 0, sends = 0; const results = [];
    for (const enabled of [false, true]) {
      const self = { prisma: { adEmailReport: { findFirst: async () => enabled ? { id: 'fixture-report' } : null, update: async () => { writes++; } } }, send: () => { sends++; } };
      try { await method.call(self, { id: 'fixture-user', organizationId: 'fixture-org' }, '2026-01-01', '2026-01-31'); results.push('UNEXPECTED_SUCCESS'); }
      catch (e) { results.push(e.response?.code || e.message); }
    }
    return { results, writes, sends };
  });
  await check(6, '600 file format giữ cấu trúc thực thi; Web chỉ CRLF→LF', { contract: 'tmp/lint-remediation/format-contract.json', backendManualChangesValidatedSeparately: true }, { files: 600, semanticDifferences: [], webChangesBeyondLf: [] }, () => {
    const folder = path.join(root, 'tmp/lint-remediation');
    const contract = JSON.parse(fs.readFileSync(path.join(folder, 'format-contract.json')));
    const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
    assert.equal(sha(fs.readFileSync(path.join(folder, 'prepare.cjs'))), contract.scriptSha256);
    const { semantic } = harness.functions('tmp/lint-remediation/prepare.cjs', ['semantic'], { ts, sha });
    const ledger = JSON.parse(fs.readFileSync(path.join(folder, 'format-manifest.json')));
    const semanticDifferences = [], webChangesBeyondLf = [];
    for (const item of ledger.targets) {
      const old = fs.readFileSync(path.join(folder, 'before', item.file), 'utf8');
      const manualBefore = path.join(folder, 'before-manual', item.file);
      const current = fs.readFileSync(item.project !== 'web' && fs.existsSync(manualBefore) ? manualBefore : path.join(root, item.file), 'utf8');
      if (semantic(old, item.file) !== semantic(current, item.file)) semanticDifferences.push(item.file);
      if (item.project === 'web' && old.replaceAll('\r\n', '\n') !== current) webChangesBeyondLf.push(item.file);
    }
    return { files: ledger.targets.length, semanticDifferences, webChangesBeyondLf };
  });
})().catch((e) => { failed = true; emit({ type: 'error', status: 'FAILED', actual: e.stack }); }).finally(async () => {
  const errors = [];
  for (const record of processes) if (!record.closed) record.child.kill('SIGKILL');
  let timer;
  try {
    await Promise.race([Promise.all(processes.map((p) => p.completion)), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Owned child not closed')), 5000); })]);
    assert.equal(processes.filter((p) => !p.closed).length, 0);
    assert.equal(path.dirname(fixture), fs.realpathSync(os.tmpdir()));
    assert.ok(path.basename(fixture).startsWith('aibeego-lint-behavior-' + id + '-'));
    fs.rmSync(fixture, { recursive: true, force: true }); assert.equal(fs.existsSync(fixture), false);
  } catch (e) { errors.push(e.message); }
  finally { clearTimeout(timer); }
  emit({ type: 'cleanup', status: errors.length ? 'FAILED' : 'PASS', expected: { fixtureExists: false, liveChildren: 0, websiteWrites: false }, actual: { fixtureExists: fs.existsSync(fixture), liveChildren: processes.filter((p) => !p.closed).length, websiteWrites: false, errors } });
  process.exitCode = failed || errors.length ? 1 : 0;
});
