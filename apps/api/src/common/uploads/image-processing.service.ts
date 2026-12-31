import { BadRequestException, Logger, ServiceUnavailableException } from '@nestjs/common';
import sharp, { type Metadata } from 'sharp';
import { extname } from 'node:path';
import { pngAnimationFrames } from './png-animation';

export type ImagePurpose = 'avatar' | 'content' | 'hero' | 'artwork' | 'social' | 'preserve';
export type ImageInput = { buffer: Buffer; originalname: string; mimetype?: string };
export type ProcessedThumbnail = {
  buffer: Buffer;
  mime: 'image/webp';
  ext: '.webp';
  width: number;
  height: number;
  sizeBytes: number;
};
export type ProcessedImage = {
  buffer: Buffer;
  mime: string;
  ext: string;
  width: number;
  height: number;
  sizeBytes: number;
  originalBytes: number;
  optimized: boolean;
  animated: boolean;
  thumbnail?: ProcessedThumbnail | null;
};
export type ImageProcessOptions = {
  withThumbnail?: boolean;
};
export type ImageProcessingConfig = {
  enabled: boolean;
  quality: number;
  socialQuality: number;
  maxPixels: number;
  maxFrames: number;
  maxInputBytes: number;
  maxConcurrent: number;
  timeoutSeconds: number;
  avatarSize: number;
  contentSize: number;
  heroSize: number;
  thumbSize: number;
};
const formats: Record<string, { format: string; mime: string }> = {
  '.jpg': { format: 'jpeg', mime: 'image/jpeg' },
  '.jpeg': { format: 'jpeg', mime: 'image/jpeg' },
  '.png': { format: 'png', mime: 'image/png' },
  '.webp': { format: 'webp', mime: 'image/webp' },
  '.gif': { format: 'gif', mime: 'image/gif' },
};
function integer(env: NodeJS.ProcessEnv, key: string, fallback: number, min: number, max: number) {
  if (!env[key]?.trim()) return fallback;
  const value = Number(env[key]);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`Invalid ${key}`);
  return value;
}
export function imageProcessingConfig(env: NodeJS.ProcessEnv = process.env): ImageProcessingConfig {
  const enabled = env.IMAGE_OPTIMIZATION_ENABLED?.trim().toLowerCase() ?? 'true';
  if (!['true', 'false'].includes(enabled)) throw new Error('Invalid IMAGE_OPTIMIZATION_ENABLED');
  return {
    enabled: enabled === 'true',
    quality: integer(env, 'IMAGE_WEBP_QUALITY', 82, 75, 95),
    socialQuality: integer(env, 'IMAGE_JPEG_QUALITY', 90, 85, 95),
    maxPixels: integer(env, 'IMAGE_MAX_PIXELS', 24000000, 1000000, 40000000),
    maxFrames: integer(env, 'IMAGE_MAX_FRAMES', 60, 1, 120),
    maxInputBytes: 10 * 1024 * 1024,
    maxConcurrent: integer(env, 'IMAGE_MAX_CONCURRENT', 1, 1, 4),
    timeoutSeconds: integer(env, 'IMAGE_TIMEOUT_SECONDS', 15, 1, 30),
    avatarSize: integer(env, 'IMAGE_AVATAR_SIZE', 512, 128, 1024),
    contentSize: integer(env, 'IMAGE_CONTENT_SIZE', 1600, 800, 2560),
    heroSize: integer(env, 'IMAGE_HERO_SIZE', 1920, 1280, 3840),
    thumbSize: integer(env, 'IMAGE_THUMB_SIZE', 400, 160, 800),
  };
}

/** One instance per API process, shared by every upload route. No unbounded buffer queue. */
export class ImageProcessingService {
  private active = 0;
  private readonly logger = new Logger(ImageProcessingService.name);
  constructor(readonly config: ImageProcessingConfig = imageProcessingConfig()) {
    // API currently has no other Sharp consumers. Bound libvips threads/cache too.
    sharp.concurrency(1);
    sharp.cache({ memory: 16, files: 0, items: 32 });
  }

  async process(
    input: ImageInput,
    purpose: ImagePurpose,
    options: ImageProcessOptions = {},
  ): Promise<ProcessedImage> {
    if (!input.buffer?.length || input.buffer.length > this.config.maxInputBytes)
      throw new BadRequestException('Ảnh rỗng hoặc vượt dung lượng tối đa 10MB');
    const ext = extname(input.originalname).toLowerCase(),
      rule = formats[ext];
    if (
      !rule ||
      (input.mimetype &&
        input.mimetype !== 'application/octet-stream' &&
        input.mimetype !== rule.mime &&
        !(rule.mime === 'image/jpeg' && input.mimetype === 'image/jpg'))
    )
      throw new BadRequestException('Định dạng ảnh không hợp lệ');
    const b = input.buffer;
    const signature =
      rule.format === 'jpeg'
        ? b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
        : rule.format === 'png'
          ? b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
          : rule.format === 'gif'
            ? ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('ascii'))
            : b.length >= 12 &&
              b.toString('ascii', 0, 4) === 'RIFF' &&
              b.toString('ascii', 8, 12) === 'WEBP';
    if (!signature) throw new BadRequestException('Nội dung file không khớp định dạng ảnh');
    if (this.active >= this.config.maxConcurrent)
      throw new ServiceUnavailableException('Đang xử lý nhiều ảnh, vui lòng thử lại sau.');
    this.active++;
    const started = Date.now();
    try {
      const source = () =>
        sharp(input.buffer, {
          animated: true,
          failOn: 'warning',
          limitInputPixels: this.config.maxPixels,
        }).timeout({ seconds: this.config.timeoutSeconds });
      const meta = await source().metadata();
      const pngFrames =
        meta.format === 'png'
          ? pngAnimationFrames(input.buffer, meta.width || 0, meta.height || 0)
          : 0;
      this.validateMetadata(meta, rule.format, pngFrames);
      const animated = (meta.pages || 1) > 1 || pngFrames > 0;
      const original = (): ProcessedImage => ({
        buffer: input.buffer,
        mime: rule.mime,
        ext,
        width: meta.width!,
        height: meta.pageHeight || meta.height!,
        sizeBytes: input.buffer.length,
        originalBytes: input.buffer.length,
        optimized: false,
        animated,
      });
      const finish = async (result: ProcessedImage, reason: string): Promise<ProcessedImage> => {
        if (options.withThumbnail && this.config.enabled) {
          result.thumbnail = await this.encodeThumbnail(result.buffer, result.width, result.height);
        }
        this.logger.debug({
          event: 'image.processed',
          purpose,
          reason,
          inputBytes: input.buffer.length,
          outputBytes: result.sizeBytes,
          thumbBytes: result.thumbnail?.sizeBytes ?? 0,
          elapsedMs: Date.now() - started,
        });
        return result;
      };
      if (!this.config.enabled || purpose === 'preserve' || animated) {
        // Decode GIF/WebP frames; APNG keeps bytes after default-image decode and
        // bounded chunk/frame validation (libvips does not decode its extra frames).
        await source().stats();
        return await finish(
          original(),
          !this.config.enabled ? 'disabled' : animated ? 'animation' : 'preserve',
        );
      }
      const limit =
        purpose === 'avatar'
          ? this.config.avatarSize
          : purpose === 'content'
            ? this.config.contentSize
            : purpose === 'hero'
              ? this.config.heroSize
              : undefined;
      let pipeline = source().autoOrient().toColourspace('srgb');
      if (limit)
        pipeline = pipeline.resize(limit, limit, { fit: 'inside', withoutEnlargement: true });
      // Unknown landing artwork may be text/QR; do not resize or use lossy encoding.
      const lossless = purpose === 'artwork' || Boolean(meta.hasAlpha) || meta.format === 'gif';
      let outputExt: string, mime: string;
      if (purpose === 'social') {
        if (meta.format === 'jpeg' && !meta.hasAlpha) {
          pipeline = pipeline.jpeg({
            quality: this.config.socialQuality,
            mozjpeg: true,
            chromaSubsampling: '4:4:4',
          });
          outputExt = '.jpg';
          mime = 'image/jpeg';
        } else {
          pipeline = pipeline.png({ compressionLevel: 9, palette: false });
          outputExt = '.png';
          mime = 'image/png';
        }
      } else {
        pipeline = pipeline.webp({ quality: this.config.quality, lossless, effort: 4 });
        outputExt = '.webp';
        mime = 'image/webp';
      }
      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
      // Reuse only metadata-free, already upright input satisfying the size policy.
      const clean =
        !meta.exif &&
        !meta.xmp &&
        !meta.iptc &&
        !meta.icc &&
        (!meta.orientation || meta.orientation === 1);
      const correctSize = !limit || (meta.width! <= limit && meta.height! <= limit);
      const socialCompatible = purpose !== 'social' || ['jpeg', 'png'].includes(meta.format!);
      if (data.length >= input.buffer.length && clean && correctSize && socialCompatible)
        return await finish(original(), 'already-small');
      const result: ProcessedImage = {
        buffer: data,
        mime,
        ext: outputExt,
        width: info.width,
        height: info.height,
        sizeBytes: data.length,
        originalBytes: input.buffer.length,
        optimized: true,
        animated: false,
      };
      return await finish(result, 'encoded');
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      this.logger.warn({ event: 'image.rejected', purpose, elapsedMs: Date.now() - started });
      throw new BadRequestException('Không thể xử lý ảnh: tệp hỏng hoặc vượt giới hạn ảnh.');
    } finally {
      this.active--;
    }
  }

  private async encodeThumbnail(
    buffer: Buffer,
    sourceWidth: number,
    sourceHeight: number,
  ): Promise<ProcessedThumbnail | null> {
    const thumbLimit = this.config.thumbSize;
    if (buffer.length <= 4096 && sourceWidth <= thumbLimit && sourceHeight <= thumbLimit) {
      return null;
    }
    try {
      const { data, info } = await sharp(buffer, {
        animated: false,
        failOn: 'warning',
        limitInputPixels: this.config.maxPixels,
      })
        .timeout({ seconds: this.config.timeoutSeconds })
        .autoOrient()
        .toColourspace('srgb')
        .resize(thumbLimit, thumbLimit, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: Math.min(this.config.quality, 78), effort: 4 })
        .toBuffer({ resolveWithObject: true });

      const oversizedForSmallInput =
        sourceWidth <= thumbLimit &&
        sourceHeight <= thumbLimit &&
        data.length >= Math.floor(buffer.length * 0.85);
      if (data.length >= buffer.length || oversizedForSmallInput) {
        return null;
      }
      return {
        buffer: data,
        mime: 'image/webp',
        ext: '.webp',
        width: info.width,
        height: info.height,
        sizeBytes: data.length,
      };
    } catch {
      // Never block main image upload if thumbnail sidecar encoding fails.
      return null;
    }
  }

  private validateMetadata(meta: Metadata, format: string, pngFrames = 0) {
    const frames = Math.max(meta.pages || 1, pngFrames),
      height = meta.pageHeight || meta.height || 0;
    if (
      meta.format !== format ||
      !meta.width ||
      !height ||
      frames > this.config.maxFrames ||
      meta.width * height * frames > this.config.maxPixels
    )
      throw new BadRequestException('Ảnh không hợp lệ hoặc vượt giới hạn pixel/frame');
  }
}

let shared: ImageProcessingService | undefined;
export function imageProcessor(): ImageProcessingService {
  return (shared ??= new ImageProcessingService());
}
