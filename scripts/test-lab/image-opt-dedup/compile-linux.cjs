const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function run(cmd, args, cwd = '/app') {
  console.log('>>', cmd, args.join(' '));
  const r = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    timeout: 300000,
    maxBuffer: 16 * 1024 * 1024,
  });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0) {
    process.exit(r.status || 1);
  }
}

const syncDirs = [
  'packages/shared/src',
  'packages/database/src',
  'packages/database/prisma',
  'apps/api/src',
];
for (const rel of syncDirs) {
  fs.rmSync(path.join('/app', rel), { recursive: true, force: true });
  fs.cpSync(path.join('/workspace', rel), path.join('/app', rel), { recursive: true });
}
fs.copyFileSync('/workspace/apps/web/next.config.js', '/app/apps/web/next.config.js');
fs.cpSync('/workspace/apps/web/src', '/app/apps/web/src', { recursive: true });

run('sh', [
  '-c',
  "find packages/shared/src packages/database/src packages/database/prisma apps/api/src apps/web/src -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.prisma' -o -name '*.sql' \\) -exec sed -i 's/\\r$//' {} + && sed -i 's/\\r$//' apps/web/next.config.js",
]);

run('pnpm', ['exec', 'prisma', 'validate', '--schema=packages/database/prisma/schema.prisma']);
run('pnpm', ['exec', 'prisma', 'generate', '--schema=packages/database/prisma/schema.prisma']);
run('pnpm', ['--filter', '@marketingspa/shared', 'build']);
run('pnpm', ['--filter', '@marketingspa/database', 'build']);
run('pnpm', ['--filter', '@marketingspa/api', 'build']);

run('pnpm', [
  'exec',
  'eslint',
  'packages/shared/src/cdn-media.ts',
  'packages/shared/src/landing-page-html-import.ts',
  'packages/shared/src/index.ts',
  'apps/api/src/common/storage/storage.types.ts',
  'apps/api/src/common/storage/storage.config.ts',
  'apps/api/src/common/storage/s3-v4-client.ts',
  'apps/api/src/common/storage/local-storage.adapter.ts',
  'apps/api/src/common/storage/s3-storage.adapter.ts',
  'apps/api/src/common/storage/storage.service.ts',
  'apps/api/src/common/storage/storage.module.ts',
  'apps/api/src/common/storage/index.ts',
  'apps/api/src/common/uploads/image-processing.service.ts',
  'apps/api/src/common/uploads/prepare-image-upload.ts',
  'apps/api/src/common/uploads/plan-storage.ts',
  'apps/api/src/landing-pages/landing-pages.service.ts',
]);

// Verify ESLint on modified Web TSX files (zero errors allowed)
run('pnpm', [
  'exec',
  'eslint',
  'apps/web/src/components/landing-pages/landing-page-media-modal.tsx',
  'apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx',
  'apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-blank-starter-block.tsx',
  'apps/web/src/components/landing-pages/landing-page-restaurant-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-local-service-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-website-blocks.tsx',
  'apps/web/src/components/landing-pages/landing-page-industry-extras.tsx',
]);

for (const [relFile, minLine, maxLine] of [
  ['packages/shared/src/landing-page-lifecycle.ts', 185, 220],
  ['packages/shared/src/landing-page-template-content.ts', 155, 175],
  ['apps/web/src/components/landing-pages/landing-page-renderer.tsx', 2875, 2900],
]) {
  const r = spawnSync('pnpm', ['exec', 'eslint', '-f', 'json', relFile], {
    cwd: '/app',
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  const parsed = JSON.parse(r.stdout || '[]');
  const errs = (parsed[0]?.messages || []).filter(
    (m) => m.severity === 2 && m.line >= minLine && m.line <= maxLine,
  );
  if (errs.length > 0) {
    console.error(`ESLint errors in ${relFile} [${minLine}-${maxLine}]:`, errs);
    process.exit(1);
  }
}

run('pnpm', ['--filter', '@marketingspa/web', 'exec', 'tsc', '--noEmit']);

const prismaGeneratedSrc = spawnSync(
  'sh',
  ['-c', "find /app/node_modules/.pnpm -type d -path '*/node_modules/.prisma/client' | head -1"],
  { encoding: 'utf8' },
).stdout.trim();
if (!prismaGeneratedSrc) throw new Error('Could not locate .prisma/client');

fs.mkdirSync('/output/prisma-client', { recursive: true });
fs.mkdirSync('/output/database-dist', { recursive: true });
fs.mkdirSync('/output/shared-dist', { recursive: true });
fs.mkdirSync('/output/api-dist', { recursive: true });

fs.cpSync(prismaGeneratedSrc, '/output/prisma-client', { recursive: true });
fs.cpSync('/app/packages/database/dist', '/output/database-dist', { recursive: true });
fs.cpSync('/app/packages/shared/dist', '/output/shared-dist', { recursive: true });
fs.cpSync('/app/apps/api/dist', '/output/api-dist', { recursive: true });

console.log('P4_COMPILE_LINT_TSC_OK');
