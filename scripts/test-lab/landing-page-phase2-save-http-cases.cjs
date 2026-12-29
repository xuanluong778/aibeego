const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
module.exports = async (h) => {
  const { step, run } = await require('./landing-page-phase2-http-utils.cjs')(h);
  const send = (id, body, actor = 'ORG_A_OWNER') => h.httpReq('POST', `/landing-pages/${id}/autosave`, { actor, body });
  const payload = (headline, base, rev, requestId) => ({ draftSpec: h.makeSpec(headline), baseRevision: base, clientRevision: rev, requestId });
  const read = (id) => h.prisma.landingPage.findUnique({ where: { id } });
  await run('LPB2-G03-SAVE01', 'Lost ACK retry replays the same receipt without a second write', { retries: 2, unchangedBody: true }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'BASE');
    const body = payload('COMMITTED-ACK-LOST', 1, 2, 'lpb2-lost-ack');
    const first = await send(page.id, body), before = await read(page.id), versions = await h.prisma.landingPageVersion.count();
    await step('Original request commits exactly revision 2', {}, { accepted: true, revision: 2 }, () => ({ accepted: first.body.rejected === false, revision: first.body.clientRevision }));
    for (let retry = 0; retry < 2; retry++) await step('Byte-identical retry receives its committed receipt: ' + retry, { requestId: body.requestId, base: 1, revision: 2 }, { rejected: false, revision: 2, requestId: body.requestId, unchanged: true, versions: true }, async () => {
      const response = await send(page.id, body);
      return { rejected: response.body.rejected, revision: response.body.clientRevision, requestId: response.body.requestId, unchanged: isDeepStrictEqual(await read(page.id), before), versions: await h.prisma.landingPageVersion.count() === versions };
    });
  });
  await run('LPB2-G03-SAVE02', 'Reusing a receipt with changed content or equal revision never overwrites data', { invalid: ['same requestId different body', 'equal revision changed body', 'stale base'] }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'BASE');
    const accepted = payload('SERVER-2', 1, 2, 'lpb2-receipt'); await send(page.id, accepted);
    const before = await read(page.id);
    for (const body of [payload('BAD-SAME-ID', 2, 3, accepted.requestId), payload('BAD-EQUAL-REV', 2, 2, 'equal-rev'), payload('BAD-STALE', 1, 3, 'stale-base')])
      await step('Changed request is rejected with server revision retained', { requestId: body.requestId, base: body.baseRevision, revision: body.clientRevision }, { rejected: true, reason: 'STALE_REVISION', revision: 2, unchanged: true }, async () => {
        const response = await send(page.id, body);
        return { rejected: response.body.rejected, reason: response.body.reason, revision: response.body.clientRevision, unchanged: isDeepStrictEqual(await read(page.id), before) };
      });
  });
  await run('LPB2-G03-SAVE03', 'Two concurrent writers on one base have exactly one winner', { concurrent: ['TAB-A','TAB-B'], base: 1 }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'BASE');
    const results = await Promise.all(['TAB-A', 'TAB-B'].map((value) => send(page.id, payload(value, 1, 2, value))));
    await step('Row lock and revision contract serialize the competing HTTP writes', {}, { winners: 1, rejected: 1, revision: 2, savedWinner: true }, async () => {
      const stored = await read(page.id), winner = results.find((r) => r.body.rejected === false);
      return { winners: results.filter((r) => r.body.rejected === false).length, rejected: results.filter((r) => r.body.rejected === true).length, revision: stored.draftSpec.meta.clientRevision, savedWinner: stored.draftSpec.blocks[0].headline === winner?.body.requestId };
    });
  });
  await run('LPB2-G03-SAVE04', 'Explicit local recovery snapshots newer server draft and leaves published content intact', { server: 'SERVER-2', local: 'LOCAL-12', staleBase: 1 }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'PUBLISHED-1');
    const publication = await h.httpReq('POST', `/landing-pages/${page.id}/publish`, { actor: 'ORG_A_OWNER', body: {} });
    assert(publication.status < 300, 'Publish fixture failed: ' + JSON.stringify(publication.body));
    await send(page.id, payload('SERVER-2', 1, 2, 'server-2'));
    const before = await read(page.id);
    const recovery = await h.httpReq('POST', `/landing-pages/${page.id}/recover-draft`, { actor: 'ORG_A_OWNER', body: payload('LOCAL-12', 1, 12, 'recover-local') });
    await step('Recovery creates a guard version before applying the chosen local draft', {}, { status: 201, recovered: true, monotonic: true, local: 'LOCAL-12', guard: 'SERVER-2', publishedUnchanged: true }, async () => {
      const after = await read(page.id), guard = await h.prisma.landingPageVersion.findFirst({ where: { landingPageId: page.id, version: recovery.body.guardVersion } });
      return { status: recovery.status, recovered: recovery.body.recovered, monotonic: recovery.body.clientRevision > 12, local: after.draftSpec.blocks[0].headline, guard: guard?.snapshot.blocks[0].headline, publishedUnchanged: isDeepStrictEqual(after.publishedSpec, before.publishedSpec) };
    });
  });
  await run('LPB2-G03-SAVE05', 'Invalid recovery and foreign-tenant reads/writes cannot replace the draft', { invalidRecovery: 'duplicate ID', tenant: 'B accessing A page' }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'KEEP');
    const before = await read(page.id), versions = await h.prisma.landingPageVersion.count();
    const spec = h.makeSpec('BAD'); spec.blocks[1].id = spec.blocks[0].id;
    const invalid = await h.httpReq('POST', `/landing-pages/${page.id}/recover-draft`, { actor: 'ORG_A_OWNER', body: { draftSpec: spec, baseRevision: 0, clientRevision: 10, requestId: 'bad-recovery' } });
    const foreignRead = await h.httpReq('GET', `/landing-pages/${page.id}`, { actor: 'ORG_B_OWNER' });
    const foreignSave = await send(page.id, payload('FOREIGN', 1, 2, 'foreign'), 'ORG_B_OWNER');
    await step('Invalid and out-of-scope requests leave SQL draft and versions intact', {}, { invalid: 400, foreignRead: 404, foreignSave: 404, unchanged: true, versions: true }, async () => ({ invalid: invalid.status, foreignRead: foreignRead.status, foreignSave: foreignSave.status, unchanged: isDeepStrictEqual(await read(page.id), before), versions: await h.prisma.landingPageVersion.count() === versions }));
  });
};
