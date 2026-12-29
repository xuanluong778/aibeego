const Module = require('node:module');
const path = require('node:path');

const original = Module._load;
Module._load = function (request, parent, ...rest) {
  if (request === './landing-page-phase1-ui-cases.cjs') {
    return original.call(
      this,
      path.join(__dirname, 'landing-page-nested-columns-ui-cases.cjs'),
      parent,
      ...rest,
    );
  }
  return original.call(this, request, parent, ...rest);
};

if (!process.argv.includes('--cleanup-only')) {
  process.env.LP_UI_GROUP = 'phase1';
}
if (!/^[a-f0-9]{12}$/.test(process.argv[2] || '') && /^[a-f0-9]{12}$/.test(process.argv[3] || '')) {
  process.argv.splice(2, 1);
}
require('./landing-page-ui-worker.cjs');
