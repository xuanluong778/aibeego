const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { root, guard, load, uiHashes } = require('./fixture.cjs');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/reports/execution-standardization-2026-12-15/inventory.json')));
const cases = [{
  title: 'Kiểm kê đủ năm luồng; không khẳng định production đã chạy',
  input: { manifest: 'inventory.json' }, expected: { ids: ['ads','autopilot','email','facebook','messaging'], productionVerified: false },
  run() { return { ids: manifest.flows.map(x => x.id).sort(), productionVerified: !manifest.scope.includes('not verified') }; },
}, {
  title: 'Các entry/executor trong kiểm kê tồn tại trong source thật',
  input: { flows: manifest.flows.map(x => x.id) }, expected: { verified: 5 },
  run() {
    for (const f of manifest.flows) {
      assert.ok(fs.readFileSync(path.join(root, f.entry), 'utf8').includes(f.trigger), f.id + ' trigger');
      assert.ok(fs.readFileSync(path.join(root, f.service), 'utf8').includes(f.executor), f.id + ' executor');
      assert.equal(f.priority, 'P0'); assert.ok(f.evidence && f.finding);
    }
    return { verified: manifest.flows.length };
  },
}, {
  title: 'Baseline: outbound bị chặn nếu thiếu approval',
  input: { actions: ['SEND_EMAIL','SEND_ZALO','PUBLISH_FACEBOOK_CONTENT','ENABLE_ADS_CAMPAIGN'], approval: false },
  expected: ['BLOCKED_APPROVAL','BLOCKED_APPROVAL','BLOCKED_APPROVAL','BLOCKED_APPROVAL'],
  run() { const g = guard(); return ['SEND_EMAIL','SEND_ZALO','PUBLISH_FACEBOOK_CONTENT','ENABLE_ADS_CAMPAIGN'].map(action => g.evaluateExecutionGate({ permissionOk:true,integrationOk:true,approvalOk:false,guardrail:g.DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL,action }).result); },
}, {
  title: 'Baseline: khác tổ chức bị chặn trước hành động', input: { permissionOk: false }, expected: 'BLOCKED_PERMISSION',
  run() { const g=guard(); return g.evaluateExecutionGate({permissionOk:false,integrationOk:true,approvalOk:true,guardrail:g.DEFAULT_MARKETING_AUTOPILOT_GUARDRAIL,action:'ACTIVATE_AUTOMATION'}).result; },
}, {
  title: 'Compat email/funnel thực sự không hỗ trợ live', input: { service: 'compat/domain-stubs.ts' }, expected: { blocked: 2 },
  async run() {
    const s=load('apps/api/src/marketing-autopilot/compat/domain-stubs.ts',{'@marketingspa/shared':{}});
    await assert.rejects(new s.EmailMarketingService({}).sendCampaign(), /not available/);
    await assert.rejects(new s.FunnelLifecycleService().publish(), /not available/);
    return { blocked: 2 };
  },
}, {
  title: 'Giữ nguyên 759 file UI và schema so với baseline trước nhiệm vụ', input: { baseline: 'docs/reports/execution-standardization-2026-12-15/baseline-ui-schema.json' }, expected: { uiUnchanged:true, schemaUnchanged:true },
  run() {
    const crypto=require('node:crypto'), baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/reports/execution-standardization-2026-12-15/baseline-ui-schema.json')));
    const expected=Object.fromEntries(Object.entries(baseline).filter(([p])=>p.startsWith('apps/web/')));
    const schema='packages/database/prisma/schema.prisma';
    return {uiUnchanged:JSON.stringify(Object.entries(uiHashes()).sort())===JSON.stringify(Object.entries(expected).sort()),schemaUnchanged:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,schema))).digest('hex')===baseline[schema]};
  },
}];
module.exports=cases;
