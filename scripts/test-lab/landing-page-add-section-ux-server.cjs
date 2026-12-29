const path = require('node:path'),
  { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4372,
  output: path.join(root, 'tmp/test-lab-add-section-ux'),
  suites: [
    {
      id: 'landing-page-add-section-ux',
      title: 'Builder: + Section tự cuộn cuối, rê hiện + giữa, mở tab Thêm & 1-click Row preset',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-add-section-ux-worker.cjs',
    },
    {
      id: 'landing-page-builder-ux',
      title: 'Builder: hồi quy Section mặc định, cột con và kéo thả',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-builder-ux-worker.cjs',
    },
    {
      id: 'landing-page-add-section-ux-deployed',
      title: 'Builder (localhost:8080): kiểm chứng sau cập nhật aibeego-web',
      count: 9,
      kind: 'ui',
      worker: 'landing-page-add-section-ux-deployed-worker.cjs',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
