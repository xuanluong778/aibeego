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
  "find packages/shared/src packages/database/src packages/database/prisma apps/api/src -type f \\( -name '*.ts' -o -name '*.prisma' -o -name '*.sql' \\) -exec sed -i 's/\\r$//' {} + && sed -i 's/\\r$//' apps/web/next.config.js",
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
  'apps/api/src/landing-pages/landing-pages.service.ts',
]);

// Verify zero new ESLint errors in edited range 320-360 of landing-page-lifecycle.ts (pre-existing errors at lines 15/996/1007 are untouched)
const lifecycleLint = spawnSync(
  'pnpm',
  ['exec', 'eslint', '-f', 'json', 'packages/shared/src/landing-page-lifecycle.ts'],
  { cwd: '/app', encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
);
const parsedLifecycle = JSON.parse(lifecycleLint.stdout || '[]');
const ourLifecycleErrors = (parsedLifecycle[0]?.messages || []).filter(
  (m) => m.severity === 2 && m.line >= 320 && m.line <= 360,
);
if (ourLifecycleErrors.length > 0) {
  console.error('ESLint errors in modified landing-page-lifecycle.ts lines 320-360:', ourLifecycleErrors);
  process.exit(1);
}

// Verify Next.js config loads and web TypeScript compiles cleanly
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

console.log('COMPILE_LINT_TSC_OK');
