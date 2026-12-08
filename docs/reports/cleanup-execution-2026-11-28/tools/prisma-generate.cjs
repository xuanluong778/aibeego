const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = process.argv[2];
const output = process.argv[3];
const store = '/workspace/node_modules/.pnpm';
const cli = path.join(store, fs.readdirSync(store).find(x => x.startsWith('prisma@')), 'node_modules/prisma/build/index.js');
const client = path.join(store, fs.readdirSync(store).find(x => x.startsWith('@prisma+client@')), 'node_modules/@prisma/client');
const destination = path.join(root, 'generated-cleanup-client');
const schemaFile = path.join(root, 'packages/database/prisma/schema.cleanup.prisma');
const original = fs.readFileSync(path.join(root, 'packages/database/prisma/schema.prisma'), 'utf8');
fs.writeFileSync(schemaFile, original.replace(/(provider\s*=\s*"prisma-client-js")/, `$1\n  output = "${destination}"`));
fs.unlinkSync(path.join(root, 'node_modules'));
fs.mkdirSync(path.join(root, 'node_modules/@prisma'), { recursive: true });
fs.symlinkSync('/workspace/node_modules/.pnpm', path.join(root, 'node_modules/.pnpm'));
fs.symlinkSync(client, path.join(root, 'node_modules/@prisma/client'));
fs.symlinkSync('/workspace/node_modules/typescript', path.join(root, 'node_modules/typescript'));
const result = spawnSync(process.execPath, [cli, 'generate', '--schema', schemaFile, '--no-engine'], { cwd: root, encoding: 'utf8', timeout: 90000, env: { ...process.env, PRISMA_GENERATE_SKIP_AUTOINSTALL: '1', DATABASE_URL: 'postgresql://qa:qa@127.0.0.1:1/aibeego_cleanup_qa' } });
fs.writeFileSync(path.join(output, 'prisma-generate.log'), (result.stdout || '') + '\n' + (result.stderr || '') + (result.error?.message || ''));
fs.writeFileSync(path.join(output, 'prisma-generate.json'), JSON.stringify({ code: result.status, error: result.error?.code, status: result.status === 0 ? 'PASS' : 'FAIL', generatedIntoEphemeralContainerOnly: true, engine: 'not generated; typecheck/build validation only' }, null, 2));
if (result.status !== 0) process.exit(1);
for (const packageName of ['', 'apps/api', 'apps/worker', 'packages/database']) {
  const target = path.join(root, packageName, 'node_modules/@prisma/client');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target) || (() => { try { fs.lstatSync(target); return true; } catch { return false; } })()) fs.unlinkSync(target);
  fs.symlinkSync(destination, target);
}
console.log('Prisma client generated inside isolated container; workspace dependencies unchanged');
