const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const plan = JSON.parse(fs.readFileSync(path.join(__dirname, 'plan.json'), 'utf8'));
const destination = process.argv[2] || '/results';
fs.mkdirSync(destination, { recursive: true });
let next = 0;
const results = [];
async function worker() {
  while (next < plan.length) {
    const script = plan[next++];
    const started = Date.now();
    const result = await new Promise((resolve) => {
      const child = spawn(process.execPath, [script], {
        cwd: '/workspace',
        env: { ...process.env, NODE_PATH: '/workspace/apps/api/node_modules:/workspace/packages/database/node_modules:/app/node_modules', DATABASE_URL: 'postgresql://qa:qa@127.0.0.1:1/aibeego_cleanup_qa', REDIS_URL: 'redis://127.0.0.1:1', ENCRYPTION_KEY: 'cleanup-offline-test-only-key-32ch' },
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const output = [];
      child.stdout.on('data', chunk => output.push(chunk));
      child.stderr.on('data', chunk => output.push(chunk));
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, Number(process.env.CLEANUP_TEST_TIMEOUT_MS || 20000));
      child.on('error', error => output.push(Buffer.from(error.message)));
      child.on('close', (code, signal) => {
        clearTimeout(timer);
        resolve({ script, code, signal, timedOut, durationMs: Date.now() - started, output: Buffer.concat(output).toString('utf8') });
      });
    });
    fs.writeFileSync(path.join(destination, path.basename(script) + '.log'), result.output);
    results.push({ ...result, output: undefined, status: result.code === 0 && !result.timedOut ? 'PASS' : 'FAIL', failureTail: result.code === 0 ? undefined : result.output.split('\n').slice(-16).join('\n') });
    fs.writeFileSync(path.join(destination, 'results.json'), JSON.stringify(results, null, 2));
    console.log(`${results.length}/${plan.length} ${result.code === 0 && !result.timedOut ? 'PASS' : 'FAIL'} ${script}`);
  }
}
Promise.all([worker(), worker()]).then(() => console.log(JSON.stringify({ total: results.length, passed: results.filter(r => r.status === 'PASS').length, failed: results.filter(r => r.status === 'FAIL').length })));
