import { BadRequestException, NotFoundException } from '@nestjs/common';
import { mkdir, open, readFile, stat, unlink } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { contentTypeForExt, PUBLIC_UPLOAD_PREFIX } from '../uploads/upload-policy';
import { withSignedUploadUrl } from '../uploads/upload-signed-url';
import { normalizeObjectKey } from './storage.config';
import { sha256Hex } from './s3-v4-client';
import type {
  GetStorageObjectResult,
  HeadStorageObjectResult,
  PresignReadInput,
  PutStorageObjectInput,
  PutStorageObjectResult,
  StorageAdapter,
  StorageVisibility,
} from './storage.types';

export class LocalStorageAdapter implements StorageAdapter {
  readonly driver = 'local' as const;
  private readonly rootDir: string;

  constructor(
    uploadsDir: string,
    private readonly defaultPrivateTtlSeconds = 300,
  ) {
    this.rootDir = resolve(uploadsDir);
  }

  resolveAbsolutePath(
    visibility: StorageVisibility,
    rawKey: string,
  ): {
    absPath: string;
    normalizedKey: string;
    relFromUploads: string;
  } {
    const normalizedKey = normalizeObjectKey(rawKey);
    const pubPrefix = PUBLIC_UPLOAD_PREFIX.replace(/\/+$/, '');
    const relFromUploads =
      visibility === 'public'
        ? normalizedKey.startsWith(`${pubPrefix}/`)
          ? normalizedKey
          : `${pubPrefix}/${normalizedKey}`
        : normalizedKey;

    const absPath = resolve(this.rootDir, relFromUploads);
    if (absPath !== this.rootDir && !absPath.startsWith(this.rootDir + sep)) {
      throw new BadRequestException('Invalid local storage path');
    }
    return { absPath, normalizedKey, relFromUploads };
  }

  buildPublicUrl(normalizedKey: string): string {
    const { relFromUploads } = this.resolveAbsolutePath('public', normalizedKey);
    return `/uploads/${relFromUploads}`;
  }

  async putObject(input: PutStorageObjectInput): Promise<PutStorageObjectResult> {
    const computedSha = sha256Hex(input.body);
    if (input.sha256 && input.sha256.toLowerCase() !== computedSha) {
      throw new BadRequestException('Checksum SHA-256 không khớp nội dung upload');
    }
    const { absPath, normalizedKey } = this.resolveAbsolutePath(input.visibility, input.objectKey);
    await mkdir(dirname(absPath), { recursive: true });
    const handle = await open(absPath, 'wx', 0o600);
    try {
      await handle.writeFile(input.body);
    } catch (err) {
      await handle.close().catch(() => undefined);
      await unlink(absPath).catch(() => undefined);
      throw err;
    }
    await handle.close();

    return {
      driver: 'local',
      bucket: null,
      objectKey: normalizedKey,
      sizeBytes: input.body.length,
      sha256: computedSha,
      publicUrl: input.visibility === 'public' ? this.buildPublicUrl(normalizedKey) : null,
    };
  }

  async getObject(
    visibility: StorageVisibility,
    objectKey: string,
  ): Promise<GetStorageObjectResult> {
    const { absPath } = this.resolveAbsolutePath(visibility, objectKey);
    let body: Buffer;
    try {
      body = await readFile(absPath);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new NotFoundException('File không tồn tại trong kho lưu trữ');
      }
      throw err;
    }
    return {
      body,
      stream: Readable.from(body),
      contentType: contentTypeForExt(extname(absPath).toLowerCase()),
      sizeBytes: body.length,
      metadata: {},
    };
  }

  async headObject(
    visibility: StorageVisibility,
    objectKey: string,
  ): Promise<HeadStorageObjectResult> {
    const { absPath } = this.resolveAbsolutePath(visibility, objectKey);
    try {
      const st = await stat(absPath);
      if (!st.isFile()) return { exists: false };
      return {
        exists: true,
        sizeBytes: st.size,
        contentType: contentTypeForExt(extname(absPath).toLowerCase()),
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return { exists: false };
      }
      throw err;
    }
  }

  async deleteObject(visibility: StorageVisibility, objectKey: string): Promise<void> {
    const { absPath } = this.resolveAbsolutePath(visibility, objectKey);
    await unlink(absPath).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err;
    });
  }

  async createPresignedReadUrl(
    input: PresignReadInput,
  ): Promise<{ url: string; expiresAt: string }> {
    const { relFromUploads } = this.resolveAbsolutePath('private', input.objectKey);
    const ttl = Math.max(30, Math.floor(input.expiresInSeconds ?? this.defaultPrivateTtlSeconds));
    const url = withSignedUploadUrl(`/uploads/${relFromUploads}`, ttl);
    return {
      url,
      expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
    };
  }
}
