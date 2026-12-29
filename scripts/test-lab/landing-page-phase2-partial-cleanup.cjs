const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { emit } = require('./events.cjs');
module.exports = function partialCleanup() {
  if (!process.argv.includes('--cleanup-only')) return false;
  const id = process.argv.find(arg => /^[a-f0-9]{12}$/.test(arg));
  const root = path.resolve(__dirname, '../..');
  const out = path.join(root, 'tmp/test-lab', id);
  if (fs.existsSync(path.join(out, 'website-baseline.json'))) return false;
  const actual = { containers: 'UNKNOWN', buildDirectory: true, jobBaselineUnchanged: false, baselineSource: 'NOT_CAPTURED', errors: [] };
  try {
    const proof = JSON.parse(fs.readFileSync(path.join(root, 'docs/test case/landing-page-builder-phase-2-hardening/execution-20261221/G04-PARTIAL-SETUP-RECOVERY.json'), 'utf8'));
    assert.equal(proof.id, id);
    const report = JSON.parse(fs.readFileSync(path.join(root, 'tmp/test-lab-phase2', id + '.json'), 'utf8'));
    assert.equal(report.events.filter(e => e.type === 'case-start' || e.type === 'setup' && e.status === 'PASS').length, 0);
    assert(report.events.some(e => e.type === 'error' && String(e.actual).includes('readWebsiteBaseline') && String(e.actual).includes('dockerDesktopLinuxEngine')));
    const prior = JSON.parse(fs.readFileSync(path.join(root, 'tmp/test-lab-phase2', proof.previousCleanRun + '.json'), 'utf8'));
    assert.equal(prior.status, 'PASS'); assert.equal(prior.cleanup, 'PASS');
    assert(new Date(prior.finishedAt) < new Date(report.startedAt));
    const expectedBaseline = JSON.parse(fs.readFileSync(path.join(root, 'tmp/test-lab', proof.previousCleanRun, 'website-baseline.json'), 'utf8'));
    assert.deepEqual(expectedBaseline, proof.before);
    const docker = args => execFileSync('docker', args, { encoding: 'utf8', windowsHide: true }).trim();
    actual.containers = docker(['ps','-aq','--filter','label=aibeego.landing-page-ui=' + id]);
    assert.equal(actual.containers, '', 'Unexpected owned container after setup failed before Docker build');
    const after = docker(['ps','--filter','label=com.docker.compose.project=aibeego','--format','{{.ID}} {{.Names}} {{.Image}} {{.State}}']).split(/\r?\n/).filter(Boolean).sort();
    assert.deepEqual(after, expectedBaseline, 'Last verified job baseline changed');
    actual.jobBaselineUnchanged = true;
    actual.baselineSource = proof.previousCleanRun + '/website-baseline.json (verified job baseline; this run never captured a start snapshot)';
    const build = path.resolve(out, 'ui-build');
    assert.equal(path.dirname(build), out);
    assert(out.startsWith(path.join(root, 'tmp/test-lab') + path.sep));
    if (fs.existsSync(build)) { assert.deepEqual(fs.readdirSync(build), []); fs.rmdirSync(build); }
    actual.buildDirectory = fs.existsSync(build);
  } catch (e) { actual.errors.push(e.message); }
  const clean = actual.containers === '' && !actual.buildDirectory && actual.jobBaselineUnchanged && !actual.errors.length;
  emit({ type:'cleanup', status:clean?'PASS':'FAILED', expected:{containers:'',buildDirectory:false,jobBaselineUnchanged:true,errors:[]}, actual });
  process.exitCode = clean ? 0 : 1;
  return true;
};
