const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');
const port = Number(process.env.TEST_LAB_PORT || 4452);

const suites = [
  {
    id: 'migration-b2-cutover-source',
    title:
      'Idempotent Local-to-B2 Migration (--dry-run, Checkpoint Resume, SHA-256, --switch-urls, --rollback-urls) & K3s/Runbook Contract',
    kind: 'unit',
    count: 5,
    worker: 'migration-b2-cutover/source-worker.cjs',
  },
  {
    id: 'migration-b2-cutover-local',
    title:
      'Local Live Migration (--dry-run Read-Only, Live Cycle, Media Library Dedup, SaaS Readiness & Baseline Comparison)',
    kind: 'ui',
    count: 4,
    worker: 'migration-b2-cutover/local-worker.cjs',
  },
];

const lab = createLab({
  root,
  output: path.join(root, 'tmp/test-lab-migration-b2-cutover'),
  port,
  suites,
});

lab.listen().then((origin) => {
  console.log('TEST_LAB_READY ' + origin);
});
