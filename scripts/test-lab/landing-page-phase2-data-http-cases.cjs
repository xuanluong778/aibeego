const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const { fixture } = require('./landing-page-phase2-data-ui-cases.cjs');
function userDraft(raw) {
  // Service contract: receipt hash is server-only; all other user data must match.
  const { lastAutosaveRequestHash, ...meta } = raw.meta || {};
  return { ...raw, meta };
}
module.exports = async (h) => {
  const { step, run } = await require('./landing-page-phase2-http-utils.cjs')(h);
  async function save(id, spec, baseRevision = 1, clientRevision = 2, requestId = 'lpb2-save') {
    return h.httpReq('POST', `/landing-pages/${id}/autosave`, { actor: 'ORG_A_OWNER', body: { draftSpec: spec, baseRevision, clientRevision, requestId } });
  }
  await run('LPB2-G02-HTTP01', 'HTTP persistence and page duplicate retain nested layout and local Form references', { blocks: 5, nestedRows: 3 }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'LPB2-subtree');
    const spec = fixture(); spec.meta.clientRevision = 2;
    const response = await save(page.id, spec);
    await step('Autosave accepts valid subtree', {}, { status: 201, rejected: false }, () => ({ status: response.status, rejected: response.body.rejected }));
    const read = await h.httpReq('GET', '/landing-pages/' + page.id, { actor: 'ORG_A_OWNER' });
    const persisted = read.body.draftSpec;
    await step('HTTP reload and SQL JSONB retain rows, columns, placements, text and styles', {}, { http: 200, sqlEqual: true, integrity: true, blocks: 5, rows: 3, style: 24, offset: 24 }, async () => ({
      http: read.status,
      sqlEqual: isDeepStrictEqual(userDraft((await h.prisma.landingPage.findUnique({ where: { id: page.id } })).draftSpec), persisted),
      integrity: h.shared.validateLandingPageLayoutIntegrity(persisted).ok, blocks: persisted.blocks.length, rows: persisted.blocks[0].style.lpRows.length,
      style: persisted.meta.inlineTextStyles['left::headline'].fontSize, offset: persisted.meta.elementFreeLayouts['left::headline'].x,
    }));
    await step('Autosave receipt remains on server and is not exposed as user content', {}, { sqlReceipt: true, httpReceipt: false }, async () => ({
      sqlReceipt: typeof (await h.prisma.landingPage.findUnique({ where: { id: page.id } })).draftSpec.meta.lastAutosaveRequestHash === 'string',
      httpReceipt: Object.hasOwn(persisted.meta, 'lastAutosaveRequestHash'),
    }));
    const duplicate = await h.httpReq('POST', `/landing-pages/${page.id}/duplicate`, { actor: 'ORG_A_OWNER' });
    assert(duplicate.status < 300, JSON.stringify(duplicate.body));
    const copy = (await h.httpReq('GET', '/landing-pages/' + duplicate.body.id, { actor: 'ORG_A_OWNER' })).body.draftSpec;
    await step('Duplicate has unique IDs, independent Form target and source intact', {}, { blocks: 5, newIds: true, formTarget: true, integrity: true, originalIntact: true }, async () => ({
      blocks: copy.blocks.length,
      newIds: copy.blocks.every((b) => !persisted.blocks.some((old) => old.id === b.id)),
      formTarget: copy.blocks.find((b) => b.type === 'CTA').ctaUrl === '#' + copy.blocks.find((b) => b.type === 'LeadForm').id,
      integrity: h.shared.validateLandingPageLayoutIntegrity(copy).ok,
      originalIntact: isDeepStrictEqual(userDraft((await h.prisma.landingPage.findUnique({ where: { id: page.id } })).draftSpec), persisted),
    }));
  });
  await run('LPB2-G02-HTTP02', 'Invalid raw layouts are rejected atomically by HTTP, without silent truncation', { malformed: ['duplicate block', 'orphan host', '81 blocks', 'bad parent column'] }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'LPB2-invalid');
    const before = await h.prisma.landingPage.findUnique({ where: { id: page.id } });
    const versions = await h.prisma.landingPageVersion.count();
    const attempts = [
      (s) => { s.blocks[1].id = s.blocks[0].id; },
      (s) => { s.blocks[1].sectionPlacement.sectionId = 'missing-host'; },
      (s) => { s.blocks = Array.from({ length: 81 }, (_, i) => ({ id: 'block-' + i, type: 'Benefits', headline: String(i), enabled: true, items: [] })); },
      (s) => { s.blocks[0].style.lpRows[1].parentColId = 'missing-column'; },
    ];
    for (let i = 0; i < attempts.length; i++) {
      const spec = fixture(); attempts[i](spec);
      await step('Reject raw invalid layout ' + i + ' before writes', { invalidAttempt: i }, { status: 400, unchanged: true, versionsUnchanged: true }, async () => {
        const response = await save(page.id, spec, 1, 2, 'invalid-' + i);
        const after = await h.prisma.landingPage.findUnique({ where: { id: page.id } });
        return { status: response.status, unchanged: JSON.stringify(after) === JSON.stringify(before), versionsUnchanged: await h.prisma.landingPageVersion.count() === versions };
      });
    }
  });
  await run('LPB2-G02-HTTP03', '41 native Rows and exact block limit survive valid HTTP save/reload', { rows: 41, blockLimit: 80 }, async () => {
    const page = await h.createAndSave('ORG_A_OWNER', 'LPB2-limits');
    const spec = h.shared.createEmptyLandingPageSpec();
    spec.blocks = Array.from({ length: 80 }, (_, i) => ({ id: 'b-' + i, type: 'Benefits', enabled: true, headline: 'Giữ nội dung ' + i, items: [] }));
    spec.blocks[0].style = { lpRows: Array.from({ length: 41 }, (_, i) => ({ id: 'row-' + i, mode: 'grid12', columns: [{ id: 'col-' + i, spanDesktop: 12 }] })) };
    spec.meta = { clientRevision: 2 };
    const response = await save(page.id, spec);
    const read = await h.httpReq('GET', '/landing-pages/' + page.id, { actor: 'ORG_A_OWNER' });
    await step('Native limits differ from HTML import section limits: no truncation', {}, { status: 201, rejected: false, blocks: 80, rows: 41, lastHeadline: 'Giữ nội dung 79' }, () => ({ status: response.status, rejected: response.body.rejected, blocks: read.body.draftSpec.blocks.length, rows: read.body.draftSpec.blocks[0].style.lpRows.length, lastHeadline: read.body.draftSpec.blocks[79].headline }));
  });
};
