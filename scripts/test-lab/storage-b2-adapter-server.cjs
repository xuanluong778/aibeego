const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4442,
  output: path.join(root, 'tmp/test-lab-storage-b2-adapter'),
  suites: [
    {
      id: 'storage-b2-adapter-source',
      title: 'Storage P2 (Source): Unified StorageService (Local/B2/R2), SigV4, DB Quota, Multi-Tenant & Auto-Post/LP',
      count: 7,
      kind: 'unit',
      worker: 'storage-b2-adapter/source-worker.cjs',
    },
    {
      id: 'storage-b2-adapter-local',
      title: 'Storage P2 (localhost:8080): kiểm chứng migration media_assets, StorageService DI & tương thích local',
      count: 4,
      kind: 'ui',
      worker: 'storage-b2-adapter/local-worker.cjs',
      runtime: 'local',
    },
  ],
})
  .listen()
  .then((origin) => console.log('READY ' + origin))
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
