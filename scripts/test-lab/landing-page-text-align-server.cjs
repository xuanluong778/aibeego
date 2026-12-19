const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({ root, output: path.join(root, 'tmp/test-lab'), port: Number(process.argv[2] || 4352),
  suites: require('./catalog.cjs').filter(s => s.id.startsWith('landing-page-text-align')),
}).listen().then(console.log).catch(e => { console.error(e); process.exitCode = 1; });
