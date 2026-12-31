import type { PrismaClient } from '@marketingspa/database';
import { BadRequestException } from '@nestjs/common';
import { assertUploadFile, type UploadProfile } from './upload-policy';
import { imageProcessor, type ImagePurpose } from './image-processing.service';
import { assertPlanUploadBytes } from './plan-storage';

export type BufferedUpload = {
  buffer?: Buffer;
  originalname?: string;
  mimetype?: string;
  size?: number;
};

/** Called after resource authorization and before creating directories or taking quota locks. */
export async function prepareImageUpload(
  db: PrismaClient,
  organizationId: string,
  file: BufferedUpload | undefined,
  profile: UploadProfile,
  purpose: ImagePurpose,
  options?: { withThumbnail?: boolean },
) {
  if (!file?.buffer?.length) throw new BadRequestException('Thiếu file upload');
  const checked = assertUploadFile(profile, {
    ...file,
    size: Math.max(file.size || 0, file.buffer.length),
  });
  await assertPlanUploadBytes(db, organizationId, file.buffer.length);
  const image = await imageProcessor().process(
    {
      buffer: file.buffer,
      originalname: checked.originalName,
      mimetype: checked.mime,
    },
    purpose,
    options,
  );
  return { ...image, originalName: checked.originalName };
}
