const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual: eq } = require('node:util');
const B = require('../content-ads-rewrite-repair/baseline.cjs');

const root = B.root;
const dir = path.join(root, 'tmp/lp-canonical-rows-20261229');
const mode = process.argv[2];
const BUILD_RUN_ID=process.env.LP_ROWS_BUILD_RUN || 'manual-'+Date.now();
const API_TAG='aibeego-api:canonical-rows-20261229-local';
const API_OLD_TAG='aibeego-api:before-canonical-rows-20261229';

const WEB_TAG = 'aibeego-web:canonical-rows-20261229-local';
const WEB_OLD_TAG = 'aibeego-web:before-canonical-rows-20261229';
const BUILDDEPS_TAG = 'aibeego-content-ads-landing-route-builddeps:20261229';
const PREV_CTX = path.join(root, 'tmp/credit-cost-optimization-20261229/web-ctx');
const PREV_CANDIDATE = path.join(root, 'tmp/credit-cost-optimization-20261229/web-candidate.json');

const OVERLAID_FILES = require('./product-files.json');

const composeWeb = [
  'compose',
  '-p',
  'aibeego',
  '-f',
  'docker-compose.yml',
  '-f',
  'docker-compose.local-db.yml',
];

const inspect = (n) => JSON.parse(B.docker(['inspect', n]))[0];
const json = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const save = (f, v) => fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 2));

function command(args, label, timeout = 120000) {
  fs.mkdirSync(dir, { recursive: true });
  const o = fs.openSync(path.join(dir, label + '.out.log'), 'w');
  const e = fs.openSync(path.join(dir, label + '.err.log'), 'w');
  let r;
  try {
    const composeExe = 'C:/Program Files/Docker/cli-plugins/docker-compose.exe';
    const directCompose = args[0] === 'compose' && process.platform === 'win32' && fs.existsSync(composeExe);
    r = spawnSync(directCompose ? composeExe : 'docker', directCompose ? args.slice(1) : args, {
      cwd: root,
      windowsHide: true,
      timeout,
      stdio: ['ignore', o, e],
    });
  } finally {
    fs.closeSync(o);
    fs.closeSync(e);
  }
  const outLog = fs.readFileSync(path.join(dir, label + '.out.log'), 'utf8');
  const errLog = fs.readFileSync(path.join(dir, label + '.err.log'), 'utf8');
  assert.equal(
    r.status,
    0,
    `${label} failed (exit=${r.status}): ${(errLog || outLog).slice(-1500)}`,
  );
  return outLog.trim();
}

async function healthy() {
  for (let i = 0; i < 45; i++) {
    try {
      const codes = await Promise.all(
        ['/login', '/api/v1/health', '/api/v1/ready'].map((p) =>
          fetch('http://127.0.0.1:8080' + p, { signal: AbortSignal.timeout(3000) }).then(
            (r) => r.status,
          ),
        ),
      );
      if (codes.every((x) => x === 200)) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw Error('Local DEV health check failed');
}

function buildWeb() {
  assert(fs.existsSync(PREV_CTX), 'Previous running web-ctx missing');
  assert.equal(
    inspect('marketingspa-web').Image,
    JSON.parse(fs.readFileSync(PREV_CANDIDATE, 'utf8')).id,
    'Running Web release differs from expected base',
  );

  fs.mkdirSync(dir, { recursive: true });
  const ctx = path.join(dir, 'web-ctx-'+require('node:crypto').randomUUID());
  assert(!fs.existsSync(ctx),'Private context must be new');
  fs.cpSync(PREV_CTX, ctx, { recursive: true });

  const sourceHashes = {};
  for (const rel of OVERLAID_FILES) {
    const src = path.join(root, rel);
    const dst = path.join(ctx, rel);
    const initial=JSON.parse(fs.readFileSync(path.join(dir,'baseline.json'))).source[rel];
    if(initial)assert.equal(B.sha(fs.readFileSync(path.join(PREV_CTX,rel))),initial,'Base source drift: '+rel);
    fs.mkdirSync(path.dirname(dst),{recursive:true});
    fs.copyFileSync(src, dst);
    sourceHashes[rel] = B.sha(fs.readFileSync(dst));
  }

  const depFiles = [
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'package.json',
    'apps/web/package.json',
    'apps/api/package.json',
    'packages/shared/package.json',
    'packages/database/package.json',
  ];
  const proof =
    "const f=require('fs'),c=require('crypto');console.log(JSON.stringify(Object.fromEntries(" +
    JSON.stringify(depFiles) +
    ".map(p=>[p,c.createHash('sha256').update(f.readFileSync('/app/'+p)).digest('hex')]))));";
  const depHashes = JSON.parse(
    command(['run', '--rm', '--network', 'none', '--entrypoint', 'node', BUILDDEPS_TAG, '-e', proof], 'dep-proof'),
  );
  for (const f of depFiles) {
    assert.equal(
      depHashes[f],
      B.sha(fs.readFileSync(path.join(root, f))),
      'Dependency mismatch vs builddeps cache: ' + f,
    );
  }

  const runningWeb = inspect('marketingspa-web');
  const config = Object.fromEntries(
    (runningWeb.Config.Env || []).map((s) => {
      const i = s.indexOf('=');
      return [s.slice(0, i), s.slice(i + 1)];
    }),
  );
  const env = {
    NEXT_TELEMETRY_DISABLED: '1',
    DOCKER_BUILD: 'true',
    NODE_ENV: 'production',
    LP_RELEASE_BUILD: '1',
    ...Object.fromEntries(
      [
        'NEXT_PUBLIC_APP_URL',
        'NEXT_PUBLIC_API_URL',
        'NEXT_PUBLIC_WS_URL',
        'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
        'API_INTERNAL_URL',
      ].map((k) => [k, config[k] || '']),
    ),
  };
  for (const v of Object.values(env)) {
    assert(!/[\r\n"$\\]/.test(v), 'Unsupported public build env value');
  }

  const original = fs.readFileSync(path.join(ctx, 'apps/web/Dockerfile'), 'utf8');
  const runnerPart = original.slice(original.indexOf('FROM node:20-alpine AS runner'));
  const dockerfile = [
    `FROM ${BUILDDEPS_TAG} AS builder`,
    `LABEL aibeego.canonical-rows.build="${BUILD_RUN_ID}"`,
    'RUN rm -rf /app/apps/web/src /app/apps/api/src /app/packages/shared/src /app/scripts',
    'COPY . .',
    'ENV ' + Object.entries(env).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(' '),
    "RUN find apps/web/src apps/api/src packages/shared/src scripts -type f \\( -name '*.ts' -o -name '*.tsx' -o -name '*.js' -o -name '*.jsx' -o -name '*.css' -o -name '*.json' \\) -exec sed -i 's/\\r$//' {} + && pnpm --filter @marketingspa/shared build && pnpm --filter @marketingspa/web build",
    runnerPart,
    `LABEL aibeego.canonical-rows.build="${BUILD_RUN_ID}"`,
  ].join('\n');

  fs.writeFileSync(path.join(ctx, 'CanonicalRows.Dockerfile'), dockerfile);
  command(
    [
      'build',
      '--rm',
      '--force-rm',
      '-f',
      path.join(ctx, 'CanonicalRows.Dockerfile'),
      '-t',
      WEB_TAG,
      ctx,
    ],
    'build-web',
    1500000,
  );
  const buildId = B.docker([
    'run',
    '--rm',
    '--network',
    'none',
    '--entrypoint',
    'cat',
    WEB_TAG,
    '/app/apps/web/.next/BUILD_ID',
  ]);
  save('web-candidate.json', {
    tag: WEB_TAG,
    id: inspect(WEB_TAG).Id,
    buildId,
    env,
    overlaidFiles: OVERLAID_FILES,
    sourceHashes,
    context: ctx,
  });
  console.log('Full Web build PASS:', buildId);
}

function buildApi(){
 const manifest=json('compiled-manifest.json');
 for(const [rel,hash]of Object.entries(manifest.sources))assert.equal(B.sha(fs.readFileSync(path.join(root,rel))),hash,'Compile source drift: '+rel);
 const current=inspect('marketingspa-api'),initial=json('integration-baseline.json').runtime.find(c=>c.name==='marketingspa-api');
 assert.equal(current.Image,initial.image,'API changed since baseline');
 const sharedDir=command(['run','--rm','--network','none','--entrypoint','node',current.Image,'-e',"console.log(require('path').dirname(require.resolve('@marketingspa/shared')))"],'api-shared-location');assert(sharedDir.startsWith('/app/node_modules/')&&sharedDir.endsWith('/dist')&&!/[\s\r\n]/.test(sharedDir),'Unexpected API SDK location');
 const ctx=path.join(dir,'api-ctx-'+require('node:crypto').randomUUID());fs.mkdirSync(path.join(ctx,'shared'),{recursive:true});
 const modules=['landing-page-section-rows','landing-page-template-rows','landing-page-element-insert','landing-page-lifecycle','landing-page-template-expand','landing-page-blank-starter','landing-page-canvas'];
 const overlaid=[];
 for(const name of modules)for(const ext of ['.js','.js.map','.d.ts']){const file=name+ext,source=path.join(dir,'shared-compiled',file);assert(fs.existsSync(source),'Missing compiled artifact '+file);fs.copyFileSync(source,path.join(ctx,'shared',file));overlaid.push(file);}
 const index=command(['run','--rm','--network','none','--entrypoint','node',current.Image,'-e',"console.log(require('fs').readFileSync(require.resolve('@marketingspa/shared'),'utf8'))"],'api-index-read');
 assert(!index.includes('./landing-page-template-rows'),'Unexpected API base already has canonical rows');
 const extra='\n__exportStar(require("./landing-page-template-rows"), exports);\n__exportStar(require("./landing-page-element-insert"), exports);\n';
 fs.writeFileSync(path.join(ctx,'shared/index.js'),index.replace(/\/\/# sourceMappingURL=index\.js\.map\s*$/,'')+extra+'//# sourceMappingURL=index.js.map\n');overlaid.push('index.js');
 const declarations=command(['run','--rm','--network','none','--entrypoint','node',current.Image,'-e',"console.log(require('fs').readFileSync(require('path').join(require('path').dirname(require.resolve('@marketingspa/shared')),'index.d.ts'),'utf8'))"],'api-declarations-read');
 fs.writeFileSync(path.join(ctx,'shared/index.d.ts'),declarations+'\nexport * from "./landing-page-template-rows";\nexport * from "./landing-page-element-insert";\n');overlaid.push('index.d.ts');
 const base=API_TAG+'-base';command(['tag',current.Image,base],'api-base-tag');
 fs.writeFileSync(path.join(ctx,'Api.Dockerfile'),`FROM ${base}\nLABEL aibeego.canonical-rows.build="${BUILD_RUN_ID}"\nCOPY shared/ ${sharedDir}/\n`);
 command(['build','--rm','--force-rm','-f',path.join(ctx,'Api.Dockerfile'),'-t',API_TAG,ctx],'build-api',300000);
 const hashes=Object.fromEntries(overlaid.map(f=>[f,B.sha(fs.readFileSync(path.join(ctx,'shared',f)))]));
 const imageEnvDigest=image=>B.sha(JSON.stringify((inspect(image).Config.Env||[]).slice().sort()));
 assert.equal(imageEnvDigest(API_TAG),imageEnvDigest(current.Image),'API base/candidate image environment digests differ');
 save('api-candidate.json',{tag:API_TAG,id:inspect(API_TAG).Id,baseImageId:current.Image,sharedDir,apiDir:'/app/dist',context:ctx,overlaid,hashes,compileRun:manifest.runId});
 console.log('Scoped Shared overlay API build PASS');
}

function protectRuntime(before){
 const after=B.runtime();assert.equal(after.length,before.length,'Persistent service count changed');
 for(const old of before){const now=after.find(c=>c.name===old.name);assert(now,'Missing service '+old.name);if(['marketingspa-api','marketingspa-web'].includes(old.name))assert.equal(now.envDigest,old.envDigest,'Service environment changed '+old.name);else assert.deepEqual(now,old,'Protected service changed '+old.name);}
 return after;
}
async function rollbackBoth(){
 const file=path.join(root,'deploy/local-canonical-rows-rollback.yml');assert(fs.existsSync(file),'No scoped rollback file');
 command([...composeWeb,'-f','deploy/local-canonical-rows-rollback.yml','up','-d','--no-deps','--no-build','api','web'],'rollback-images',240000);
 command(['exec','marketingspa-nginx','nginx','-s','reload'],'rollback-nginx');
 if(fs.existsSync(path.join(dir,'version-before.json')))fs.copyFileSync(path.join(dir,'version-before.json'),path.join(root,'apps/web/public/landing-page-builder-version.json'));
 await healthy();save('rollback.json',{at:new Date().toISOString(),databaseRestore:false});
}
async function deployBoth(){
 const web=json('web-candidate.json'),api=json('api-candidate.json'),arm=json('deploy-gates.json');
 assert.equal(arm.webId,web.id);assert.equal(arm.apiId,api.id);
 for(const id of arm.runs){const r=JSON.parse(fs.readFileSync(path.join(root,'tmp/test-lab-lp-canonical-rows',id+'.json')));assert(r.status==='PASS'&&r.cleanup==='PASS','Required gate not PASS: '+id);}
 assert.equal(inspect(WEB_TAG).Id,web.id);assert.equal(inspect(API_TAG).Id,api.id);
 for(const rel of OVERLAID_FILES)assert.equal(B.sha(fs.readFileSync(path.join(root,rel))),web.sourceHashes[rel],'Source changed since build '+rel);
 command(['compose','version','--short'],'compose-preflight');
 const before=B.runtime();assert.equal(inspect('marketingspa-web').Image,JSON.parse(fs.readFileSync(PREV_CANDIDATE)).id,'Running Web drift');assert.equal(inspect('marketingspa-api').Image,api.baseImageId,'Running API drift');
 // Durable read-only DB backup precedes both the API restart and template migration.
 const H=require('./db-host.cjs'),backup=H.invoke(['exec','-i','-w','/app','marketingspa-api','node','-'],{mode:'backup'});
 const backupFile=path.join(dir,'templates-before-deploy-'+Date.now()+'.json');const fd=fs.openSync(backupFile,'wx');try{fs.writeFileSync(fd,JSON.stringify(backup));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 save('deploy-baseline.json',{at:new Date().toISOString(),runtime:before,backupFile,backupSha:B.sha(fs.readFileSync(backupFile))});
 fs.copyFileSync(path.join(root,'apps/web/public/landing-page-builder-version.json'),path.join(dir,'version-before.json'));
 command(['tag',inspect('marketingspa-web').Image,WEB_OLD_TAG],'tag-web-rollback');command(['tag',inspect('marketingspa-api').Image,API_OLD_TAG],'tag-api-rollback');
 fs.writeFileSync(path.join(root,'deploy/local-canonical-rows.yml'),`# Authorized local8080 only. Preserve environments, OAuth, DB and other services.\nservices:\n  api:\n    image: ${API_TAG}\n  web:\n    image: ${WEB_TAG}\n`);
 fs.writeFileSync(path.join(root,'deploy/local-canonical-rows-rollback.yml'),`services:\n  api:\n    image: ${API_OLD_TAG}\n  web:\n    image: ${WEB_OLD_TAG}\n`);
 let attempted=false;
 try{
  attempted=true;command([...composeWeb,'-f','deploy/local-canonical-rows.yml','up','-d','--no-deps','--no-build','api','web'],'deploy-api-web',240000);
  command(['exec','marketingspa-nginx','nginx','-s','reload'],'reload-nginx');await healthy();
  assert.equal(inspect('marketingspa-web').Image,web.id);assert.equal(inspect('marketingspa-api').Image,api.id);
  const after=protectRuntime(before);
  const dbAfter=H.invoke(['exec','-i','-w','/app','marketingspa-api','node','-'],{mode:'backup'});
  assert(eq(dbAfter.templates,backup.templates),'API restart unexpectedly changed template records');assert.deepEqual(dbAfter.protectedPages,backup.protectedPages);assert.deepEqual(dbAfter.protectedTemplates,backup.protectedTemplates);
  fs.writeFileSync(path.join(root,'apps/web/public/landing-page-builder-version.json'),JSON.stringify({buildId:web.buildId}));
  const version=await fetch('http://127.0.0.1:8080/landing-page-builder-version.json').then(r=>r.json());assert.equal(version.buildId,web.buildId);
  save('deployed.json',{at:new Date().toISOString(),web,api,runtime:after,version,databaseRestore:false,backupFile,protectedPages:backup.protectedPages,protectedTemplates:backup.protectedTemplates});
  console.log('Local8080 scoped API/Web updated:',web.buildId);
 }catch(error){if(attempted)await rollbackBoth();throw error;}
}

(async()=>{
 if(mode==='build-web')buildWeb();
 else if(mode==='build-api')buildApi();
 else if(mode==='deploy')await deployBoth();
 else if(mode==='rollback')await rollbackBoth();
 else throw Error('Unknown release mode');
})().catch(e=>{console.error(e.stack||e.message);process.exitCode=1;});

