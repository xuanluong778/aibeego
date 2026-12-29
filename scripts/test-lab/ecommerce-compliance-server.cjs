const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4419,
  output: path.join(root, 'tmp/test-lab-ecommerce-compliance'),
  suites: [
    {
      id: 'ecom-logic',
      title: 'TMĐT 2026 · Logic pháp nhân, cổng thông báo & danh mục giá',
      count: 4,
      kind: 'unit',
      worker: 'ecommerce-compliance/unit-worker.cjs',
    },
    {
      id: 'ecom-typecheck',
      title: 'TMĐT 2026 · Full TypeScript & ESLint web',
      count: 2,
      kind: 'unit',
      worker: 'ecommerce-compliance/unit-worker.cjs',
    },
    {
      id: 'ecom-build',
      title: 'TMĐT 2026 · Build full Web & Spa Home images',
      count: 2,
      kind: 'unit',
      worker: 'ecommerce-compliance/unit-worker.cjs',
    },
    {
      id: 'ecom-candidate',
      title: 'TMĐT 2026 · 5 case Chromium trên candidate image',
      count: 5,
      kind: 'ui',
      worker: 'ecommerce-compliance/ui-worker.cjs',
      runtime: '--candidate',
    },
    {
      id: 'ecom-local',
      title: 'TMĐT 2026 · 5 case Chromium sau triển khai DEV localhost:8080',
      count: 5,
      kind: 'ui',
      worker: 'ecommerce-compliance/ui-worker.cjs',
      runtime: '--local',
    },
  ],
})
  .listen()
  .then((x) => console.log(x))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
