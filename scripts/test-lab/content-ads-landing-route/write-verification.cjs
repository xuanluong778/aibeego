const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { isDeepStrictEqual: eq } = require('util');
const B = require('../spa-review-g0/baseline.cjs');
const task = path.join(B.root, 'tmp/content-ads-landing-route-20261229');
const docs = path.join(B.root, 'docs/test case/content-ads-landing-route');
const read = f => JSON.parse(fs.readFileSync(path.join(task, f), 'utf8'));
(async () => {
  const initial = read('baseline.json'), baseline = read('release-baseline.json');
  const accepted = read('accepted.json'), candidate = read('web-candidate.json'), apiCandidate=read('api-candidate.json'), apiProof=read('api-artifact-proof.json');
  const provenance = read('context-provenance.json'), current = B.source(), runtime = B.runtime();
  const changed = [...new Set([...Object.keys(initial.source), ...Object.keys(current)])]
    .filter(f => initial.source[f] !== current[f]);
  assert.deepEqual([...changed].sort(), [...provenance.overlaid].sort());
  const protectedContainers = baseline.runtime.filter(c => !['marketingspa-web','marketingspa-api'].includes(c.name));
  assert(protectedContainers.every(c => runtime.some(n => eq(c, n))));
  assert.equal(runtime.length, baseline.runtime.length);
  const web = runtime.find(c => c.name === 'marketingspa-web');
  assert.equal(web.image, candidate.id);
  assert.equal(web.envDigest, baseline.runtime.find(c => c.name === 'marketingspa-web').envDigest);
  const apiLive=runtime.find(c=>c.name==='marketingspa-api');assert.equal(apiLive.image,apiCandidate.id);assert.equal(apiLive.envDigest,baseline.runtime.find(c=>c.name==='marketingspa-api').envDigest);assert(eq(require('./api-overlay.cjs').hashes('marketingspa-api',true),read('api-dist-candidate.json')),'Live API dist differs from candidate');
  const beforeApi=read('api-dist-before.json'),afterApi=read('api-dist-candidate.json');assert.equal(beforeApi['content-marketing/content-ads-studio/studio.rewrite-verification.js'],afterApi['content-marketing/content-ads-studio/studio.rewrite-verification.js']);
  const version = await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then(r => r.json());
  assert.equal(version.buildId, candidate.buildId);
  const ids = { ...accepted.gates, 'ads-landing-build': accepted.build,
    'ads-landing-candidate': accepted.candidate, 'ads-landing-local': accepted.local, 'ads-landing-artifact': accepted.artifact, 'ads-landing-local-artifact':accepted.localArtifact };
  const gates = {};
  let measurements;
  for (const [suite, id] of Object.entries(ids)) {
    const r = JSON.parse(fs.readFileSync(path.join(B.root, 'tmp/test-lab-content-ads-landing-route', id + '.json')));
    const cleanupPath = 'tmp/test-lab/' + id + '/cleanup.json';
    const cleanup = JSON.parse(fs.readFileSync(path.join(B.root, cleanupPath)));
    assert.equal(r.status, 'PASS'); assert.equal(r.cleanup, 'PASS'); assert.equal(cleanup.status, 'PASS');
    assert.equal(r.suite, suite);
    const cases = r.events.filter(e => e.type === 'case-end');
    assert.equal(cases.length, r.expectedCount); assert(cases.every(e => e.status === 'PASS'));
    gates[suite] = { id, cases: cases.length, assertions: r.events.filter(e => e.type === 'assertion').length,
      test: 'PASS', cleanup: 'PASS', cleanupPath };
    if (suite === 'ads-landing-local') measurements = r.events.filter(e => e.type === 'measurement');
  }
  for (const [file, hash] of Object.entries(read('frozen-source.json')))
    assert.equal(B.sha(fs.readFileSync(path.join(task, 'context', file))), hash);
  const logs = ['build-web.out.log','build-api.out.log'];
  const idsBuilt = logs.flatMap(f => [...fs.readFileSync(path.join(task, f), 'utf8')
    .matchAll(/Running in ([a-f0-9]+)/g)].map(m => m[1]));
  const existing = B.docker(['ps', '-a', '--format', '{{.ID}}']).split(/\s+/);
  assert.deepEqual(idsBuilt.filter(id => existing.some(x => x.startsWith(id) || id.startsWith(x))), []);
  const verification = { at: new Date().toISOString(), status: 'PASS', candidate, apiCandidate, apiProof, gates, measurements,
    source: { changed, outsideScopeUnchanged: true, protectedContextFiles: provenance.protectedContextFiles,
      excludedWorkspaceEdits: provenance.excludedWorkspaceEdits },
    runtime: { protectedContainers: protectedContainers.length, apiEnvironmentUnchanged: true, apiOnlyStudioOverlay: true, protectedApiDistFiles: apiProof.protectedFiles, apiRewriteVerifierUnchanged: true, webEnvUnchanged: true,
      oauthAndAppReviewUnchanged: true, databaseWrites: false, databaseRestore: false },
    cleanup: { status: 'PASS', ownedBuildContainersRemaining: [], inspectedBuildContainers: idsBuilt.length },
    limitations: ['UI uses actual source/Next with isolated auth/API/provider/storage fixtures.',
      'API artifact cases run compiled modules from the candidate/live image in network-none containers with provider fixtures; not a live authenticated end-to-end API request.',
      'Timeout test advances browser clock; no live paid AI call or Facebook OAuth flow.',
      'Browser abort does not guarantee cancellation at the AI provider.',
      'No claim of all application functions or 618/688 design cases executed.'] };
  fs.writeFileSync(path.join(docs, 'IMPLEMENTATION-VERIFICATION.json'), JSON.stringify(verification, null, 2));
  const rows = Object.entries(gates).map(([suite, r]) => `| ${suite} | ${r.id} | ${r.cases}/${r.cases} PASS | PASS |`).join('\n');
  fs.appendFileSync(path.join(docs, 'RESULTS.md'), `\n## Nghiệm thu local\n\nĐã cập nhật và nghiệm thu local 8080, build \`${candidate.buildId}\`.\n\n| Gate | Run | Test | Cleanup |\n| --- | --- | --- | --- |\n${rows}\n\nGiữ nguyên các file API ngoài overlay, cấu hình API/Web và ${protectedContainers.length} container khác. Bằng chứng: [IMPLEMENTATION-VERIFICATION.json](IMPLEMENTATION-VERIFICATION.json).\n\n[Ảnh vùng nội dung](../../../tmp/test-lab/${accepted.local}/landing-url-guidance.png) · [Bản sửa hợp lệ](../../../tmp/test-lab/${accepted.local}/review-ready.png). Các gate định tuyến và hồi quy đều PASS; giữ nguyên các run FAILED ở trên.\n`);
  console.log(JSON.stringify({ status: 'PASS', buildId: candidate.buildId, protectedContainers: protectedContainers.length, measurements: measurements.filter(e=>e.caseId==='HGT01'&&e.input.width===1366&&e.input.height===900) }));
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
