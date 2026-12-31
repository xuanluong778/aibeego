const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');
const port = Number(process.env.TEST_LAB_PORT || 4451);

const suites = [
  {
    id: 'storage-resilience-security-source',
    title:
      'Storage Resilience (Retry/Backoff/Outage/Concurrency), Multi-Tenant RBAC, Soft-Delete & Purge (Source & Fault Injection)',
    kind: 'unit',
    count: 5,
    worker: 'storage-resilience-security/source-worker.cjs',
  },
  {
    id: 'storage-resilience-security-local',
    title:
      'Storage Resilience, Multi-Tenant Private Guards, Soft-Delete & UI Delete/Restore Local Live Check (localhost:8080)',
    kind: 'ui',
    count: 4,
    worker: 'storage-resilience-security/local-worker.cjs',
  },
];

const lab = createLab({
  root,
  output: path.join(root, 'tmp/test-lab-storage-resilience-security'),
  port,
  suites,
});

lab.listen().then((origin) => {
  console.log('TEST_LAB_READY ' + origin);
});
