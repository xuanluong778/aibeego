const assert = require('node:assert/strict');
const { context, emit } = require('./events.cjs');
const { functions } = require('../helpers/security-regression-harness.cjs');
let failed = false;
async function test(id, title, input, expected, run) {
  await context.run(id, async () => {
    emit({ type: 'case-start', id, title, input, expected });
    let actual;
    let error;
    try {
      actual = await run();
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
    expected: { websiteWrites: false },
    actual: {
      websiteWrites: false,
      transport: 'In-memory fetch/reader/write fixtures; no external network',
    },
  });
  await test(
    'LINT-08',
    'Bỏ cached remediation giữ read order và routing',
    { finding: 'Cached generic + landing consistency', accessorOrder: 'remediation, note' },
    {
      genericHasRemediation: false,
      genericNote: 'keep',
      reads: ['remediation', 'note'],
      landingKind: 'landing',
      originalKind: 'cached',
    },
    () => {
      const { routeStudioFinding } = functions(
        'apps/api/src/content-marketing/content-ads-studio/studio.remediation.ts',
        ['routeStudioFinding'],
      );
      const reads = [];
      const finding = {
        id: 'fixture',
        policyId: 'misleading-claims',
        evidence: { field: 'primaryText', quote: 'Dịch vụ' },
        get remediation() {
          reads.push('remediation');
          return { kind: 'cached' };
        },
        get note() {
          reads.push('note');
          return 'keep';
        },
      };
      const input = { landingUrl: '', landingState: 'missing', landingText: '' };
      const generic = routeStudioFinding(input, finding);
      const landing = {
        id: 'landing-fixture',
        policyId: 'landing-consistency',
        evidence: { field: 'landing', quote: 'https://fixture.invalid/' },
        remediation: { kind: 'cached' },
      };
      const routed = routeStudioFinding(input, landing);
      return {
        genericHasRemediation: Object.hasOwn(generic, 'remediation'),
        genericNote: generic.note,
        reads,
        landingKind: routed.remediation.kind,
        originalKind: landing.remediation.kind,
      };
    },
  );
  await test(
    'LINT-09',
    'Stream loops giữ EOF, byte order, cap và cancel',
    {
      html: ['<html>', 'Spa', '</html>'],
      videoBytes: [6000, 6000],
      videoCap: 20000,
      overflowBytes: [12000, 12000],
    },
    {
      html: '<html>Spa</html>',
      htmlReads: 4,
      videoOk: true,
      videoReads: 3,
      writtenBytes: 12000,
      overflowOk: false,
      overflowReads: 2,
      overflowCancels: 1,
      overflowWrites: 0,
    },
    async () => {
      function fixture(chunks, contentLength) {
        let reads = 0;
        let cancels = 0;
        let written = 0;
        let index = 0;
        const { fetchPublicHtmlWithBrowserNav, downloadMediaUrlSafe } = functions(
          'apps/api/src/content-marketing/opinion-video-story.util.ts',
          ['fetchPublicHtmlWithBrowserNav', 'downloadMediaUrlSafe'],
          {
            assertPublicHttpUrl: async (raw) => new URL(raw),
            DESKTOP_NAV_UA: 'Fixture',
            MAX_HTML_BYTES: 1000,
            MAX_VIDEO_BYTES: 20000,
            AbortSignal: { timeout: () => undefined },
            fetch: async () => ({
              status: 200,
              ok: true,
              headers: { get: () => String(contentLength) },
              body: {
                getReader: () => ({
                  read: async () => {
                    reads++;
                    return index < chunks.length
                      ? { done: false, value: chunks[index++] }
                      : { done: true };
                  },
                  cancel: async () => {
                    cancels++;
                  },
                }),
              },
            }),
            writeFileSync: (_path, bytes) => {
              written = bytes.length;
            },
          },
        );
        return {
          fetchPublicHtmlWithBrowserNav,
          downloadMediaUrlSafe,
          state: () => ({ reads, cancels, written }),
        };
      }
      const h = fixture(
        ['<html>', 'Spa', '</html>'].map((value) => Buffer.from(value)),
        16,
      );
      const html = await h.fetchPublicHtmlWithBrowserNav('https://fixture.invalid/page');
      const v = fixture([Buffer.alloc(6000, 1), Buffer.alloc(6000, 2)], 12000);
      const videoOk = await v.downloadMediaUrlSafe(
        'https://fixture.invalid/video',
        '/fixture/video',
      );
      const o = fixture([Buffer.alloc(12000, 3), Buffer.alloc(12000, 4)], 0);
      const overflowOk = await o.downloadMediaUrlSafe(
        'https://fixture.invalid/overflow',
        '/fixture/overflow',
      );
      return {
        html: html.html,
        htmlReads: h.state().reads,
        videoOk,
        videoReads: v.state().reads,
        writtenBytes: v.state().written,
        overflowOk,
        overflowReads: o.state().reads,
        overflowCancels: o.state().cancels,
        overflowWrites: o.state().written,
      };
    },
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
      expected: { websiteWrites: false, fixtureFiles: 0 },
      actual: { websiteWrites: false, fixtureFiles: 0 },
    });
    process.exitCode = failed ? 1 : 0;
  });
