const path = require('path'),
  { createLab } = require('./lab-server.cjs'),
  root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4411,
  output: path.join(root, 'tmp/test-lab-content-ads-p0'),
  suites: [
    {
      id: 'ads-p0-design',
      title: 'G0 · Contract và baseline trước sửa',
      count: 1,
      kind: 'unit',
      worker: 'content-ads-p0/worker.cjs',
    },
    {
      id: 'ads-p0-scope',
      title: 'P0-01 · Sáu contract phạm vi nguồn',
      count: 6,
      kind: 'unit',
      worker: 'content-ads-p0/worker.cjs',
    },
    {
      id: 'ads-p0-scope-ui',
      title: 'P0-01 · Hai nhóm UI nguồn/phạm vi',
      count: 2,
      kind: 'ui',
      worker: 'content-ads-p0/ui-worker.cjs',
      runtime: 'scope',
    },
    {
      id: 'ads-p0-context',
      title: 'P0-02 · Mười hai contract ngữ cảnh',
      count: 12,
      kind: 'unit',
      worker: 'content-ads-p0/worker.cjs',
    },
    {
      id: 'ads-p0-rewrite',
      title: 'P0-03 · Tám contract bản sửa AI',
      count: 8,
      kind: 'unit',
      worker: 'content-ads-p0/worker.cjs',
    },
    {
      id: 'ads-p0-rewrite-ui',
      title: 'P0-03 · Hai nhóm apply/recheck/revert',
      count: 2,
      kind: 'ui',
      worker: 'content-ads-p0/ui-worker.cjs',
      runtime: 'rewrite',
    },
    {
      id: 'studio-final-regression',
      title: 'Hồi quy · 60 case Studio hiện hữu',
      count: 60,
      kind: 'unit',
      worker: 'studio-worker.cjs',
    },
    {
      id: 'ads-p0-compile',
      title: 'API typecheck/emit và Web typecheck',
      count: 2,
      kind: 'unit',
      worker: 'content-ads-p0/worker.cjs',
    },
    {
      id: 'ads-p0-build',
      title: 'Build API Studio và full Next production',
      count: 2,
      kind: 'unit',
      worker: 'content-ads-p0/worker.cjs',
    },
    {
      id: 'ads-p0-artifact',
      title: 'Candidate API · 26 contract trên compiled artifact',
      count: 26,
      kind: 'ui',
      worker: 'content-ads-p0/artifact-host.cjs',
      runtime: 'candidate',
    },
    {
      id: 'ads-p0-candidate-ui',
      title: 'Candidate Next · ba nhóm UI',
      count: 3,
      kind: 'ui',
      worker: 'content-ads-p0/ui-worker.cjs',
      runtime: 'candidate',
    },
    {
      id: 'ads-p0-local-artifact',
      title: 'Local API image · 26 contract compiled',
      count: 26,
      kind: 'ui',
      worker: 'content-ads-p0/artifact-host.cjs',
      runtime: 'local',
    },
    {
      id: 'ads-p0-local-ui',
      title: 'Local8080 · Studio và tab đối chứng',
      count: 3,
      kind: 'ui',
      worker: 'content-ads-p0/ui-worker.cjs',
      runtime: 'local',
    },
  ],
})
  .listen()
  .then((x) => console.log('Test Lab ' + x))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
