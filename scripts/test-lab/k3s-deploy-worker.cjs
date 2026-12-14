const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { emit } = require('./events.cjs');
const id = process.argv[2];
if (!/^[a-f0-9]{12}$/.test(id || '')) throw new Error('Invalid Test Lab run ID');
if (process.argv.includes('--cleanup-only')) {
  const temp = fs.realpathSync(os.tmpdir());
  const prefix = 'aibeego-k3s-contract-' + id + '-';
  try {
    for (const name of fs.readdirSync(temp).filter(name => name.startsWith(prefix))) {
      const target = fs.realpathSync(path.join(temp, name));
      if (path.dirname(target) !== temp || !path.basename(target).startsWith(prefix)) throw new Error('Unsafe cleanup path');
      fs.rmSync(target, { recursive: true, force: true });
    }
    const remaining = fs.readdirSync(temp).filter(name => name.startsWith(prefix));
    if (remaining.length) throw new Error('Fixture directories remain');
    emit({ type: 'cleanup', status: 'PASS', expected: { fixtureDirectories: [], websiteWrites: false }, actual: { fixtureDirectories: remaining, websiteWrites: false } });
  } catch (error) {
    emit({ type: 'cleanup', status: 'FAILED', actual: error.message });
    process.exitCode = 1;
  }
  return;
}
const child = spawn(process.platform === 'win32' ? 'python' : 'python3',
  ['-B', path.resolve(__dirname, '../../deploy/k3s/contract.py'), id],
  { stdio: 'inherit', windowsHide: true });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
