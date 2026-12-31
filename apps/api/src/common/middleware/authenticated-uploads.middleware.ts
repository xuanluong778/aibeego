import type { NextFunction, Request, Response } from 'express';
import { existsSync, createReadStream, statSync } from 'fs';
import { extname, normalize, resolve, sep } from 'path';
import { JwtService } from '@nestjs/jwt';
import {
  PUBLIC_MEDIA_EXT,
  PUBLIC_UPLOAD_PREFIX,
  SERVE_ALLOWED_EXT,
  SERVE_BLOCKED_EXT,
  contentTypeForExt,
} from '../uploads/upload-policy';
import { verifyUploadSignature } from '../uploads/upload-signed-url';
import type { StorageService } from '../storage/storage.service';

type JwtPayloadLite = {
  sub?: string;
  organizationId?: string;
  role?: string;
  sid?: string;
  type?: string;
  iat?: number;
  exp?: number;
};

/**
 * /uploads/* handler:
 * - public/{...} + image ext → public (safe media for <img>)
 * - work/hrm → resource APIs only (no generic signatures or Bearer downloads)
 * - other private → Bearer, HMAC ?exp=&sig=, legacy ?access_token= (deprecated)
 * Never serves executables / traversal.
 */
export function createAuthenticatedUploadsHandler(opts: {
  uploadsDir: string;
  jwt: JwtService;
  storage?: StorageService;
  authorize?: (payload: JwtPayloadLite) => Promise<boolean>;
}) {
  const root = resolve(opts.uploadsDir);

  return async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const rawPath = (req.path || '').replace(/^\/uploads\/?/, '');
      if (!rawPath || rawPath.includes('\0')) {
        res.status(400).json({ success: false, message: 'Invalid path' });
        return;
      }

      let decoded: string;
      try {
        decoded = decodeURIComponent(rawPath);
      } catch {
        res.status(400).json({ success: false, message: 'Invalid path encoding' });
        return;
      }
      const normalized = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
      if (normalized.includes('..')) {
        res.status(400).json({ success: false, message: 'Invalid path' });
        return;
      }

      const abs = resolve(root, normalized);
      if (abs !== root && !abs.startsWith(root + sep)) {
        res.status(400).json({ success: false, message: 'Invalid path' });
        return;
      }

      // Work and HR files must use their resource APIs, including old signed URLs.
      const firstDirectory = (normalized.replace(/\\/g, '/').split('/')[0] ?? '')
        .replace(/[. ]+$/, '')
        .toLowerCase();
      if (firstDirectory === 'work' || firstDirectory === 'hrm') {
        res.status(403).json({ success: false, message: 'Tải file qua tài nguyên được cấp quyền' });
        return;
      }
      const ext = extname(abs).toLowerCase();
      if (SERVE_BLOCKED_EXT.has(ext) || (ext && !SERVE_ALLOWED_EXT.has(ext))) {
        res.status(403).json({ success: false, message: 'File type not allowed' });
        return;
      }

      const isPublicMedia =
        normalized.replace(/\\/g, '/').startsWith(PUBLIC_UPLOAD_PREFIX) &&
        PUBLIC_MEDIA_EXT.has(ext);

      let authOk = isPublicMedia;

      if (!authOk) {
        const sigOk = verifyUploadSignature(
          normalized.replace(/\\/g, '/'),
          req.query.exp,
          req.query.sig,
        );
        if (sigOk) authOk = true;
      }

      let payload: JwtPayloadLite | null = null;
      if (!authOk) {
        const auth = req.headers.authorization;
        const bearer =
          typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
        const q = typeof req.query.access_token === 'string' ? req.query.access_token.trim() : '';
        if (q && !bearer) {
          res.setHeader('Deprecation', 'true');
          res.setHeader(
            'Link',
            '</docs/auth-session-file-access>; rel="deprecation"; type="text/markdown"',
          );
        }
        const token = bearer || q;
        if (!token) {
          res.status(401).json({ success: false, message: 'Unauthorized' });
          return;
        }
        try {
          payload = await opts.jwt.verifyAsync<JwtPayloadLite>(token);
        } catch {
          res.status(401).json({ success: false, message: 'Unauthorized' });
          return;
        }
        if (!payload?.organizationId || !payload.sub) {
          res.status(401).json({ success: false, message: 'Unauthorized' });
          return;
        }
        if (opts.authorize && !(await opts.authorize(payload))) {
          res.status(401).json({ success: false, message: 'Phiên đăng nhập không còn hợp lệ' });
          return;
        }
        // Enforce tenant isolation when accessing org-scoped private folders via Bearer JWT
        const segments = normalized.replace(/\\/g, '/').split('/');
        if (
          firstDirectory === 'auto-post' &&
          segments[1] &&
          segments[1] !== payload.organizationId
        ) {
          res
            .status(403)
            .json({ success: false, message: 'Không có quyền truy cập file tổ chức khác' });
          return;
        }
        authOk = true;
      }

      if (!existsSync(abs) || !statSync(abs).isFile()) {
        if (!isPublicMedia && firstDirectory === 'auto-post' && opts.storage?.isCloudDriver) {
          try {
            const cloud = await opts.storage.readCloudAutoPostMedia(
              `/uploads/${normalized.replace(/\\/g, '/')}`,
              payload?.organizationId,
            );
            if (cloud) {
              if (cloud.body.length > 50 * 1024 * 1024) {
                res.status(413).json({ success: false, message: 'File too large' });
                return;
              }
              res.setHeader('Content-Type', cloud.contentType || contentTypeForExt(ext));
              res.setHeader('X-Content-Type-Options', 'nosniff');
              res.setHeader('Cache-Control', 'private, no-store');
              res.setHeader('Content-Length', String(cloud.body.length));
              res.end(cloud.body);
              return;
            }
          } catch (err) {
            const status = (err as { status?: number })?.status;
            if (status === 403) {
              res.status(403).json({ success: false, message: 'Forbidden' });
              return;
            }
          }
        }
        res.status(404).json({ success: false, message: 'Not found' });
        return;
      }

      const st = statSync(abs);
      if (st.size > 50 * 1024 * 1024) {
        res.status(413).json({ success: false, message: 'File too large' });
        return;
      }

      res.setHeader('Content-Type', contentTypeForExt(ext));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', isPublicMedia ? 'public, max-age=3600' : 'private, no-store');
      res.setHeader('Content-Length', String(st.size));
      createReadStream(abs).pipe(res);
    } catch {
      res.status(500).json({ success: false, message: 'Upload serve error' });
    }
  };
}
