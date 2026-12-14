'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Video, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAutoPostMutations } from '@/hooks/use-auto-post';
import { formatMutationError } from '@/lib/format-mutation-error';
import { useT } from '@/i18n/i18n-provider';

const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm)$/i;

/**
 * Bộ chọn & tải ảnh/video đính kèm bài đăng Auto Post Fanpage.
 */
export function AutoPostMediaInput({
  id = 'auto-post-media-url',
  value,
  onChange,
  disabled,
}: {
  id?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const { uploadMedia } = useAutoPostMutations();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [uploadKind, setUploadKind] = useState<'image' | 'video' | null>(null);
  const [uploadError, setUploadError] = useState('');

  const isUploading = uploadMedia.isPending;

  const handleFileSelect = async (kind: 'image' | 'video', file: File | undefined) => {
    if (!file) return;
    setUploadError('');

    const name = file.name || '';
    if (kind === 'image') {
      if (!IMAGE_EXT_RE.test(name) && !file.type.startsWith('image/')) {
        setUploadError(t('facebookFlow.invalidMediaType'));
        return;
      }
      if (file.size > IMAGE_MAX_BYTES) {
        setUploadError(t('facebookFlow.imageTooLarge'));
        return;
      }
    } else {
      if (!VIDEO_EXT_RE.test(name) && !file.type.startsWith('video/')) {
        setUploadError(t('facebookFlow.invalidMediaType'));
        return;
      }
      if (file.size > VIDEO_MAX_BYTES) {
        setUploadError(t('facebookFlow.videoTooLarge'));
        return;
      }
    }

    setUploadKind(kind);
    try {
      const res = await uploadMedia.mutateAsync(file);
      onChange(res.url);
    } catch (e) {
      setUploadError(formatMutationError(e));
    } finally {
      setUploadKind(null);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{t('facebookFlow.mediaOptional')}</Label>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
        className="hidden"
        disabled={disabled || isUploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          void handleFileSelect('image', file);
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
        className="hidden"
        disabled={disabled || isUploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          void handleFileSelect('video', file);
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isUploading}
          onClick={() => imageInputRef.current?.click()}
        >
          {isUploading && uploadKind === 'image' ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="mr-1.5 h-4 w-4" />
          )}
          {isUploading && uploadKind === 'image'
            ? t('facebookFlow.uploadingMedia')
            : t('facebookFlow.uploadImage')}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isUploading}
          onClick={() => videoInputRef.current?.click()}
        >
          {isUploading && uploadKind === 'video' ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <Video className="mr-1.5 h-4 w-4" />
          )}
          {isUploading && uploadKind === 'video'
            ? t('facebookFlow.uploadingMedia')
            : t('facebookFlow.uploadVideo')}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">{t('facebookFlow.mediaSupportHint')}</p>

      <div className="relative">
        <Input
          id={id}
          value={value}
          onChange={(e) => {
            setUploadError('');
            onChange(e.target.value);
          }}
          placeholder={t('facebookFlow.mediaUrlPlaceholder')}
          disabled={disabled || isUploading}
          className={value ? 'pr-9' : undefined}
        />
        {value && !disabled && !isUploading && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={t('facebookFlow.mediaClear')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {uploadError && <p className="text-xs text-red-500">{uploadError}</p>}
    </div>
  );
}
