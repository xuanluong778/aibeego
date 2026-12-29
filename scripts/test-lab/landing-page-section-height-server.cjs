const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  output: path.join(root, 'tmp/test-lab'),
  port: Number(process.env.TEST_LAB_PORT) || 4358,
  suites: require('./catalog.cjs').filter((s) => s.id === 'landing-page-section-height'),
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
