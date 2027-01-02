const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4478,
  output: path.join(root, 'tmp/test-lab-module-subnav-flush'),
  designFile: path.join(root, 'docs/test case/module-subnav-flush/TEST-DESIGN.md'),
  suites: [
    {
      id: 'module-subnav-flush-source',
      title: 'Flush Subnav · Source UI (0px gap, toàn web app & Content Studio)',
      count: 4,
      kind: 'ui',
      worker: 'module-subnav-flush/worker.cjs',
      runtime: 'source',
    },
    {
      id: 'module-subnav-flush-quality',
      title: 'Flush Subnav · ESLint, Prettier & TypeScript',
      count: 1,
      kind: 'ui',
      worker: 'module-subnav-flush/quality.cjs',
      runtime: 'quality',
    },
    {
      id: 'module-subnav-flush-local-build',
      title: 'Flush Subnav · Build & Deploy scoped Web localhost:8080',
      count: 1,
      kind: 'ui',
      worker: 'module-subnav-flush/local-build.cjs',
      runtime: 'build',
    },
    {
      id: 'module-subnav-flush-local-ui',
      title: 'Flush Subnav · Live localhost:8080 toàn bộ nhóm điều hướng',
      count: 3,
      kind: 'ui',
      worker: 'module-subnav-flush/local-ui.cjs',
      runtime: 'local',
    },
  ],
})
  .listen()
  .then(console.log);
