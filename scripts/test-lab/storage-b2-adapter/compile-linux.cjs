const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function run(cmd, args, cwd = '/app') {
  console.log('>>', cmd, args.join(' '));
  const r = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    timeout: 240000,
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

run('sh', [
  '-c',
  "find packages/shared/src packages/database/src packages/database/prisma apps/api/src -type f \\( -name '*.ts' -o -name '*.prisma' -o -name '*.sql' \\) -exec sed -i 's/\\r$//' {} +",
]);

run('pnpm', ['exec', 'prisma', 'validate', '--schema=packages/database/prisma/schema.prisma']);
run('pnpm', ['exec', 'prisma', 'generate', '--schema=packages/database/prisma/schema.prisma']);
run('pnpm', ['--filter', '@marketingspa/shared', 'build']);
run('pnpm', ['--filter', '@marketingspa/database', 'build']);
run('pnpm', ['--filter', '@marketingspa/api', 'build']);

run('pnpm', [
  'exec',
  'eslint',
  'apps/api/src/common/storage/storage.types.ts',
  'apps/api/src/common/storage/storage.config.ts',
  'apps/api/src/common/storage/s3-v4-client.ts',
  'apps/api/src/common/storage/local-storage.adapter.ts',
  'apps/api/src/common/storage/s3-storage.adapter.ts',
  'apps/api/src/common/storage/storage.service.ts',
  'apps/api/src/common/storage/storage.module.ts',
  'apps/api/src/common/storage/index.ts',
  'apps/api/src/common/uploads/plan-storage.ts',
  'apps/api/src/common/middleware/authenticated-uploads.middleware.ts',
  'apps/api/src/landing-pages/landing-pages.service.ts',
  'apps/api/src/auto-post/auto-post-meta.service.ts',
  'apps/api/src/app.module.ts',
  'apps/api/src/main.ts',
]);

// Run eslint with --fix check? Instead, auto-fix formatting ONLY inside /app on storage files if needed
// (auto-post.service.ts has pre-existing prettier diffs around lines 543-562 and 829-847; verify zero new errors on modified range 1-220)
const autoPostLint = spawnSync(
  'pnpm',
  ['exec', 'eslint', '-f', 'json', 'apps/api/src/auto-post/auto-post.service.ts'],
  { cwd: '/app', encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
);
const parsedAutoPost = JSON.parse(autoPostLint.stdout || '[]');
const ourAutoPostErrors = (parsedAutoPost[0]?.messages || []).filter(
  (m) => m.severity === 2 && m.line <= 220,
);
if (ourAutoPostErrors.length > 0) {
  console.error('ESLint errors in modified auto-post.service.ts lines 1-220:', ourAutoPostErrors);
  process.exit(1);
}

const prismaGeneratedSrc = spawnSync(
  'sh',
  ['-c', "find /app/node_modules/.pnpm -type d -path '*/node_modules/.prisma/client' | head -1"],
  { encoding: 'utf8' },
).stdout.trim();
if (!prismaGeneratedSrc) {
  throw new Error('Could not locate generated .prisma/client');
}

fs.mkdirSync('/output/prisma-client', { recursive: true });
fs.mkdirSync('/output/database-dist', { recursive: true });
fs.mkdirSync('/output/shared-dist', { recursive: true });
fs.mkdirSync('/output/api-dist', { recursive: true });

fs.cpSync(prismaGeneratedSrc, '/output/prisma-client', { recursive: true });
fs.cpSync('/app/packages/database/dist', '/output/database-dist', { recursive: true });
fs.cpSync('/app/packages/shared/dist', '/output/shared-dist', { recursive: true });
fs.cpSync('/app/apps/api/dist', '/output/api-dist', { recursive: true });

console.log('COMPILE_AND_LINT_OK');
