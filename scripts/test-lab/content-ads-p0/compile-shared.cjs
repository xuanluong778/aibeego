const fs = require('fs'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  root = path.resolve(__dirname, '../../..');
const output = path.join(root, 'tmp/content-ads-p0-20261228/shared'),
  name = 'ads-p0-shared-types';
fs.mkdirSync(output, { recursive: true });
const r = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '--network',
    'none',
    '--name',
    name,
    '-v',
    root + ':/workspace:ro',
    '-v',
    output + ':/output',
    'aibeego9999-build:20261203-92e05e9',
    'node',
    '/workspace/scripts/test-lab/content-ads-p0/compile-shared-linux.cjs',
  ],
  { cwd: root, windowsHide: true, encoding: 'utf8', timeout: 180000, maxBuffer: 8e6 },
);
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
if (r.status !== 0) spawnSync('docker', ['rm', '-f', name], { windowsHide: true, stdio: 'ignore' });
process.exitCode = r.status === 0 ? 0 : 1;
