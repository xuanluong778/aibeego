const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4385,
  output: path.join(root, 'tmp/test-lab-spa-home-brand'),
  suites: [
    {
      id: 'aibeego-spa-home-brand',
      title: 'Trang chủ Spa · màu cũ và header Đăng nhập',
      count: 5,
      kind: 'ui',
      worker: 'aibeego-spa-home-brand-worker.cjs',
      description:
        'HTTP/namespace assets, demo/FAQ, form, touch responsive và hồi quy login/register/API. Không ghi DB. Cleanup browser và baseline container/config ghi riêng.',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
