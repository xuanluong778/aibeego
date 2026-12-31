import {
  PlanPolicyError,
  organizationPlan,
  type Prisma,
  type PrismaClient,
} from '@marketingspa/database';
import { open, stat, unlink } from 'node:fs/promises';

export type ManagedStorageDriver = 'local' | 'b2' | 'r2';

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

async function computeUsedStorageBytes(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<number> {
  const files = await tx.planStoredFile.findMany({ where: { organizationId } });
  let used = 0;
  for (const file of files) {
    const driver = (file as { storageDriver?: string }).storageDriver ?? 'local';
    if (driver !== 'local') {
      // Cloud objects (Backblaze B2 / Cloudflare R2) do not exist on local Pod disk;
      // never call fs.stat() on them or delete their quota row on ENOENT.
      used += Number(file.sizeBytes);
      continue;
    }
    // Physical deletion of legacy local files releases quota on the next upload, including expired video workdirs.
    try {
      used += (await stat(file.path)).size;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      await tx.planStoredFile.delete({ where: { id: file.id } });
    }
  }
  return used;
}

function assertWithinPlanStorageBounds(
  definition: NonNullable<Awaited<ReturnType<typeof organizationPlan>>['definition']>,
  used: number,
  bytes: number,
) {
  const maxFile = definition.limits.uploadMb * 1024 * 1024;
  const maxStorage = definition.limits.storageMb * 1024 * 1024;
  if (bytes > maxFile || used + bytes > maxStorage) {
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
      const used = await computeUsedStorageBytes(tx, organizationId);
      assertWithinPlanStorageBounds(definition, used, expectedBytes);
      try {
        const result = await write();
        const bytes = (await stat(destination)).size;
        assertWithinPlanStorageBounds(definition, used, bytes);
        await tx.planStoredFile.create({
          data: {
            organizationId,
            path: destination,
            sizeBytes: BigInt(bytes),
            storageDriver: 'local',
          },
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

/**
 * Atomic quota-checked storage transaction for Unified Storage Service (Backblaze B2 / Cloudflare R2 / Local).
 * Checks per-file and total-org storage limits BEFORE writing to object storage, records PlanStoredFile +
 * optional MediaAsset inside the same advisory-locked DB transaction, and rolls back the remote object
 * if any DB step or transaction COMMIT fails.
 */
export async function writeManagedPlanObject<T>(
  db: PrismaClient,
  params: {
    organizationId: string;
    storageDriver: ManagedStorageDriver;
    storedPathKey: string;
    sizeBytes: number;
    findExisting?: (tx: Prisma.TransactionClient) => Promise<T | null>;
    put: () => Promise<T>;
    rollbackPut: () => Promise<void>;
    afterRecord?: (tx: Prisma.TransactionClient, putResult: T) => Promise<void>;
  },
): Promise<T> {
  let putCompleted = false;
  try {
    return await db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`plan-storage:${params.organizationId}`}))`;
        if (params.findExisting) {
          const existing = await params.findExisting(tx);
          if (existing !== null) {
            return existing;
          }
        }
        const { definition } = await organizationPlan(tx, params.organizationId);
        if (definition) {
          const used = await computeUsedStorageBytes(tx, params.organizationId);
          assertWithinPlanStorageBounds(definition, used, params.sizeBytes);
        }
        const result = await params.put();
        putCompleted = true;
        await tx.planStoredFile.create({
          data: {
            organizationId: params.organizationId,
            path: params.storedPathKey,
            sizeBytes: BigInt(params.sizeBytes),
            storageDriver: params.storageDriver,
          },
        });
        if (params.afterRecord) {
          await params.afterRecord(tx, result);
        }
        return result;
      },
      { timeout: 30000 },
    );
  } catch (error) {
    if (putCompleted) {
      await params.rollbackPut().catch(() => undefined);
    }
    throw error;
  }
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
