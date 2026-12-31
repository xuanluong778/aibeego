const fs = require('node:fs'),
  fsp = require('node:fs/promises'),
  path = require('node:path');
const { methods, functions } = require('../../helpers/security-regression-harness.cjs');
const { BadRequestException, ForbiddenException } = require('@nestjs/common');
const {
  ImageProcessingService,
  imageProcessingConfig,
} = require('../../../apps/api/src/common/uploads/image-processing.service.ts');
const policy = require('../../../apps/api/src/common/uploads/upload-policy.ts');
const { randomUUID } = require('node:crypto');

function fixture(directory, options = {}) {
  const ledger = [],
    definition = options.noPlan
      ? null
      : {
          limits: { uploadMb: options.uploadMb ?? 10, storageMb: options.storageMb ?? 100 },
        };
  class PlanPolicyError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  }
  const db = {
    $executeRaw: async () => 1,
    planStoredFile: {
      findMany: async () => [...ledger],
      delete: async ({ where }) => {
        const i = ledger.findIndex((x) => x.id === where.id);
        ledger.splice(i, 1);
      },
      create: async ({ data }) => {
        if (options.createFail) throw Error('fixture ledger failure');
        ledger.push({ id: randomUUID(), ...data });
      },
    },
    $transaction: async (fn) => {
      const before = [...ledger];
      try {
        const result = await fn(db);
        if (options.commitFail) throw Error('fixture commit failure');
        return result;
      } catch (e) {
        ledger.splice(0, ledger.length, ...before);
        throw e;
      }
    },
  };
  const storage = functions(
    'apps/api/src/common/uploads/plan-storage.ts',
    [
      'assertPlanUploadBytes',
      'computeUsedStorageBytes',
      'assertWithinPlanStorageBounds',
      'writePlanFile',
      'writeImagePlanFile',
    ],
    {
      organizationPlan: async () => ({ definition }),
      PlanPolicyError,
      stat: fsp.stat,
      unlink: fsp.unlink,
      open: fsp.open,
    },
  );
  const service = new ImageProcessingService(imageProcessingConfig({}));
  const prepare = functions(
    'apps/api/src/common/uploads/prepare-image-upload.ts',
    ['prepareImageUpload'],
    {
      assertUploadFile: policy.assertUploadFile,
      assertPlanUploadBytes: storage.assertPlanUploadBytes,
      imageProcessor: () => service,
      BadRequestException,
    },
  );
  const globals = {
    ...policy,
    ...storage,
    ...prepare,
    ...fs,
    writeFile: fsp.writeFile,
    ...path,
    BadRequestException,
    process: { cwd: () => directory, env: { APP_URL: 'https://fixture.invalid' } },
    resolveAutoPostUploadsRoot: () => directory,
    withSignedUploadUrl: (url) => url + '?exp=fixture&sig=fixture',
  };
  const landing = methods(
    'apps/api/src/landing-pages/landing-pages.service.ts',
    ['uploadPublicImage', 'uploadPublicBackground'],
    globals,
  );
  landing.prisma = db;
  landing.assertPage = async (org) => {
    if (org !== 'org-fixture') throw new ForbiddenException();
  };
  const auto = methods('apps/api/src/auto-post/auto-post.service.ts', ['uploadMedia'], globals);
  auto.prisma = db;
  return {
    ledger,
    db,
    storage,
    landing,
    auto,
    user: { id: 'user-fixture', organizationId: 'org-fixture' },
  };
}
module.exports = { fixture };
