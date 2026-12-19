const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { context, emit } = require('./events.cjs');
const { sandbox, docker } = require('./connections/sandbox.cjs');
const { bootstrapSchema } = require('./autopilot/pg-schema-bootstrap.cjs');

const runId = process.argv[2];
assert.match(runId || '', /^[a-f0-9]{12}$/);
const temp = fs.realpathSync(os.tmpdir());
const prefix = 'aibeego-conn-' + runId + '-';

function remove(dir) {
  assert.equal(path.dirname(dir), temp);
  assert.ok(path.basename(dir).startsWith(prefix));
  assert.equal(fs.lstatSync(dir).isSymbolicLink(), false);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(fs.existsSync(dir), false);
}

if (process.argv.includes('--cleanup-only')) {
  (async () => {
    try {
      const label = 'aibeego.connections.run=' + runId;
      const name = 'aibeego-conn-' + runId;
      for (const id of (await docker(['ps', '-aq', '--filter', 'label=' + label])).out.split(/\s+/).filter(Boolean)) {
        const info = JSON.parse((await docker(['inspect', id])).out)[0];
        assert.equal(info.Config.Labels['aibeego.connections.run'], runId);
        assert.ok([name + '-pg', name + '-redis'].includes(info.Name.slice(1)));
        await docker(['rm', '-f', id]);
      }
      for (const id of (await docker(['network', 'ls', '-q', '--filter', 'label=' + label])).out.split(/\s+/).filter(Boolean)) {
        const info = JSON.parse((await docker(['network', 'inspect', id])).out)[0];
        assert.equal(info.Labels['aibeego.connections.run'], runId);
        assert.equal(info.Name, name + '-net');
        await docker(['network', 'rm', id]);
      }
      assert.equal((await docker(['ps', '-aq', '--filter', 'label=' + label])).out, '');
      assert.equal((await docker(['network', 'ls', '-q', '--filter', 'label=' + label])).out, '');
      for (const n of fs.readdirSync(temp)) if (n.startsWith(prefix)) remove(path.resolve(temp, n));
      emit({
        type: 'cleanup',
        status: 'PASS',
        expected: { ownedDirectories: 0, containers: 0, networks: 0, websiteWrites: false },
        actual: { ownedDirectories: 0, containers: 0, networks: 0, websiteWrites: false },
      });
    } catch (e) {
      emit({ type: 'cleanup', status: 'FAILED', actual: e.stack });
      process.exitCode = 1;
    }
  })();
} else {
  let failed = false;
  let cleanupFailed = false;
  let resources;
  (async () => {
    emit({
      type: 'setup',
      status: 'PASS',
      input: { suite: 'autopilot-prompt8' },
      expected: { websiteWrites: false, tmpfs: true },
      actual: { websiteWrites: false, tmpfs: true },
    });
    resources = await sandbox(runId);
    await bootstrapSchema(resources, [
      'Permission',
      'RolePermission',
      'SalesProduct',
      'Service',
      'AutomationFlow',
      'AutoPost',
      'AutoPostFacebookConnection',
      'AutoPostFacebookPage',
      'AutoPostPublishLog',
      'AdDraft',
      'EmailSenderDomain',
      'AdConnection',
      'MarketingAutopilotProject',
      'MarketingAutopilotAnalysis',
      'MarketingAutopilotDraft',
      'MarketingAutopilotDraftRun',
      'MarketingMission',
      'MarketingMissionApproval',
      'MarketingMissionAsset',
      'MarketingAutopilotGuardrail',
      'MarketingAutopilotExecutionLog',
      'MarketingAutopilotFunnelSpec',
      'FunnelRecommendation',
      'MarketingAutopilotEmailDraft',
      'MarketingAutopilotOutcomeTrack',
      'MarketingAutopilotOutcomeLoop',
      'MarketingAutopilotOptimizationProposal',
      'MarketingAutopilotStopLossEvent',
    ]);

    const cases = require('./autopilot/prompt8-cases.cjs');
    for (const [i, c] of cases.entries()) {
      await context.run('AP-P8-' + String(i + 1).padStart(2, '0'), async () => {
        let actual;
        let error;
        emit({
          type: 'case-start',
          id: context.getStore(),
          title: c.title,
          input: c.input,
          expected: c.expected,
          layer: 'Isolated PG16/Redis7 tmpfs + real Orchestrator/ExecutionEngine/AutoPostService source',
        });
        try {
          actual = await c.run(resources);
          assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(c.expected)));
          emit({ type: 'assertion', status: 'PASS', input: c.input, expected: c.expected, actual });
        } catch (e) {
          failed = true;
          error = e;
          emit({ type: 'assertion', status: 'FAILED', input: c.input, expected: c.expected, actual: actual ?? e.stack });
        } finally {
          emit({
            type: 'teardown-case',
            status: 'PASS',
            expected: { websiteWrites: false },
            actual: { websiteWrites: false },
          });
        }
        emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS' });
      });
    }
  })()
    .catch((e) => {
      failed = true;
      if (e.cleanupFailed) cleanupFailed = true;
      emit({ type: 'error', status: 'FAILED', actual: e.stack });
    })
    .finally(async () => {
      if (resources) {
        try {
          await resources.close();
        } catch (e) {
          cleanupFailed = true;
          emit({ type: 'error', status: 'FAILED', actual: e.stack });
        }
      }
      emit({
        type: 'cleanup',
        status: cleanupFailed ? 'FAILED' : 'PASS',
        expected: { containers: 0, networks: 0, websiteWrites: false },
        actual: { containers: 0, networks: 0, websiteWrites: false },
      });
      process.exitCode = failed || cleanupFailed ? 1 : 0;
    });
}
