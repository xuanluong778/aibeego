const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({ root, port: 4396, output: path.join(root, 'tmp/test-lab-lp-ai-p0-local'), suites: [
  { id: 'lp-ai-evidence-capture', title: 'Evidence · Chụp response provider trước sửa', count: 1, kind: 'ui', worker: 'lp-ai-p0-local-worker.cjs', runtime: '--capture-only', description: 'Diagnostic only: actual provider response/evidence; not a passing content generation acceptance test.' },
  { id: 'lp-ai-p0-local', title: 'P0 · Website local8080 + AI thật + copy cô lập', count: 4, kind: 'ui', worker: 'lp-ai-p0-local-worker.cjs', description: 'Deployed Next production UI; real provider via actual API service child with memory credit fixture; copy autosave isolated. No website DB writes/publish/Meta.' },
] }).listen().then(console.log).catch(e => { console.error(e); process.exitCode = 1; });
