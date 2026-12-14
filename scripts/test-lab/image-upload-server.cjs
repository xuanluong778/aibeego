const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({
  root,
  output: path.join(root, 'tmp/image-upload-lab'),
  port: 4348,
  suites: require('./image-upload-catalog.cjs'),
})
  .listen()
  .then(console.log);
