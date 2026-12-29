const assert = require('node:assert/strict');
const fs = require('node:fs');
const { context, emit } = require('./events.cjs');

module.exports = async (h) => {
  async function step(title, input, expected, read) {
    let actual;
    try {
      actual = await read();
      assert.deepEqual(actual, expected);
      emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
    } catch (e) {
      emit({
        type: 'assertion',
        title,
        input,
        expected,
        actual: actual ?? { error: e.message },
        status: 'FAILED',
      });
      throw e;
    }
  }
  async function run(id, title, input, body) {
    let error;
    await context.run(id, async () => {
      emit({
        type: 'case-start',
        id,
        title,
        input,
        layer:
          'Preparation only: real PostgreSQL/Redis and source-bundled Nest controllers; fixture auth/providers, no website writes',
      });
      try {
        await body();
      } catch (e) {
        error = e;
      } finally {
        try {
          await h.resetData();
          await step(
            'Case teardown restores fixture-data baseline',
            {},
            { pages: 0, versions: 0, leads: 0, sentinel: 'baseline' },
            async () => ({
              pages: await h.prisma.landingPage.count(),
              versions: await h.prisma.landingPageVersion.count(),
              leads: await h.prisma.lead.count(),
              sentinel: (
                await h.prisma.$queryRawUnsafe('SELECT value FROM lpb2_sentinel WHERE id=1')
              )[0]?.value,
            }),
          );
          emit({ type: 'teardown-case', status: 'PASS' });
        } catch (e) {
          error ||= e;
          emit({ type: 'teardown-case', status: 'FAILED', actual: e.message });
        }
      }
      emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
    });
    if (error) throw error;
  }
  await h.prisma.$executeRawUnsafe(
    'CREATE TABLE lpb2_sentinel (id integer PRIMARY KEY, value text NOT NULL)',
  );
  await h.prisma.$executeRawUnsafe("INSERT INTO lpb2_sentinel VALUES (1,'baseline')");
  await run(
    'LPB2-G01-ENV02',
    'DB schema, transaction rollback and Redis fixtures',
    { db: 'qa', tmpfs: true },
    async () => {
      await step(
        'Source schema is applied to the isolated database',
        {},
        { database: 'qa', pagesTable: true, organizations: 2 },
        async () => {
          const db = (await h.prisma.$queryRawUnsafe('SELECT current_database() AS name'))[0];
          const table = (
            await h.prisma.$queryRawUnsafe(
              "SELECT to_regclass('public.landing_pages')::text AS name",
            )
          )[0];
          return {
            database: db.name,
            pagesTable: table.name === 'landing_pages',
            organizations: await h.prisma.organization.count(),
          };
        },
      );
      try {
        await h.prisma.$transaction(async (tx) => {
          await tx.$executeRawUnsafe("UPDATE lpb2_sentinel SET value='temporary' WHERE id=1");
          throw Error('intentional-preflight-rollback');
        });
      } catch (e) {
        assert.match(e.message, /intentional-preflight-rollback/);
      }
      await step(
        'Rollback preserves independent baseline',
        { temporary: 'temporary' },
        'baseline',
        async () =>
          (await h.prisma.$queryRawUnsafe('SELECT value FROM lpb2_sentinel WHERE id=1'))[0].value,
      );
      await h.redis.set('lpb2:preflight', 'fixture', 'EX', 30);
      await step(
        'Redis fixture round trip and cleanup',
        { key: 'lpb2:preflight' },
        { value: 'fixture', remaining: 0 },
        async () => {
          const value = await h.redis.get('lpb2:preflight');
          await h.redis.del('lpb2:preflight');
          return { value, remaining: await h.redis.exists('lpb2:preflight') };
        },
      );
    },
  );
  await run(
    'LPB2-G01-ENV03',
    'Source controllers and isolated tenant HTTP fixtures',
    { auth: 'fixture, not actual JWT validation' },
    async () => {
      await step(
        'HTTP Nest engine starts with tenant A/B seed',
        {},
        { a: 200, b: 200, sourceControllers: true },
        async () => {
          const a = await h.httpReq('GET', '/landing-pages', { actor: 'ORG_A_OWNER' });
          const b = await h.httpReq('GET', '/landing-pages', { actor: 'ORG_B_OWNER' });
          return {
            a: a.status,
            b: b.status,
            sourceControllers: !!h.lpService && h.origin.startsWith('http://127.0.0.1:'),
          };
        },
      );
      await step(
        'No revalidation/provider write during readiness',
        {},
        0,
        () => h.revalidateCalls.length,
      );
    },
  );
  await run(
    'LPB2-G01-ENV04',
    'Expected and product decisions frozen before functional tests',
    { cases: 315 },
    async () => {
      const folder =
        '/workspace/docs/test case/landing-page-builder-phase-2-hardening/execution-20261221/';
      const lock = JSON.parse(fs.readFileSync(folder + 'ORACLE-LOCK.json', 'utf8'));
      const decisions = JSON.parse(fs.readFileSync(folder + 'CONTRACT-DECISIONS.json', 'utf8'));
      await step(
        'Both previously open contracts were resolved explicitly by user',
        {},
        { cases: 315, d01: 'RESOLVED_BY_USER', d05: 'RESOLVED_BY_USER', beforeExecution: true },
        () => ({
          cases: Object.keys(lock.cases).length,
          d01: lock.cases['LPB2-S20-TC016'].oracleStatus,
          d05: lock.cases['LPB2-S20-TC014'].oracleStatus,
          beforeExecution: decisions.decidedBeforeExecution,
        }),
      );
      await step(
        'No LPB2 functional case receives a synthetic PASS from readiness',
        {},
        true,
        () => {
          const design = JSON.parse(
            fs.readFileSync(
              '/workspace/docs/test case/landing-page-builder-phase-2-hardening/TEST-CASES.json',
              'utf8',
            ),
          );
          return design.cases.every(
            (c) => c.status === 'NOT_RUN' && c.actual === null && c.cleanupStatus === 'NOT_RUN',
          );
        },
      );
    },
  );
};
