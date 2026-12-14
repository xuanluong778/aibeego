// Runs only in a labelled candidate container on an internal fixture network.
const { createRequire } = require('node:module'),
  Module = require('node:module');
const fs = require('node:fs/promises'),
  appRequire = createRequire('/app/package.json');
const actual = appRequire('@marketingspa/database');
const db = new actual.PrismaClient();
let storageBytes = 10;
const load = Module._load;
Module._load = function (request, ...args) {
  const value = load.call(this, request, ...args);
  return request === '@marketingspa/database'
    ? {
        ...value,
        // Explicit policy fixture, not a test of subscription/gift calculation.
        organizationPlan: async () => ({
          definition: { limits: { uploadMb: 1, storageMb: storageBytes / 1048576 } },
        }),
      }
    : value;
};
const { writeImagePlanFile } = appRequire('./dist/common/uploads/plan-storage');
const exists = async (file) => {
  try {
    await fs.stat(file);
    return true;
  } catch (e) {
    if (e.code === 'ENOENT') return false;
    throw e;
  }
};
async function reset() {
  await db.planStoredFile.deleteMany();
  for (const name of await fs.readdir('/fixture-data')) await fs.unlink('/fixture-data/' + name);
}
(async () => {
  await db.$executeRawUnsafe(
    'CREATE TABLE plan_stored_files (id TEXT PRIMARY KEY, organization_id TEXT NOT NULL, path TEXT UNIQUE NOT NULL, size_bytes BIGINT NOT NULL, created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP)',
  );
  const before = await db.planStoredFile.count();
  const writes = await Promise.allSettled([
    writeImagePlanFile(db, 'org-a', '/fixture-data/race-a', Buffer.from('12345678')),
    writeImagePlanFile(db, 'org-a', '/fixture-data/race-b', Buffer.from('abcdefgh')),
  ]);
  const concurrent = {
    success: writes.filter((x) => x.status === 'fulfilled').length,
    rejected: writes.filter(
      (x) => x.status === 'rejected' && x.reason.code === 'PLAN_LIMIT_REACHED',
    ).length,
    rows: await db.planStoredFile.count(),
    bytes: Number(
      (await db.planStoredFile.aggregate({ _sum: { sizeBytes: true } }))._sum.sizeBytes,
    ),
    files: (await fs.readdir('/fixture-data')).length,
  };
  await reset();
  await Promise.all([
    writeImagePlanFile(db, 'org-a', '/fixture-data/tenant-a', Buffer.from('12345678')),
    writeImagePlanFile(db, 'org-b', '/fixture-data/tenant-b', Buffer.from('abcdefgh')),
  ]);
  const tenants = {
    orgA: await db.planStoredFile.count({ where: { organizationId: 'org-a' } }),
    orgB: await db.planStoredFile.count({ where: { organizationId: 'org-b' } }),
  };
  await reset();
  storageBytes = 100;
  await db.$executeRawUnsafe('CREATE TABLE commit_guard (id TEXT PRIMARY KEY)');
  await db.$executeRawUnsafe(
    'ALTER TABLE plan_stored_files ADD CONSTRAINT fixture_commit_guard FOREIGN KEY (id) REFERENCES commit_guard(id) DEFERRABLE INITIALLY DEFERRED',
  );
  let failed = false;
  try {
    await writeImagePlanFile(db, 'org-a', '/fixture-data/commit-failure', Buffer.from('test'));
  } catch {
    failed = true;
  }
  const commit = {
    failed,
    fileExists: await exists('/fixture-data/commit-failure'),
    rows: await db.planStoredFile.count(),
  };
  await db.$executeRawUnsafe('ALTER TABLE plan_stored_files DROP CONSTRAINT fixture_commit_guard');
  await fs.writeFile('/fixture-data/existing', 'keep-original');
  let collision = 'none';
  try {
    await writeImagePlanFile(db, 'org-a', '/fixture-data/existing', Buffer.from('overwrite'));
  } catch (e) {
    collision = e.code;
  }
  const protectedFile = await fs.readFile('/fixture-data/existing', 'utf8');
  await reset();
  console.log(
    'RESULT ' +
      JSON.stringify({
        concurrent,
        tenants,
        commitAndCollision: { ...commit, collision, protectedFile },
        baseline: {
          before,
          after: await db.planStoredFile.count(),
          files: (await fs.readdir('/fixture-data')).length,
        },
      }),
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
    await actual.prisma.$disconnect();
  });
