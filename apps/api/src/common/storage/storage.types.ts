import type { Readable } from 'node:stream';

export type StorageDriver = 'local' | 'b2' | 'r2';
export type StorageVisibility = 'public' | 'private';

export type StorageModuleScope =
  'landing_page' | 'auto_post' | 'work' | 'hrm' | 'teleprompter' | 'template_pack';

export type PutStorageObjectInput = {
  visibility: StorageVisibility;
  objectKey: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
  contentDisposition?: string;
  sha256?: string;
  metadata?: Record<string, string>;
};

export type PutStorageObjectResult = {
  driver: StorageDriver;
  bucket: string | null;
  objectKey: string;
  sizeBytes: number;
  sha256: string;
  etag?: string;
  publicUrl: string | null;
  thumbObjectKey?: string | null;
  thumbPublicUrl?: string | null;
  thumbSizeBytes?: number;
  deduplicated?: boolean;
};

export type GetStorageObjectResult = {
  body: Buffer;
  stream: Readable;
  contentType: string;
  sizeBytes: number;
  etag?: string;
  metadata: Record<string, string>;
};

export type HeadStorageObjectResult = {
  exists: boolean;
  sizeBytes?: number;
  contentType?: string;
  etag?: string;
  metadata?: Record<string, string>;
};

export type PresignReadInput = {
  objectKey: string;
  expiresInSeconds?: number;
  responseContentDisposition?: string;
  responseContentType?: string;
  responseCacheControl?: string;
};

export interface StorageAdapter {
  readonly driver: StorageDriver;
  buildPublicUrl(normalizedKey: string): string;
  putObject(input: PutStorageObjectInput): Promise<PutStorageObjectResult>;
  getObject(visibility: StorageVisibility, objectKey: string): Promise<GetStorageObjectResult>;
  headObject(visibility: StorageVisibility, objectKey: string): Promise<HeadStorageObjectResult>;
  deleteObject(visibility: StorageVisibility, objectKey: string): Promise<void>;
  createPresignedReadUrl(input: PresignReadInput): Promise<{ url: string; expiresAt: string }>;
}
