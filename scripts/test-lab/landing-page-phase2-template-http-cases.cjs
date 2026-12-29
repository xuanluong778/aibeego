const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { fixture } = require('./landing-page-phase2-data-ui-cases.cjs');
function differences(a, b, at = '') {
  if (isDeepStrictEqual(a, b)) return [];
  if (a && b && typeof a === 'object' && typeof b === 'object')
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((key) => differences(a[key], b[key], at + '.' + key));
  return [{ path: at, exported: a ?? null, persisted: b ?? null }];
}
module.exports = async (h) => {
  const { step, run } = await require('./landing-page-phase2-http-utils.cjs')(h);
  const helpers = h.packHelpers;
  function zip(spec, suffix = 'native') {
    const manifest = { format: helpers.TEMPLATE_PACK_FORMAT, formatVersion: 1, slug: 'lpb2-' + suffix + '-' + crypto.randomUUID(), name: 'LPB2 QA', category: 'agency', theme: 'MODERN', description: 'Isolated test', tags: [] };
    return helpers.buildStoredZip([{ name: 'manifest.json', data: Buffer.from(JSON.stringify(manifest)) }, { name: 'template.json', data: Buffer.from(typeof spec === 'string' ? spec : JSON.stringify(spec)) }]);
  }
  async function upload(name, bytes, actor = 'SUPER_ADMIN') {
    const form = new FormData(); form.append('file', new Blob([bytes]), name);
    const res = await fetch(h.origin + '/api/v1/landing-pages/templates/packs', { method: 'POST', headers: { 'x-qa-actor': actor }, body: form });
    return { status: res.status, body: await res.json() };
  }
  await run('LPB2-G02-PACK01', 'Native template ZIP export/import and page creation preserve subtree', { blocks: 5, rows: 3, assets: 'none' }, async () => {
    const response = await upload('native.zip', zip(fixture()));
    await step('Admin imports valid native pack', {}, 201, () => response.status);
    const id = response.body.id;
    const row = await h.prisma.landingPageTemplate.findUnique({ where: { id } });
    await step('Template definition contains complete native structure', {}, { blocks: 5, rows: 3, valid: true }, () => ({ blocks: row.definition.blocks.length, rows: row.definition.blocks[0].style.lpRows.length, valid: h.shared.validateLandingPageLayoutIntegrity(row.definition).ok }));
    const exported = await fetch(h.origin + `/api/v1/landing-pages/templates/${id}/pack`, { headers: { 'x-qa-actor': 'SUPER_ADMIN' } });
    const parsed = helpers.parseTemplatePack(Buffer.from(await exported.arrayBuffer()));
    await step('Export JSON matches the persisted user definition', {}, { status: 200, equal: true, differences: [] }, () => {
      // Compare JSON values: optional JS properties with value undefined do not
      // exist in ZIP JSON or PostgreSQL JSONB. No user field is filtered here.
      const clean = JSON.parse(JSON.stringify(h.shared.sanitizeLandingPagePersistSpec(parsed.template)));
      return { status: exported.status, equal: isDeepStrictEqual(clean, row.definition), differences: differences(clean, row.definition).slice(0, 30) };
    });
    await h.httpReq('POST', `/landing-pages/templates/${id}/publish`, { actor: 'SUPER_ADMIN' });
    const page = await h.httpReq('POST', '/landing-pages', { actor: 'ORG_A_OWNER', body: { mode: 'template', templateId: id, name: 'QA from pack', idempotencyKey: crypto.randomUUID() } });
    await step('Creating a page remaps Form links to its new owned IDs', {}, { status: 201, blocks: 5, rows: 3, newIds: true, link: true, valid: true }, () => {
      const s = page.body.draftSpec;
      return { status: page.status, blocks: s?.blocks.length, rows: s?.blocks[0].style.lpRows.length, newIds: s?.blocks.every((b) => !row.definition.blocks.some((old) => old.id === b.id)), link: s?.blocks.find((b) => b.type === 'CTA').ctaUrl === '#' + s?.blocks.find((b) => b.type === 'LeadForm').id, valid: h.shared.validateLandingPageLayoutIntegrity(s).ok };
    });
  });
  await run('LPB2-G02-PACK02', 'Malformed template packs fail before template/version mutation', { invalid: ['JSON parse', 'duplicate block', 'orphan placement'] }, async () => {
    const before = await h.prisma.landingPageTemplate.count(), versions = await h.prisma.landingPageTemplateVersion.count();
    const duplicate = fixture(); duplicate.blocks[1].id = duplicate.blocks[0].id;
    const orphan = fixture(); orphan.blocks[1].sectionPlacement.sectionId = 'missing';
    for (const [input, spec] of [['malformed JSON', '{'], ['duplicate block', duplicate], ['orphan placement', orphan]]) {
      await step('Reject invalid raw template: ' + input, { input }, { status: 400, templatesUnchanged: true, versionsUnchanged: true }, async () => {
        const response = await upload('invalid.zip', zip(spec, 'invalid'));
        return { status: response.status, templatesUnchanged: await h.prisma.landingPageTemplate.count() === before, versionsUnchanged: await h.prisma.landingPageTemplateVersion.count() === versions };
      });
    }
  });
  await run('LPB2-G02-PACK03', 'HTML import preserves supported content, reports limits and removes disallowed active content', { sections: 2, scripts: 'harmless marker', frames: 1 }, async () => {
    const title = 'lpb2-html-' + crypto.randomUUID();
    const html = `<html><head><title>${title}</title><style>body{background:#abcdef}.qa{color:#123456}</style></head><body><section><h2 class="qa">Giữ nội dung 1</h2></section><section><p>Giữ nội dung 2</p><script>window.__LPB2_MARKER=1</script><iframe src="https://fixture.invalid/frame"></iframe></section></body></html>`;
    const response = await upload('qa.html', Buffer.from(html));
    await step('Supported HTML imports through the real multipart endpoint', {}, 201, () => response.status);
    const row = await h.prisma.landingPageTemplate.findUnique({ where: { id: response.body.id } });
    await step('Both supported sections survive; dangerous content and page-global CSS are not copied verbatim', {}, { sections: 2, text1: true, text2: true, active: false, notes: true, isolatedCss: true }, () => {
      const meta = row.definition.meta, source = meta.htmlSections.map((s) => s.html).join('\n');
      return { sections: meta.htmlSections.length, text1: source.includes('Giữ nội dung 1'), text2: source.includes('Giữ nội dung 2'), active: /<(script|iframe)\b/i.test(source), notes: meta.htmlImportNotes.length > 0, isolatedCss: !meta.scopedCss || meta.scopedCss !== 'body{background:#abcdef}.qa{color:#123456}' };
    });
  });
};
