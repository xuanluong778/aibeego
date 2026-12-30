const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4430,
  output: path.join(root, 'tmp/test-lab-credit-cost-optimization'),
  suites: [
    {
      id: 'credit-cost-optimization-source',
      title: 'Credit Economy (Source): tối ưu 16 định mức, trọn gói Landing Page và biên lợi nhuận SaaS',
      count: 5,
      kind: 'unit',
      worker: 'credit-cost-optimization/source-worker.cjs',
    },
    {
      id: 'credit-cost-optimization-local',
      title: 'Credit Economy (localhost:8080): kiểm chứng API, Worker, DB pricing và UI Quản trị Credit costs',
      count: 4,
      kind: 'ui',
      worker: 'credit-cost-optimization/local-worker.cjs',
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
