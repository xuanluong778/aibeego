const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: Number(process.env.TEST_LAB_PORT || 4441),
  output: path.join(root, 'tmp/test-lab-header-editing-dock'),
  suites: [
    {
      id: 'header-dock-logic',
      title: 'Header Dock · 6 unit tests (1 tab = 1 icon, tối đa 10, dirty/clear, scope, URL guard)',
      count: 6,
      kind: 'unit',
      worker: 'header-editing-dock/logic.cjs',
    },
    {
      id: 'header-dock-typecheck',
      title: 'Header Dock · TypeScript noEmit toàn bộ 23 file chỉnh sửa',
      count: 1,
      kind: 'unit',
      worker: 'header-editing-dock/typecheck-worker.cjs',
    },
    {
      id: 'header-dock-source-ui',
      title: 'Header Dock · 5 nhóm kiểm thử giao diện Source (chuyển tab, hover preview, X, Đóng tất cả, tối đa 10 icon)',
      count: 5,
      kind: 'ui',
      worker: 'header-editing-dock/ui-worker.cjs',
      runtime: 'source',
    },
    {
      id: 'header-dock-local-ui',
      title: 'Header Dock · 6 nhóm kiểm thử trực tiếp trên localhost:8080 sau khi build container',
      count: 6,
      kind: 'ui',
      worker: 'header-editing-dock/ui-worker.cjs',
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
