const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  output: path.join(root, 'tmp/landing-section-height-test-lab'),
  port: 4357,
  suites: require('./catalog.cjs').filter(
    (s) => s.id.startsWith('landing-page-section-height') || s.id === 'landing-page-text-resize',
  ),
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
