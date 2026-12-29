const fs = require('fs'),
  { spawnSync } = require('child_process');
fs.mkdirSync('/feature/packages/shared', { recursive: true });
fs.cpSync('/workspace/packages/shared/src', '/feature/packages/shared/src', { recursive: true });
fs.symlinkSync('/app/node_modules', '/feature/node_modules', 'dir');
fs.symlinkSync('/app/packages/shared/node_modules', '/feature/packages/shared/node_modules', 'dir');
fs.copyFileSync('/workspace/packages/shared/package.json', '/feature/packages/shared/package.json');
const config = JSON.parse(fs.readFileSync('/workspace/packages/shared/tsconfig.json'));
config.extends = '/workspace/packages/config/tsconfig.base.json';
config.compilerOptions = {
  ...config.compilerOptions,
  outDir: '/output',
  rootDir: './src',
  declarationMap: false,
};
fs.writeFileSync('/feature/packages/shared/tsconfig.json', JSON.stringify(config));
const r = spawnSync(
  'node',
  ['/app/node_modules/typescript/bin/tsc', '-p', '/feature/packages/shared/tsconfig.json'],
  { encoding: 'utf8', timeout: 150000, maxBuffer: 8e6 },
);
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
process.exitCode = r.status === 0 ? 0 : 1;
