const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { emit } = require('./events.cjs');
const id = process.argv[2];
if (!/^[a-f0-9]{12}$/.test(id || '')) throw new Error('Invalid run ID');
if (process.argv.includes('--cleanup-only')) {
  const root = fs.realpathSync(os.tmpdir()), prefix = 'aibeego-vps-space-' + id + '-';
  try {
    for (const name of fs.readdirSync(root).filter(n => n.startsWith(prefix))) {
      const target = fs.realpathSync(path.join(root, name));
      if (path.dirname(target) !== root || !path.basename(target).startsWith(prefix)) throw new Error('Unsafe cleanup path');
      fs.rmSync(target, { recursive: true, force: true });
    }
    const remaining = fs.readdirSync(root).filter(n => n.startsWith(prefix));
    emit({ type: 'cleanup', status: remaining.length ? 'FAILED' : 'PASS', expected: { temporaryDirectories: [] }, actual: { temporaryDirectories: remaining } });
    process.exitCode = remaining.length ? 1 : 0;
  } catch (error) { emit({ type: 'cleanup', status: 'FAILED', actual: error.message }); process.exitCode = 1; }
  return;
}
const child = spawn(process.platform === 'win32' ? 'python' : 'python3',
  ['-B', path.join(__dirname, 'vps-dev-space-check.py'), id], { stdio: 'inherit', windowsHide: true });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
