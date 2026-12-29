const Module = require('node:module'), path = require('node:path');
const stage = process.argv.find(a => /^--stage=[356]$/.test(a))?.slice(-1);
const target = { 3: 'LPB1-AUD-UI01', 5: 'LPB1-AUD-UI02', 6: 'LPB1-AUD-UI03' }[stage];
if (!target) throw Error('Missing P1 browser stage');
const original = Module._load;
Module._load = function(request, parent, ...rest) {
  if (request === './landing-page-phase1-ui-cases.cjs') {
    const cases = original.call(this, path.join(__dirname, 'landing-page-phase1-audit-ui-cases.cjs'), parent, ...rest);
    return async ctx => cases({ ...ctx, runCase: (id, title, input, body) => id === target
      ? ctx.runCase(id, title, input, async () => {
          await body();
          if (stage === '6') await require('./landing-page-phase1-p1-inheritance-ui.cjs')(ctx);
        })
      : Promise.resolve() });
  }
  return original.call(this, request, parent, ...rest);
};
process.env.LP_UI_GROUP = 'phase1';
require('./landing-page-ui-worker.cjs');
