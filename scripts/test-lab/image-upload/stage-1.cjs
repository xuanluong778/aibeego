const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const {
  assertUploadFile,
  createUploadMulterOptions,
} = require('../../../apps/api/src/common/uploads/upload-policy.ts');
module.exports = [
  {
    title: 'Baseline toàn bộ web và quyền tải ảnh được giữ nguyên',
    input: { baseline: 'tmp/image-upload/baseline.json' },
    expected: { changed: [] },
    run: ({ root }) => {
      const b = JSON.parse(fs.readFileSync(path.join(root, 'tmp/image-upload/baseline.json')));
      return {
        changed: Object.entries(b.protected)
          .filter(
            ([f, hash]) =>
              !fs.existsSync(path.join(root, f)) ||
              crypto
                .createHash('sha256')
                .update(fs.readFileSync(path.join(root, f)))
                .digest('hex') !== hash,
          )
          .map(([f]) => f),
      };
    },
  },
  {
    title: 'Giới hạn ảnh đầu vào hiện có: 10 MiB, một file',
    input: { profile: 'image' },
    expected: { cap: 10485760, files: 1, oversizedRejected: true },
    run: () => {
      let oversizedRejected = false;
      try {
        assertUploadFile('image', {
          originalname: 'photo.jpg',
          mimetype: 'image/jpeg',
          size: 10485761,
        });
      } catch {
        oversizedRejected = true;
      }
      const p = createUploadMulterOptions('image');
      return { cap: p.limits.fileSize, files: p.limits.files, oversizedRejected };
    },
  },
  {
    title: 'Giữ chặn SVG và sai MIME trước xử lý',
    input: { files: ['x.svg', 'x.jpg (text/html)'] },
    expected: { rejected: 2 },
    run: () => {
      let rejected = 0;
      for (const f of [
        { originalname: 'x.svg', mimetype: 'image/svg+xml', size: 100 },
        { originalname: 'x.jpg', mimetype: 'text/html', size: 100 },
      ]) {
        try {
          assertUploadFile('image', f);
        } catch {
          rejected++;
        }
      }
      return { rejected };
    },
  },
  {
    title: 'Báo cáo khảo sát trỏ tới các nguồn và policy đã đọc',
    input: { report: 'docs/reports/sharp-image-upload-implementation.md' },
    expected: { sourcesExist: true, policy: true },
    run: ({ root }) => {
      const report = fs.readFileSync(
        path.join(root, 'docs/reports/sharp-image-upload-implementation.md'),
        'utf8',
      );
      const sources = [
        'common/uploads/upload-policy.ts',
        'common/uploads/plan-storage.ts',
        'landing-pages/landing-pages.service.ts',
        'auto-post/auto-post.service.ts',
        'work-management/work-collab.service.ts',
        'hrm/hrm-leave.service.ts',
        'content-marketing/content-ads-studio/studio.service.ts',
      ];
      return {
        sourcesExist: sources.every(
          (f) => report.includes(f) && fs.existsSync(path.join(root, 'apps/api/src', f)),
        ),
        policy: report.includes('Không nén mất dữ liệu giấy tờ'),
      };
    },
  },
];
