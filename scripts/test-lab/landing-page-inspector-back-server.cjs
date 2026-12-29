const path = require('node:path'),
  { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4374,
  output: path.join(root, 'tmp/test-lab-inspector-back'),
  suites: [
    {
      id: 'landing-page-inspector-back',
      title: 'Builder: nút mũi tên quay lại đối diện nút X ở sidebar phải',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-inspector-back-worker.cjs',
    },
    {
      id: 'landing-page-builder-ux',
      title: 'Builder: hồi quy Section mặc định, cột con và kéo thả',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-builder-ux-worker.cjs',
    },
    {
      id: 'landing-page-inspector-back-deployed',
      title: 'Builder (localhost:8080): kiểm chứng nút quay lại & hồi quy sau cập nhật aibeego-web',
      count: 9,
      kind: 'ui',
      worker: 'landing-page-inspector-back-deployed-worker.cjs',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
