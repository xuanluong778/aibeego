const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4429,
  output: path.join(root, 'tmp/test-lab-header-dropdown-zindex'),
  suites: [
    {
      id: 'header-dropdown-zindex-source',
      title: 'Header góc phải (Source): z-index cao nhất cho menu Quản trị viên, Tin nhắn và Thông báo',
      count: 5,
      kind: 'ui',
      worker: 'header-dropdown-zindex/worker.cjs',
      runtime: 'source',
    },
    {
      id: 'header-dropdown-zindex-local',
      title: 'Header góc phải (localhost:8080): kiểm chứng Next.js production sau cập nhật marketingspa-web',
      count: 5,
      kind: 'ui',
      worker: 'header-dropdown-zindex/worker.cjs',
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
