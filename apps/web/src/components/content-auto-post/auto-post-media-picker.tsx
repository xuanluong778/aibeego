'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiUpload } from '@/lib/api-client';
import { formatMutationError } from '@/lib/format-mutation-error';

const VIDEO_EXT_RE = /\.(mp4|mov|webm)(\?|#|$)/i;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

type UploadResponse = {
  url: string;
  path: string;
  mediaType: 'image' | 'video';
  filename: string;
  size: number;
};

export function isAutoPostVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  return VIDEO_EXT_RE.test(url.trim());
}

/** Shared image/video upload + URL input for Auto Post Facebook panels. */
export function AutoPostMediaPicker({
  value,
  onChange,
  disabled = false,
  locale = 'vi',
  inputId,
  label,
}: {
  value: string;
  onChange: (nextUrl: string) => void;
  disabled?: boolean;
  locale?: 'vi' | 'en';
  inputId?: string;
  label?: string;
}) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<'image' | 'video' | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadedName, setUploadedName] = useState('');

  const isEn = locale === 'en';
  const isVideo = isAutoPostVideoUrl(value);

  const handleFile = async (file: File | undefined, kind: 'image' | 'video') => {
    if (!file) return;
    setUploadError('');

    const maxBytes = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      const maxMb = Math.round(maxBytes / (1024 * 1024));
      setUploadError(
        isEn ? `File exceeds ${maxMb}MB limit.` : `File vượt quá dung lượng tối đa ${maxMb}MB.`,
      );
      return;
    }

    setUploading(kind);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiUpload<UploadResponse>('/auto-post/media/upload', fd);
      onChange(res.url);
      setUploadedName(res.filename || file.name);
    } catch (err) {
      setUploadError(formatMutationError(err));
    } finally {
      setUploading(null);
    }
  };

  const handleClear = () => {
    onChange('');
    setUploadedName('');
    setUploadError('');
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      <Label htmlFor={inputId}>
        {label ?? (isEn ? 'Image or Video (optional)' : 'Hình ảnh hoặc Video đính kèm (tùy chọn)')}
      </Label>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        disabled={disabled || Boolean(uploading)}
        onChange={(e) => {
          const f = e.target.files?.[0];
          void handleFile(f, 'image');
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        className="hidden"
        disabled={disabled || Boolean(uploading)}
        onChange={(e) => {
          const f = e.target.files?.[0];
          void handleFile(f, 'video');
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || Boolean(uploading)}
          onClick={() => imageInputRef.current?.click()}
        >
          {uploading === 'image' ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="mr-1.5 h-4 w-4" />
          )}
          {isEn ? 'Upload image' : 'Tải hình ảnh'}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || Boolean(uploading)}
          onClick={() => videoInputRef.current?.click()}
        >
          {uploading === 'video' ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <Video className="mr-1.5 h-4 w-4" />
          )}
          {isEn ? 'Upload video' : 'Tải video lên'}
        </Button>

        {value.trim() ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            disabled={disabled || Boolean(uploading)}
            onClick={handleClear}
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" />
            {isEn ? 'Remove' : 'Xóa media'}
          </Button>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        {isEn
          ? 'Supports JPG, PNG, GIF, WebP (max 10MB) or MP4, MOV, WebM video (max 50MB).'
          : 'Hỗ trợ ảnh JPG, PNG, GIF, WebP (tối đa 10MB) hoặc video MP4, MOV, WebM (tối đa 50MB).'}
      </p>

      {uploadError ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {uploadError}
        </p>
      ) : null}

      {uploadedName && value.trim() ? (
        <p className="text-xs font-medium text-emerald-700">
          {isVideo
            ? isEn
              ? 'Video ready: '
              : 'Video đã sẵn sàng: '
            : isEn
              ? 'Image ready: '
              : 'Ảnh đã sẵn sàng: '}
          {uploadedName}
        </p>
      ) : null}

      <Input
        id={inputId}
        value={value}
        disabled={disabled || Boolean(uploading)}
        onChange={(e) => {
          setUploadedName('');
          onChange(e.target.value);
        }}
        placeholder={
          isEn
            ? 'Or paste direct image/video URL (https://...)'
            : 'Hoặc dán trực tiếp URL ảnh / video (https://...)'
        }
      />
    </div>
  );
}
