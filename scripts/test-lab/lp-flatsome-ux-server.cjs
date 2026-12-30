const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const evidence = require('./evidence.cjs');
evidence.atomic = require('./lp-canonical-rows/atomic.cjs')(
  evidence.atomic,
  path.join(root, 'tmp/test-lab-lp-flatsome-ux'),
);
const { createLab } = require('./lab-server.cjs');

const port = Number(process.env.TEST_LAB_PORT || 4438);

createLab({
  root,
  port,
  output: path.join(root, 'tmp/test-lab-lp-flatsome-ux'),
  suites: [
    {
      id: 'lp-rows-compile',
      title: 'Flatsome UX · Compile @marketingspa/shared trong Docker cô lập',
      count: 1,
      kind: 'unit',
      worker: 'lp-canonical-rows/worker.cjs',
    },
    {
      id: 'lp-flatsome-typecheck',
      title: 'Flatsome UX · TypeScript noEmit toàn bộ file Builder/Shared chỉnh sửa',
      count: 1,
      kind: 'unit',
      worker: 'lp-flatsome-ux-typecheck-worker.cjs',
    },
    {
      id: 'lp-flatsome-ui',
      title: 'Flatsome UX · 8 nhóm kiểm thử giao diện Flatsome & Text/Edge + (FLT01..FLT08)',
      count: 8,
      kind: 'ui',
      worker: 'lp-canonical-rows/ui-worker.cjs',
      runtime: 'flatsome',
    },
    {
      id: 'lp-flatsome-local-ui',
      title: 'Flatsome UX · 14 nhóm kiểm thử trực tiếp trên localhost:8080 sau khi build container',
      count: 14,
      kind: 'ui',
      worker: 'lp-flatsome-ux-local-worker.cjs',
    },
    {
      id: 'lp-rows-catalog',
      title: 'Hồi quy · 4 catalog/factory contracts (200 templates + 100 sections + Blank)',
      count: 4,
      kind: 'ui',
      worker: 'lp-canonical-rows/catalog-worker.cjs',
    },
    {
      id: 'lp-rows-directional',
      title: 'Hồi quy · 8 hướng chèn & ownership',
      count: 8,
      kind: 'unit',
      worker: 'lp-canonical-rows/worker.cjs',
    },
    {
      id: 'lp-rows-layout-ui',
      title: 'Hồi quy · 7 nhóm UI cây & chia cột (RUI01..RUI07)',
      count: 7,
      kind: 'ui',
      worker: 'lp-canonical-rows/ui-worker.cjs',
      runtime: 'layout',
    },
    {
      id: 'lp-rows-overlay-ui',
      title: 'Hồi quy · 8 nhóm UI dấu cộng 4 hướng (OVL01..OVL08)',
      count: 8,
      kind: 'ui',
      worker: 'lp-canonical-rows/ui-worker.cjs',
      runtime: 'overlay',
    },
    {
      id: 'lp-rows-native-ui',
      title: 'Hồi quy · 4 nhóm bảo toàn nội dung native 17 block types (NAT01..NAT04)',
      count: 4,
      kind: 'ui',
      worker: 'lp-canonical-rows/ui-worker.cjs',
      runtime: 'native',
    },
  ],
})
  .listen()
  .then((origin) => console.log('Trang kiểm thử: ' + origin))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
