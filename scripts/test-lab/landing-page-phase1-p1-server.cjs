const path = require('node:path'), { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({ root, port: 4367, output: path.join(root, 'tmp/test-lab-phase1-p1'), suites: require('./catalog.cjs').filter(s => s.id.startsWith('landing-page-phase1-p1')) }).listen().then(console.log).catch(e => { console.error(e.message); process.exitCode = 1; });
