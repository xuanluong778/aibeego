const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  output: path.join(root, 'tmp/landing-equal-columns-test-lab'),
  port: 4359,
  suites: require('./catalog.cjs').filter((s) =>
    s.id.startsWith('landing-page-equal-columns') || ['landing-page-section-height', 'landing-page-text-resize'].includes(s.id),
  ),
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
