const path = require('node:path'),
  { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4423,
  output: path.join(root, 'tmp/test-lab-sidebar-section-insert'),
  suites: [
    {
      id: 'landing-page-sidebar-section-insert',
      title: 'Builder: thêm Section từ sidebar chèn đúng vị trí đang chọn (không nhảy xuống cuối trang)',
      count: 5,
      kind: 'ui',
      worker: 'landing-page-sidebar-section-insert-worker.cjs',
    },
    {
      id: 'landing-page-builder-ux',
      title: 'Builder: hồi quy Section mặc định, cột con và kéo thả',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-builder-ux-worker.cjs',
    },
    {
      id: 'landing-page-sidebar-section-insert-local',
      title: 'Builder (localhost:8080): kiểm chứng Next.js production sau cập nhật marketingspa-web',
      count: 6,
      kind: 'ui',
      worker: 'landing-page-sidebar-section-insert-deployed-worker.cjs',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
