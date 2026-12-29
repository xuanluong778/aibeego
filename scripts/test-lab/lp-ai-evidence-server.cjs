const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({ root, port:4398, output:path.join(root,'tmp/test-lab-lp-ai-evidence'), suites:[
  {id:'lp-ai-evidence-logic',title:'Evidence · 7 case dữ kiện, claims và repair',count:7,kind:'ui',worker:'lp-ai-p0-worker.cjs',runtime:'evidence-logic',description:'Actual shared validator + AI service, deterministic mock provider, network none; no website writes.'},
  {id:'lp-ai-evidence-regression',title:'Evidence · Hồi quy LP-AI-UP01..04',count:4,kind:'ui',worker:'spa-review-lp-ai-upgrade-api-worker.cjs',description:'Existing worker/expected unchanged.'},
] }).listen().then(console.log).catch(e=>{console.error(e);process.exitCode=1});
