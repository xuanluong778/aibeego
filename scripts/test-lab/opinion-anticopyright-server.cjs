const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');
const port = Number(process.env.TEST_LAB_PORT) || 4407;

createLab({
  root,
  port,
  output: path.join(root, 'tmp/test-lab-opinion-anticopyright-v2'),
  suites: [
    {
      id: 'opinion-upgrade-typecheck',
      title: 'Góc nhìn & Chính kiến · TypeScript noEmit (9 API + 5 Web · Chống bản quyền)',
      count: 1,
      kind: 'ui',
      worker: 'opinion-upgrade-worker.cjs',
      runtime: 'typecheck',
    },
    {
      id: 'opinion-upgrade-logic',
      title: 'Góc nhìn & Chính kiến · 9 case Giải mã Video, Chống Bản Quyền & AI Chính kiến 3 nhánh',
      count: 9,
      kind: 'ui',
      worker: 'opinion-upgrade-worker.cjs',
      runtime: 'logic',
    },
    {
      id: 'opinion-upgrade-regression',
      title: 'Góc nhìn & Chính kiến · Hồi quy 4 bộ test Opinion gốc',
      count: 4,
      kind: 'ui',
      worker: 'opinion-upgrade-worker.cjs',
      runtime: 'regression',
    },
    {
      id: 'opinion-upgrade-ui',
      title: 'Góc nhìn & Chính kiến · 6 case Giao diện 3 Bước, Link Video, Chống Bản Quyền & Cách ly Tab (8080)',
      count: 6,
      kind: 'ui',
      worker: 'opinion-upgrade-worker.cjs',
      runtime: 'ui',
    },
  ],
})
  .listen()
  .then((origin) => console.log('Trang kiểm thử: ' + origin))
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
