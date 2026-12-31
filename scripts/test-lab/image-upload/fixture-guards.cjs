const fs = require('node:fs');
const path = require('node:path');
const { fixture } = require('./integration-fixture.cjs');

module.exports = [
  {
    title: 'Fixture dùng quota thực: từ chối khi hết tổng dung lượng',
    input: { storageMb: 0, uploadMb: 10, bytes: 4 },
    expected: { error: 'PLAN_LIMIT_REACHED', fileExists: false, ledger: 0 },
    run: async ({ directory }) => {
      const f = fixture(directory, { storageMb: 0 });
      const dest = path.join(directory, 'quota-denied.bin');
      let error = null;
      try {
        await f.storage.writeImagePlanFile(f.db, 'org-fixture', dest, Buffer.from('test'));
      } catch (e) {
        error = e.code || e.message;
      }
      return { error, fileExists: fs.existsSync(dest), ledger: f.ledger.length };
    },
  },
  {
    title: 'Fixture COMMIT thất bại sau khi đã ghi file và ledger',
    input: { commitFail: true, bytes: 4 },
    expected: {
      error: 'fixture commit failure',
      wroteFile: true,
      recordedFile: true,
      fileExists: false,
      ledger: 0,
    },
    run: async ({ directory }) => {
      const f = fixture(directory, { commitFail: true });
      const dest = path.join(directory, 'verified-commit-failure.bin');
      const create = f.db.planStoredFile.create;
      let wroteFile = false;
      let recordedFile = false;
      f.db.planStoredFile.create = async (args) => {
        wroteFile = fs.readFileSync(dest).equals(Buffer.from('test'));
        const result = await create(args);
        recordedFile = f.ledger.length === 1 && f.ledger[0].sizeBytes === 4n;
        return result;
      };
      let error = null;
      try {
        await f.storage.writeImagePlanFile(f.db, 'org-fixture', dest, Buffer.from('test'));
      } catch (e) {
        error = e.message;
      }
      return {
        error,
        wroteFile,
        recordedFile,
        fileExists: fs.existsSync(dest),
        ledger: f.ledger.length,
      };
    },
  },
];
