const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: Number(process.env.TEST_LAB_PORT || 4479),
  output: path.join(root, 'tmp/test-lab-lp-thank-you-surface'),
  suites: [
    {
      id: 'lp-ty-surface-unit',
      title: 'Shared & Contract · Trang Cảm ơn toàn trang + đồng bộ mọi Form (sanitize, clone, applyPageLevelThankYouConfig, resolution)',
      count: 7,
      kind: 'unit',
      worker: 'lp-thank-you-surface/unit.cjs',
    },
    {
      id: 'lp-ty-surface-quality',
      title: 'Quality · ESLint, Prettier & TypeScript --noEmit (Shared + API + Web)',
      count: 1,
      kind: 'unit',
      worker: 'lp-thank-you-surface/quality.cjs',
    },
    {
      id: 'lp-ty-surface-local-build',
      title: 'Local Docker · Build & cập nhật scoped API + Web lên http://localhost:8080 (giữ nguyên DB & service khác)',
      count: 1,
      kind: 'unit',
      worker: 'lp-thank-you-surface/local-build.cjs',
    },
    {
      id: 'lp-ty-surface-local-ui',
      title: 'Local UI · Playwright kiểm thử Builder [Trang chính | Trang cảm ơn], đồng bộ nhiều Form & Public /p/[slug]/cam-on',
      count: 4,
      kind: 'ui',
      worker: 'lp-thank-you-surface/local-ui.cjs',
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
