const path = require('node:path'),
  { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4371,
  output: path.join(root, 'tmp/test-lab-builder-ux'),
  suites: [
    {
      id: 'landing-page-builder-ux',
      title: 'Builder: Section mặc định, cột con và kéo thả',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-builder-ux-worker.cjs',
    },
    {
      id: 'landing-page-builder-ux-deployed',
      title: 'Builder: kiểm chứng bản local sau cập nhật',
      count: 9,
      kind: 'ui',
      worker: 'landing-page-builder-ux-deployed-worker.cjs',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
