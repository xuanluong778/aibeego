const Module = require('node:module'),
  path = require('node:path');
const original = Module._load;
Module._load = function (request, parent, ...rest) {
  if (request === './landing-page-phase1-ui-cases.cjs')
    return original.call(
      this,
      path.join(__dirname, 'landing-page-sidebar-section-insert-cases.cjs'),
      parent,
      ...rest,
    );
  return original.call(this, request, parent, ...rest);
};
process.env.LP_UI_GROUP = 'phase1';
require('./landing-page-ui-worker.cjs');
