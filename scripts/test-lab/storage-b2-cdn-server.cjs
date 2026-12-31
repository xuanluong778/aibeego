const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');
const port = Number(process.env.TEST_LAB_PORT || 4449);

const suites = [
  {
    id: 'storage-b2-cdn-source',
    title: 'Backblaze B2 + Cloudflare CDN Integration (Source & Edge Contract)',
    kind: 'unit',
    count: 6,
    worker: 'storage-b2-cdn/source-worker.cjs',
  },
  {
    id: 'storage-b2-cdn-local',
    title: 'Backblaze B2 + Cloudflare CDN Local Live Check (localhost:8080)',
    kind: 'ui',
    count: 4,
    worker: 'storage-b2-cdn/local-worker.cjs',
  },
];

const lab = createLab({
  root,
  output: path.join(root, 'tmp/test-lab-storage-b2-cdn'),
  port,
  suites,
});

lab.listen().then((origin) => {
  console.log('TEST_LAB_READY ' + origin);
});
