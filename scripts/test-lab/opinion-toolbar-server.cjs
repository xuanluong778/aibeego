const path = require('path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4408,
  output: path.join(root, 'tmp/test-lab-opinion-toolbar'),
  suites: [
    {
      id: 'opinion-toolbar-source',
      title: 'Thanh nút Chính kiến · 6 nhóm UI nguồn cô lập',
      count: 6,
      kind: 'ui',
      worker: 'opinion-toolbar/worker.cjs',
      runtime: 'source',
    },
    {
      id: 'opinion-toolbar-local',
      title: 'Thanh nút Chính kiến · 6 nhóm Next production local8080',
      count: 6,
      kind: 'ui',
      worker: 'opinion-toolbar/worker.cjs',
      runtime: 'local',
    },
  ],
})
  .listen()
  .then((origin) => console.log('Trang kiểm thử: ' + origin))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
