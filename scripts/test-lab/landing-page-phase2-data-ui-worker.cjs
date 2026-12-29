const Module = require('node:module');
const path = require('node:path');
// --cleanup-only is forwarded unchanged to landing-page-ui-worker.cjs.
if (process.argv.includes('--gate=interaction-detail')) process.env.LP_UI_CASE = 'LPB2-G04-UI04';
if (process.argv.includes('--gate=history-inline')) process.env.LP_UI_CASE = 'LPB2-G05-HUI05';
const load = Module._load;
Module._load = function (request, parent, ...rest) {
  if (request === './landing-page-phase1-ui-cases.cjs')
    return load.call(this, path.join(__dirname, process.argv.includes('--gate=locks')
      ? 'landing-page-phase2-lock-ui-cases.cjs' : process.argv.includes('--gate=save') || process.argv.includes('--gate=save-extra')
      ? 'landing-page-phase2-save-ui-cases.cjs' : process.argv.some(arg => arg.startsWith('--gate=interaction'))
      ? 'landing-page-phase2-interaction-ui-cases.cjs' : process.argv.some(arg => arg.startsWith('--gate=history'))
      ? 'landing-page-phase2-history-ui-cases.cjs' : process.argv.includes('--gate=publish-builder')
      ? 'landing-page-phase2-publish-builder-ui-cases.cjs' : process.argv.includes('--gate=publish')
      ? 'landing-page-phase2-publish-ui-cases.cjs' : process.argv.includes('--gate=responsive')
      ? 'landing-page-phase2-responsive-ui-cases.cjs' : process.argv.includes('--gate=library')
      ? 'landing-page-phase2-library-ui-cases.cjs' : 'landing-page-phase2-data-ui-cases.cjs'), parent, ...rest);
  return load.call(this, request, parent, ...rest);
};
process.env.LP_UI_GROUP = 'phase1';
if (!require('./landing-page-phase2-partial-cleanup.cjs')()) require('./landing-page-ui-worker.cjs');
