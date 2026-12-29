const assert = require('node:assert/strict');
const { context, emit } = require('./events.cjs');
const fs = require('node:fs');
const path = require('node:path');
module.exports = async (h) => {
  const templateBaseline = await h.prisma.landingPageTemplate.findMany({ orderBy: { id: 'asc' } });
  const templateIds = new Set(templateBaseline.map((row) => row.id));
  await h.prisma.$executeRawUnsafe('CREATE TABLE lpb2_sentinel (id integer PRIMARY KEY, value text NOT NULL)');
  await h.prisma.$executeRawUnsafe("INSERT INTO lpb2_sentinel VALUES (1,'baseline')");
  async function step(title, input, expected, read) {
    let actual;
    try { actual = await read(); assert.deepEqual(actual, expected); emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' }); }
    catch(e) { emit({ type: 'assertion', title, input, expected, actual: actual ?? { error: e.message }, status: 'FAILED' }); throw e; }
  }
  async function run(id, title, input, fn) {
    let error;
    await context.run(id, async () => {
      emit({ type: 'case-start', id, title, input, layer: h.layer || 'Real source Nest HTTP + PostgreSQL/Redis isolated; fixture auth/providers. Not UI or real JWT proof.' });
      try { await fn(); } catch (e) { error = e; }
      finally {
        try {
          await h.resetData();
          const owned = (await h.prisma.landingPageTemplate.findMany({ select: { id: true } })).filter((row) => !templateIds.has(row.id));
          for (const row of owned) {
            if (!/^[a-zA-Z0-9_-]+$/.test(row.id)) throw Error('Unexpected fixture template ID');
            const dir = path.resolve(process.cwd(), 'uploads/landing-template-packs', row.id);
            const base = path.resolve(process.cwd(), 'uploads/landing-template-packs') + path.sep;
            assert(dir.startsWith(base) && !dir.startsWith('/workspace/'), 'Refusing cleanup outside owned container directory');
            fs.rmSync(dir, { recursive: true, force: true });
          }
          if (owned.length) await h.prisma.landingPageTemplate.deleteMany({ where: { id: { in: owned.map((row) => row.id) } } });
          assert.deepEqual(await h.prisma.landingPageTemplate.findMany({ orderBy: { id: 'asc' } }), templateBaseline, 'Template baseline changed');
          const actual = { pages: await h.prisma.landingPage.count(), versions: await h.prisma.landingPageVersion.count(), leads: await h.prisma.lead.count(), sentinel: (await h.prisma.$queryRawUnsafe('SELECT value FROM lpb2_sentinel WHERE id=1'))[0]?.value };
          const expected = { pages: 0, versions: 0, leads: 0, sentinel: 'baseline' };
          assert.deepEqual(actual, expected);
          emit({ type: 'teardown-case', expected, actual, status: 'PASS' });
        } catch (e) { error ||= e; emit({ type: 'teardown-case', status: 'FAILED', actual: e.message }); }
      }
      emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
    });
    if (error) throw error;
  }
  return { step, run };
};
