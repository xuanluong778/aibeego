import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '../common/interfaces/auth-user.interface';
import { SERVE_ALLOWED_EXT, SERVE_BLOCKED_EXT } from '../common/uploads/upload-policy';
import { extname } from 'path';

export function assertHrmDocumentPermission(
  user: AuthUser | undefined,
  organizationId: string,
  permission: 'hrm.document.read' | 'hrm.document.write',
) {
  if (
    !user ||
    user.organizationId !== organizationId ||
    user.accountScope === 'WORK_ONLY' ||
    !(['OWNER', 'SUPER_ADMIN'].includes(user.role) || user.permissions?.includes(permission))
  ) {
    throw new ForbiddenException('Không có quyền truy cập tài liệu nhân sự');
  }
}

function pathname(value: string): string {
  if (/^https?:\/\//i.test(value) || value.startsWith('/')) {
    try {
      return new URL(value, 'https://hrm-storage.invalid').pathname;
    } catch {
      return '';
    }
  }
  return value;
}

/** Existing absolute upload URLs are mapped to local storage, never fetched. */
export function hrmDocumentFileKey(
  organizationId: string,
  fileUrl: string,
  fileKey?: string | null,
) {
  const path = pathname(fileUrl);
  const prefix = `/uploads/hrm/${organizationId}/`;
  if (!path.startsWith(prefix)) throw new BadRequestException('File không thuộc hồ sơ nhân sự này');
  const filename = path.slice(prefix.length);
  const ext = extname(filename).toLowerCase();
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,220}$/.test(filename) ||
    filename.includes('..') ||
    !ext ||
    SERVE_BLOCKED_EXT.has(ext) ||
    !SERVE_ALLOWED_EXT.has(ext)
  ) {
    throw new BadRequestException('Đường dẫn file không hợp lệ');
  }
  const key = `hrm/${organizationId}/${filename}`;
  if (fileKey && fileKey !== key) throw new BadRequestException('Định danh file không khớp');
  return key;
}

export function isUploadDocumentUrl(value: string) {
  return pathname(value).startsWith('/uploads/');
}

/** External references remain links; they can never mint upload signatures. */
export function externalHrmDocumentUrl(value: string) {
  try {
    const url = new URL(value);
    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.pathname.startsWith('/uploads/') &&
      value.length <= 2000
    )
      return url.href;
  } catch {
    /* fail closed */
  }
  throw new BadRequestException('Dùng liên kết HTTPS hợp lệ hoặc tải file lên hồ sơ nhân viên');
}
