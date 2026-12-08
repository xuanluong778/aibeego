const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = process.argv[2];
const output = process.argv[3];
const store = path.join(root, 'node_modules/.pnpm');
const folder = prefix => fs.readdirSync(store).find(name => name.startsWith(prefix));
const tsc = path.join(store, folder('typescript@'), 'node_modules/typescript/lib/tsc.js');
const nest = path.join(store, folder('@nestjs+cli@'), 'node_modules/@nestjs/cli/bin/nest.js');
const next = path.join(store, folder('next@15.5.21'), 'node_modules/next/dist/bin/next');
const commands = [
  ['shared', root, [tsc, '-p', 'packages/shared/tsconfig.json'], 120000],
  ['database', root, [tsc, '-p', 'packages/database/tsconfig.json'], 120000],
  ['api', path.join(root, 'apps/api'), [nest, 'build', '-c', 'nest-cli.isolated.json'], 180000],
  ['worker', root, [tsc, '-p', 'apps/worker/tsconfig.json'], 120000],
  ['web-typecheck', root, [tsc, '-p', 'apps/web/tsconfig.json', '--noEmit'], 180000],
  ['web-build', path.join(root, 'apps/web'), [next, 'build'], 300000],
];
const results = [];
for (const [name, cwd, args, timeout] of commands.filter(([name]) => !process.env.CLEANUP_BUILD_STEPS || process.env.CLEANUP_BUILD_STEPS.split(',').includes(name))) {
  const start = Date.now();
  const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NODE_ENV: 'production', LP_RELEASE_BUILD: '1' } });
  const log = (r.stdout || '') + '\n' + (r.stderr || '') + (r.error ? '\n' + r.error.message : '');
  fs.writeFileSync(path.join(output, name + '.log'), log);
  results.push({ name, code: r.status, signal: r.signal, error: r.error?.code, durationMs: Date.now() - start, status: r.status === 0 ? 'PASS' : 'FAIL', tail: log.split('\n').slice(-12).join('\n') });
  fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
  console.log(name + '=' + (r.status === 0 ? 'PASS' : 'FAIL'));
}
