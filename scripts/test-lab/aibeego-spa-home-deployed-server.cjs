const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4384,
  output: path.join(root, 'tmp/test-lab-spa-home-deployed'),
  suites: [
    {
      id: 'aibeego-spa-home-deployed',
      title: 'Trang chủ Spa · đã deploy local8080',
      count: 5,
      kind: 'ui',
      worker: 'aibeego-spa-home-deployed-worker.cjs',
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
