const assert = require('node:assert/strict');
const { brief, makeSpec, makeResponse } = require('./fixture.cjs');
module.exports = async (S, gate) => {
  let active;
  const emit = e => console.log('P0_EVENT ' + JSON.stringify({ caseId: active, ...e }));
  async function step(title, input, expected, fn) {
    let actual;
    try { actual = await fn(); assert.deepEqual(actual, expected); emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' }); }
    catch (e) { emit({ type: 'assertion', title, input, expected, actual: actual ?? e.message, status: 'FAILED' }); throw e; }
  }
  async function test(id, title, fn) {
    active = id; emit({ type: 'case-start', id, title, input: { fixture: 'SEO 17 blocks', brief }, layer: 'Actual shared source, deterministic fixture, network none' });
    try { await fn(); emit({ type: 'case-end', status: 'PASS' }); }
    catch (e) { emit({ type: 'case-end', status: 'FAILED', error: e.stack }); throw e; }
  }
  const fresh = () => { const spec = makeSpec(); return { spec, data: makeResponse(S, spec) }; };
  const select = (spec, data, replace) => S.selectTemplateContentProposals(spec, data.proposals, data.protectedSlotIds, replace);
  const get = (s, block, field) => field.split('.').reduce((v, k) => v?.[k], s.blocks.find(b => b.id === block));
  if (gate === 'p001-logic') {
    await test('P001-L01', 'Cập nhật mặc định giữ user và cấu hình', async () => {
      const { spec, data } = fresh(), published = structuredClone(spec), choice = select(spec, data, false);
      const result = S.applyTemplateContent(spec, spec, data.proposals, choice.selectedIds, []);
      await step('Selection và Apply không ghi đè user', { mode: 'preserve', protected: data.protectedSlotIds.length }, { protectedExcluded: true, heroKept: true, aiUpdated: true, crmKept: true, publicKept: true, idsKept: true }, () => ({ protectedExcluded: data.protectedSlotIds.every(id => !choice.selectedIds.includes(id)), heroKept: get(result.spec, 'hero', 'headline') === get(spec, 'hero', 'headline'), aiUpdated: get(result.spec, 'hero', 'body') !== get(spec, 'hero', 'body'), crmKept: JSON.stringify(get(result.spec, 'lead-form', 'crm')) === JSON.stringify(get(spec, 'lead-form', 'crm')), publicKept: JSON.stringify(published) === JSON.stringify(spec), idsKept: result.spec.blocks.map(b => b.id).join() === spec.blocks.map(b => b.id).join() }));
    });
    await test('P001-L02', 'Duyệt toàn trang đổi đúng proposal, giữ khóa/ẩn', async () => {
      const { spec, data } = fresh(), choice = select(spec, data, true);
      const result = S.applyTemplateContent(spec, spec, data.proposals, choice.selectedIds, [], choice.confirmedValues);
      await step('Toàn trang không bỏ qua khóa hoặc mở phần ẩn', { mode: 'whole-page' }, { heroUpdated: true, ctaUpdated: true, boxUpdated: true, lockedKept: true, hiddenKept: true, sourceAi: true, conflicts: [], crmKept: true }, () => ({ heroUpdated: get(result.spec, 'hero', 'headline') === data.proposals.find(p => p.slotId === 'hero::headline').text, ctaUpdated: get(result.spec, 'header', 'ctaLabel') === 'Nhận tư vấn dáng mày', boxUpdated: get(result.spec, 'benefits', 'items.0.title') === 'Dáng mày bạn mong muốn', lockedKept: get(result.spec, 'benefits', 'items.2.title') === get(spec, 'benefits', 'items.2.title'), hiddenKept: result.spec.blocks.find(b => b.id === 'hidden-0').hidden && result.spec.meta.elementHidden['gallery::item:g3'], sourceAi: result.spec.meta.fieldSources['hero.headline'] === 'ai', conflicts: result.conflicts, crmKept: JSON.stringify(get(result.spec, 'lead-form', 'crm')) === JSON.stringify(get(spec, 'lead-form', 'crm')) }));
    });
    await test('P001-L03', 'Writer khác gây conflict nguyên tử', async () => {
      const { spec, data } = fresh(), choice = select(spec, data, true), live = structuredClone(spec);
      live.blocks.find(b => b.id === 'hero').headline = 'Writer khác vừa sửa';
      const result = S.applyTemplateContent(live, spec, data.proposals, choice.selectedIds, [], choice.confirmedValues);
      await step('Không có partial commit', { writer: 'Writer khác vừa sửa' }, { conflicts: ['hero::headline'], applied: [], liveKept: true }, () => ({ conflicts: result.conflicts, applied: result.applied, liveKept: JSON.stringify(result.spec) === JSON.stringify(live) }));
    });
    await test('P001-L04', 'Snapshot undo/redo và xác nhận cũ', async () => {
      const { spec, data } = fresh(), choice = select(spec, data, true);
      const next = S.applyTemplateContent(spec, spec, data.proposals, choice.selectedIds, [], choice.confirmedValues).spec;
      const history = [structuredClone(spec), structuredClone(next)];
      const live = structuredClone(next); live.blocks.find(b => b.id === 'hero').headline = 'Đã đổi thêm lần nữa';
      const stale = S.applyTemplateContent(live, spec, data.proposals, choice.selectedIds, [], choice.confirmedValues);
      await step('Undo/redo giữ nguyên snapshot và chặn consent cũ', { undoThenRedo: true }, { undoExact: true, redoExact: true, staleConflict: true, staleNoWrites: true }, () => ({ undoExact: JSON.stringify(history[0]) === JSON.stringify(spec), redoExact: JSON.stringify(history[1]) === JSON.stringify(next), staleConflict: stale.conflicts.includes('hero::headline'), staleNoWrites: stale.applied.length === 0 && JSON.stringify(stale.spec) === JSON.stringify(live) }));
    });
  } else {
    await test('P002-L01', 'Review mọi trường chưa áp dụng, không chỉ headline', async () => {
      const { spec, data } = fresh(), preview = structuredClone(spec);
      preview.blocks.find(b => b.id === 'benefits').headline = data.proposals.find(p => p.slotId === 'benefits::headline').text;
      const issues = S.reviewTemplateContent(preview, data.slots, data.proposals, { brief, snapshot: spec });
      const warned = new Set(issues.flatMap(i => i.slotIds));
      await step('Các slot chưa dùng đúng đề xuất đều được nêu', { onlyH2Applied: true }, { title: true, description: true, cta: true, eyebrow: true, trust: true, appliedH2Flagged: false }, () => ({ title: warned.has('benefits::items.b1.title'), description: warned.has('benefits::items.b1.description'), cta: warned.has('header::ctaLabel'), eyebrow: warned.has('cta::eyebrow'), trust: warned.has('hero::trustPoints.0'), appliedH2Flagged: issues.some(i => i.slotIds.includes('benefits::headline') && i.kind.startsWith('unapplied')) }));
    });
    await test('P002-L02', 'Spa cảnh báo SEO, đào tạo SEO không báo sai', async () => {
      const { spec, data } = fresh();
      const unchanged = data.proposals.map(p => ({ slotId: p.slotId, status: 'unchanged', text: data.slots.find(s => s.id === p.slotId)?.current }));
      const spa = S.reviewTemplateContent(spec, data.slots, unchanged, { brief, snapshot: spec });
      const courseBrief = { ...brief, brandName: 'SEO Digi', productName: 'Khóa học SEO', description: 'Đào tạo SEO và thực hành tối ưu website.', targetCustomer: 'Người học SEO' };
      const course = S.reviewTemplateContent(spec, data.slots, unchanged, { brief: courseBrief, snapshot: spec });
      await step('Ngữ cảnh có đối chứng hợp lệ', { topicA: brief.productName, topicB: courseBrief.productName }, { spaHasWrongTitle: true, lockedAlsoWarned: true, courseOffTopic: 0 }, () => ({ spaHasWrongTitle: spa.some(i => i.kind === 'off-topic-content' && i.slotIds.includes('features::items.f2.title')), lockedAlsoWarned: spa.some(i => i.kind === 'off-topic-content' && i.slotIds.includes('benefits::items.b3.title')), courseOffTopic: course.filter(i => i.kind === 'off-topic-content').length }));
    });
    await test('P002-L03', 'Ảnh còn hiển thị và phần tử ẩn', async () => {
      const { spec, data } = fresh();
      const old = S.reviewTemplateContent(spec, data.slots, data.proposals, { brief, snapshot: spec });
      const hidden = structuredClone(spec); hidden.meta.elementHidden['gallery::itemImage:g1'] = true;
      const after = S.reviewTemplateContent(hidden, data.slots, data.proposals, { brief, snapshot: spec });
      await step('Cảnh báo ảnh chờ duyệt ẩn, loại phần đã ẩn', { image: 'gallery::items.g1.imageUrl' }, { visibleWarned: true, hiddenImageWarned: false, hiddenItemWarned: false, hiddenBlockWarned: false }, () => ({ visibleWarned: old.some(i => i.slotIds.includes('gallery::items.g1.imageUrl')), hiddenImageWarned: after.some(i => i.slotIds.includes('gallery::items.g1.imageUrl')), hiddenItemWarned: after.some(i => i.slotIds.some(id => id.startsWith('gallery::items.g3.'))), hiddenBlockWarned: after.some(i => i.blockId === 'hidden-0') }));
    });
    await test('P002-L04', 'Box hoàn tất theo actual applied', async () => {
      const { spec, data } = fresh();
      const ids = ['benefits::headline', 'benefits::items.b1.title', 'benefits::items.b1.description', 'benefits::items.b2.title'];
      const choice = select(spec, data, true), out = S.applyTemplateContent(spec, spec, data.proposals, ids, [], choice.confirmedValues);
      const stats = S.summarizeTemplateContentApplication(out.spec, data.slots, data.proposals, out.applied);
      const h2 = S.summarizeTemplateContentApplication(out.spec, data.slots, data.proposals, ['benefits::headline']);
      await step('Không dùng proposal coverage làm applied coverage', { selectedIds: ids }, { boxCount: 1, sectionCount: 1, slotCount: 4, lockedBoxes: 1, proposedMore: true, onlyH2: 0 }, () => ({ boxCount: stats.boxCount, sectionCount: stats.sectionCount, slotCount: stats.slotCount, lockedBoxes: stats.lockedBoxes, proposedMore: stats.proposedBoxCount > stats.boxCount, onlyH2: h2.boxCount }));
    });
    await test('P002-L05', 'Thiếu proposal và provenance ai không che chữ sai', async () => {
      const { spec, data } = fresh(); spec.meta.fieldSources['features.items.f1.title'] = 'ai';
      const missing = data.proposals.filter(p => p.slotId !== 'features::items.f1.title');
      const issues = S.reviewTemplateContent(spec, data.slots, missing, { brief, snapshot: spec });
      const fixed = structuredClone(spec); fixed.blocks.find(b => b.id === 'features').items[0].title = 'Thông tin dáng mày cần trao đổi';
      const after = S.reviewTemplateContent(fixed, data.slots, missing, { brief, snapshot: spec });
      await step('Thiếu proposal vẫn rà soát chữ hiển thị; sửa đúng hết off-topic', { absentSlot: 'features::items.f1.title', source: 'ai' }, { missingCaught: true, wrongTopicCaught: true, fixedTopicCaught: false }, () => ({ missingCaught: issues.some(i => i.kind === 'missing-proposal' && i.slotIds.includes('features::items.f1.title')), wrongTopicCaught: issues.some(i => i.kind === 'off-topic-content' && i.slotIds.includes('features::items.f1.title')), fixedTopicCaught: after.some(i => i.kind === 'off-topic-content' && i.slotIds.includes('features::items.f1.title')) }));
    });
  }
};
