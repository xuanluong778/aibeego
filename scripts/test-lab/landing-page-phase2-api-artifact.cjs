const fs = require('node:fs');
const Module = require('node:module');
const assert = require('node:assert/strict');
const id = process.env.LPB2_RUN_ID;
assert.match(id || '', /^[a-f0-9]{12}$/);
const db = new URL(process.env.QA_DATABASE_URL);
const redis = new URL(process.env.REDIS_URL);
assert.equal(process.env.DATABASE_URL, process.env.QA_DATABASE_URL);
assert.equal(db.hostname, `lpb2-${id}-pg`);
assert.equal(db.pathname, '/qa');
assert.equal(redis.hostname, `lpb2-${id}-redis`);
assert.equal(process.env.LPB2_INTERNAL_NETWORK, '1');

// Reuse setup only. Never execute the historical LP-API tests as a phase-2 gate.
const filename = '/workspace/scripts/test-lab/landing-page-api-artifact.cjs';
const source = fs.readFileSync(filename, 'utf8');
const marker = '  // Case 1: LP05-S01/S03';
assert(source.includes(marker), 'Historical HTTP bootstrap changed; review adapter');
const setup = source.slice(0, source.indexOf(marker));
const casesFile = process.env.LPB2_GATE === 'data-http'
  ? 'landing-page-phase2-data-http-cases.cjs' : process.env.LPB2_GATE === 'template-http'
  ? 'landing-page-phase2-template-http-cases.cjs' : process.env.LPB2_GATE === 'save-http'
  ? 'landing-page-phase2-save-http-cases.cjs' : process.env.LPB2_GATE === 'publish-http'
  ? 'landing-page-phase2-publish-http-cases.cjs' : 'landing-page-phase2-api-cases.cjs';
const trailer = `
  const providerCalls = {leads:[], automation:[], webhooks:[]};
  if (process.env.LPB2_GATE === 'publish-http') {
    const originalCreate=leadsStub.create;
    leadsStub.create=async (...args)=>{providerCalls.leads.push(structuredClone(args)); return originalCreate(...args);};
    automationStub.dispatch=async (...args)=>{providerCalls.automation.push(structuredClone(args));return {ok:true};};
    const originalFetch=globalThis.fetch;
    globalThis.fetch=async (url,options)=>{
      if (String(url).startsWith('https://lpb2-webhook.example.invalid/')) {
        providerCalls.webhooks.push({url:String(url),body:JSON.parse(options.body)});
        return new Response('{}',{status:200});
      }
      return originalFetch(url,options);
    };
  }
  let packHelpers;
  if (process.env.LPB2_GATE === 'template-http') {
    esbuild.buildSync({entryPoints:['/workspace/apps/api/src/landing-pages/template-pack.ts'], outfile:'/tmp/lpb2-pack-helpers.cjs',bundle:true,platform:'node',format:'cjs',target:'node22',external:['@marketingspa/shared'],logLevel:'silent'});
    packHelpers=require('/tmp/lpb2-pack-helpers.cjs');
  }
  await require('/workspace/scripts/test-lab/${casesFile}')({
    prisma, redis, origin, httpReq, resetData, lpService, revalidateCalls,
    ORG_A, ORG_B, USER_A, USER_B, ACTORS, createAndSave, TPL_ID, makeSpec, templatePacks, packHelpers,
    shared: require('/tmp/lp-shared-bundle.cjs'), providerCalls,
  });
})().catch((e) => {
  failed = true;
  emit({type:'error', status:'FAILED', actual:e.stack || String(e)});
}).finally(async () => {
  const errors=[];
  try { await app?.close(); } catch(e) { errors.push(e.message); }
  try { if(revalidateServer) await new Promise((resolve,reject)=>revalidateServer.close(e=>e?reject(e):resolve())); } catch(e) { errors.push(e.message); }
  try { await redis.quit(); } catch(e) { errors.push(e.message); }
  try { await prisma.$disconnect(); } catch(e) { errors.push(e.message); }
  emit({type:'runtime-teardown', status:errors.length?'FAILED':'PASS', expected:{errors:[]}, actual:{errors}});
  process.exitCode=failed || errors.length ? 1 : 0;
});`;
const child = new Module(filename, module);
child.filename = filename;
child.paths = Module._nodeModulePaths('/workspace/scripts/test-lab');
child._compile(setup + trailer, filename);
