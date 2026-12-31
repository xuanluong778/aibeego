const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');
const port = Number(process.env.TEST_LAB_PORT || 4450);

const suites = [
  {
    id: 'image-opt-dedup-source',
    title: 'Sharp Image Optimization, 400px Thumbnails & Per-Org SHA-256 Dedup (Source & Real Linux Sharp)',
    kind: 'unit',
    count: 5,
    worker: 'image-opt-dedup/source-worker.cjs',
  },
  {
    id: 'image-opt-dedup-local',
    title: 'Sharp Image Optimization, Thumbnail & Dedup Local Live Check (localhost:8080)',
    kind: 'ui',
    count: 4,
    worker: 'image-opt-dedup/local-worker.cjs',
  },
];

const lab = createLab({
  root,
  output: path.join(root, 'tmp/test-lab-image-opt-dedup'),
  port,
  suites,
});

lab.listen().then((origin) => {
  console.log('TEST_LAB_READY ' + origin);
});
