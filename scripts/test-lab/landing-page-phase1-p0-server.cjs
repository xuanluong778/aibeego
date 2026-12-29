const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  port: 4366,
  output: path.join(root, 'tmp/test-lab-phase1-p0'),
  suites: require('./catalog.cjs').filter(s => s.id === 'landing-page-phase1-p0'),
}).listen().then(console.log).catch(e => { console.error(e.message); process.exitCode = 1; });
