import { PlanPolicyError, organizationPlan, type PrismaClient } from '@marketingspa/database';
import { open, stat, unlink } from 'node:fs/promises';

/** Validate the received bytes too: compression must not bypass plan input limits. */
export async function assertPlanUploadBytes(
  db: PrismaClient,
  organizationId: string,
  bytes: number,
) {
  const { definition } = await organizationPlan(db, organizationId);
  if (definition && bytes > definition.limits.uploadMb * 1024 * 1024) {
    throw new PlanPolicyError('PLAN_LIMIT_REACHED', 'Tệp vượt dung lượng cho phép của gói.', {
      resource: 'uploadMb',
      limit: definition.limits.uploadMb * 1024 * 1024,
      used: 0,
    });
  }
}

/** Only server-generated destination paths may be passed here. Never accepts a client path. */
export async function writePlanFile<T>(
  db: PrismaClient,
  organizationId: string,
  destination: string,
  expectedBytes: number,
  write: () => Promise<T>,
): Promise<T> {
  return db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plan-storage:${organizationId}`}))`;
      const { definition } = await organizationPlan(tx, organizationId);
      if (!definition) return write();
      const maxFile = definition.limits.uploadMb * 1024 * 1024;
      const maxStorage = definition.limits.storageMb * 1024 * 1024;
      const files = await tx.planStoredFile.findMany({ where: { organizationId } });
      let used = 0;
      // Physical deletion releases quota on the next upload, including expired video workdirs.
      for (const file of files) {
        try {
          used += (await stat(file.path)).size;
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
          await tx.planStoredFile.delete({ where: { id: file.id } });
        }
      }
      const reject = (bytes: number) => {
        if (bytes > maxFile || used + bytes > maxStorage)
          throw new PlanPolicyError(
            'PLAN_LIMIT_REACHED',
            bytes > maxFile
              ? 'Tệp vượt dung lượng cho phép của gói.'
              : 'Đã hết dung lượng lưu trữ của gói.',
            {
              resource: bytes > maxFile ? 'uploadMb' : 'storageMb',
              limit: bytes > maxFile ? maxFile : maxStorage,
              used,
            },
          );
      };
      reject(expectedBytes);
      try {
        const result = await write();
        const bytes = (await stat(destination)).size;
        reject(bytes);
        await tx.planStoredFile.create({
          data: { organizationId, path: destination, sizeBytes: BigInt(bytes) },
        });
        return result;
      } catch (error) {
        await unlink(destination).catch(() => undefined);
        throw error;
      }
    },
    { timeout: 30000 },
  );
}

/** Image-only ownership/cleanup wrapper; preserve legacy document/video write semantics. */
export async function writeImagePlanFile(
  db: PrismaClient,
  organizationId: string,
  destination: string,
  buffer: Buffer,
): Promise<void> {
  // Own the new file exclusively before invoking the legacy quota transaction.
  // EEXIST never reaches writePlanFile's cleanup and cannot remove another upload.
  const handle = await open(destination, 'wx', 0o600);
  try {
    await writePlanFile(db, organizationId, destination, buffer.length, () =>
      handle.writeFile(buffer),
    );
  } catch (error) {
    await handle.close();
    // Also covers COMMIT failures after the quota callback returned successfully.
    await unlink(destination).catch((cleanupError: NodeJS.ErrnoException) => {
      if (cleanupError.code !== 'ENOENT')
        throw new Error('Upload cleanup failed', { cause: error });
    });
    throw error;
  }
  await handle.close();
}
