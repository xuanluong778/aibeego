const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4383,
  output: path.join(root, 'tmp/test-lab-spa-home-code'),
  suites: [
    {
      id: 'aibeego-spa-home-preview',
      title: 'Trang chủ Spa · kiểm bản local 4390',
      count: 2,
      kind: 'ui',
      worker: 'aibeego-spa-home-preview-worker.cjs',
      description:
        'Kiểm artifact Next đã build và thao tác demo/form trên điện thoại 320/390 light/dark. Preview là server riêng có sẵn, giữ chạy cho người dùng; browser test được đóng và baseline kiểm riêng.',
    },
    {
      id: 'aibeego-spa-home-code',
      title: 'Trang chủ Spa · code Next.js thực tế',
      count: 5,
      kind: 'ui',
      worker: 'aibeego-spa-home-code-worker.cjs',
      description:
        'Build Next production cô lập, SSR/SEO/legal, điều hướng, demo, tư vấn email/tel và responsive light/dark. Không DB/website writes; cleanup và baseline ghi riêng.',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
