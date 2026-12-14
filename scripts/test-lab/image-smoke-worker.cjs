// Inspect the exact CI-published digest in an isolated, network-disabled container.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const os = require('node:os');
const { emit } = require('./events.cjs');
const root = path.resolve(__dirname, '../..');
const component = process.argv[3];
if (!['api', 'worker', 'web', 'migrate'].includes(component)) throw Error('Invalid component');
const id = process.argv[2];
if (!/^[a-f0-9]{12}$/.test(id)) throw Error('Invalid run ID');
const name = `aibeego-image-smoke-${id}`;
const crypto = require('node:crypto');
const pluginManifest = component === 'api' ? JSON.parse(fs.readFileSync(path.join(root, 'tmp/maz-seo-release/1.5.2/manifest.json'), 'utf8')) : null;
const migrationChecksums = Object.fromEntries(fs.readdirSync(path.join(root, 'packages/database/prisma/migrations'), {withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>{const file=path.join(root,'packages/database/prisma/migrations',x.name,'migration.sql');return [x.name,crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')];}));
const expected = {
  api: { generatedClient: true, engineLoaded: true, databaseUnavailable: true, legacyMediaWritable: true, mediaTools: true, pluginSha256: pluginManifest?.sha256, sharpNative: true, optimizedImageReadable: true, apngPreserved: true },
  worker: { generatedClient: true, engineLoaded: true, databaseUnavailable: true, legacyMediaWritable: true, mediaTools: true, backupTools: true, backupScript: true },
  web: { serverSyntax: true, staticAssets: true, publicAssets: true, contentSeoRoute: true },
  migrate: { cliVersion: '6.19.3', schema: true, migrations: true, migrationChecksums },
}[component];
const databaseProbe = `
const { prisma } = require('@marketingspa/database');
const extra = {};
const mediaFs=require('node:fs');
mediaFs.writeFileSync('/probe-media/fixture.txt','isolated-upload-fixture');
if(mediaFs.readFileSync('/probe-media/fixture.txt','utf8')!=='isolated-upload-fixture')throw Error('Fixture bytes mismatch');
mediaFs.unlinkSync('/probe-media/fixture.txt');
extra.legacyMediaWritable=true;
${component === 'api' ? `
const cp=require('node:child_process'),fs=require('node:fs');
for(const bin of ['ffmpeg','ffprobe'])cp.execFileSync(bin,['-version'],{stdio:'pipe'});
extra.mediaTools=true;
extra.pluginSha256=require('node:crypto').createHash('sha256').update(fs.readFileSync('/app/assets/maz-seo.zip')).digest('hex');` : ''}
${component === 'worker' ? `
const cp=require('node:child_process'),fs=require('node:fs');
for(const [name,args] of [['ffmpeg',['-version']],['ffprobe',['-version']],['yt-dlp',['--version']],['bash',['--version']],['pg_dump',['--version']],['ssh',['-V']],['curl',['--version']]])cp.execFileSync(name,args,{stdio:'pipe'});
if(!fs.existsSync('/app/scripts/backup-postgres.sh')||!fs.existsSync('/app/scripts/lib/pg-dump-env.cjs')||!fs.existsSync('/app/scripts/lib/backup-offsite-upload.cjs'))throw Error('Missing backup scripts');
Object.assign(extra,{mediaTools:true,backupTools:true,backupScript:true});` : ''}
(async () => {
${component === 'api' ? `
const sharp=require('sharp');
if(sharp.versions.sharp!=='0.35.6')throw Error('Unexpected Sharp version');
const {ImageProcessingService,imageProcessingConfig}=require('./dist/common/uploads/image-processing.service');
const processor=new ImageProcessingService(imageProcessingConfig({}));
const original=await sharp({create:{width:80,height:40,channels:3,background:'#229977'}}).png().toBuffer();
const optimized=await processor.process({buffer:original,originalname:'fixture.png',mimetype:'image/png'},'content');
const decoded=await sharp(optimized.buffer).metadata();
if(decoded.width!==80||decoded.height!==40||optimized.sizeBytes!==optimized.buffer.length||optimized.mime!=='image/'+decoded.format)throw Error('Optimized image metadata mismatch');
const motionBytes=Buffer.from('${require('./image-upload/apng-fixture.cjs')().toString('base64')}','base64');
const motion=await processor.process({buffer:motionBytes,originalname:'fixture.png',mimetype:'image/png'},'content');
if(!motion.animated||!motion.buffer.equals(motionBytes))throw Error('APNG animation was changed');
Object.assign(extra,{sharpNative:true,optimizedImageReadable:true,apngPreserved:true});` : ''}
try {
  await prisma.$connect();
  throw Error('Unexpected database connection in isolated fixture');
} catch (e) {
  if ((e.errorCode || e.code) !== 'P1001') throw e;
  console.log(JSON.stringify({generatedClient:true,engineLoaded:true,databaseUnavailable:true,...extra}));
} finally { await prisma.$disconnect(); } })().catch(e=>{console.error(e.message);process.exitCode=1;});`;
const scripts = {
  api: databaseProbe, worker: databaseProbe,
  web: `const fs=require('node:fs'),cp=require('node:child_process');
cp.execFileSync(process.execPath,['--check','apps/web/server.js']);
if(!fs.statSync('apps/web/.next/static').isDirectory()||!fs.statSync('apps/web/public').isDirectory())throw Error('Missing assets');
const routes=JSON.parse(fs.readFileSync('apps/web/.next/server/app-paths-manifest.json','utf8'));
if(!routes['/(app)/content-seo/page'])throw Error('Content SEO page absent from compiled release');
console.log(JSON.stringify({serverSyntax:true,staticAssets:true,publicAssets:true,contentSeoRoute:true}));`,
  migrate: `const fs=require('node:fs'),cp=require('node:child_process');
const version=cp.execFileSync('prisma',['--version'],{encoding:'utf8'});
if(!/^prisma\\s*:\\s*6\\.19\\.3\\s*$/m.test(version))throw Error('Unexpected Prisma CLI version');
if(!fs.statSync('/migration/schema.prisma').isFile()||!fs.readdirSync('/migration/migrations').some(x=>x!=='migration_lock.toml'))throw Error('Missing migration inputs');
const crypto=require('node:crypto');
const migrationChecksums=Object.fromEntries(fs.readdirSync('/migration/migrations',{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>[x.name,crypto.createHash('sha256').update(fs.readFileSync('/migration/migrations/'+x.name+'/migration.sql')).digest('hex')]));
console.log(JSON.stringify({cliVersion:'6.19.3',schema:true,migrations:true,migrationChecksums}));`,
};
function docker(args, timeout = 45000) {
  const r = cp.spawnSync('docker', args, { cwd: root, encoding: 'utf8', timeout, windowsHide: true });
  if (r.error) throw r.error;
  return r;
}
let baselineClear = false, failed = false, mediaFixture;
emit({ type: 'case-start', id: 'IMAGE-01', caseId: 'IMAGE-01', title: `${component}: packaged runtime contract`,
  input: { component, network: 'none', readOnly: true, script: scripts[component] }, expected });
try {
  const image = JSON.parse(fs.readFileSync(path.join(root, `image-${component}.json`), 'utf8'))[component];
  if (!new RegExp(`^ghcr\\.io/xuanluong778/aibeego-${component}@sha256:[a-f0-9]{64}$`).test(image)) throw Error('Invalid immutable image digest');
  const baseline = docker(['container', 'ls', '-aq', '--filter', `name=^/${name}$`]);
  if (baseline.status !== 0 || baseline.stdout.trim()) throw Error('Container baseline is not empty');
  baselineClear = true;
  emit({ type: 'setup', status: 'PASS', input: { image, name }, expected: 'No fixture container; no website DB/provider credentials', actual: { baseline: [], database: 'Unreachable loopback fixture' } });
  const pulled = docker(['pull', image]);
  if (pulled.status !== 0) throw Error(pulled.stderr || 'Unable to fetch exact image digest');
  const storageArgs=[];
  if (['api','worker'].includes(component)) {
    mediaFixture=fs.mkdtempSync(path.join(os.tmpdir(),'aibeego-image-media-'+id+'-'));
    fs.chmodSync(mediaFixture,0o755);
    if (fs.statSync(mediaFixture).uid===0) throw Error('Media fixture must be owned by a non-root Linux runner');
    storageArgs.push('--mount',`type=bind,source=${mediaFixture},target=/probe-media`,'--cap-drop','ALL','--cap-add','DAC_OVERRIDE');
  }
  const created = docker(['create', '--pull', 'never', '--name', name, '--label', `aibeego.test.run=${id}`,
    '--network', 'none', '--read-only', '--tmpfs', '/tmp:rw,nosuid,size=64m',
    '--memory', '512m', '--cpus', '1', '--pids-limit', '128',
    ...storageArgs,
    '-e', 'DATABASE_URL=postgresql://fixture:fixture@127.0.0.1:5432/ci?connect_timeout=2',
    '--entrypoint', 'node', image, '-e', scripts[component]]);
  if (created.status !== 0) throw Error(created.stderr || 'Unable to create fixture container');
  const run = docker(['start', '-a', name]);
  if (run.status !== 0) throw Error(run.stderr || run.stdout || 'Runtime probe failed');
  const actual = JSON.parse(run.stdout.trim().split(/\r?\n/).filter(Boolean).at(-1));
  assert.deepEqual(actual, expected);
  emit({ type: 'assertion', caseId: 'IMAGE-01', status: 'PASS', input: { image }, expected, actual });
  emit({ type: 'case-end', caseId: 'IMAGE-01', status: 'PASS' });
} catch (e) {
  failed = true;
  emit({ type: 'assertion', caseId: 'IMAGE-01', status: 'FAILED', expected, actual: { error: e.message } });
  emit({ type: 'case-end', caseId: 'IMAGE-01', status: 'FAILED', error: e.message });
} finally {
  try {
    const found = docker(['container', 'ls', '-aq', '--filter', `name=^/${name}$`]);
    if (found.status !== 0) throw Error('Unable to inspect fixture baseline');
    if (found.stdout.trim()) {
      if (!baselineClear) throw Error('Pre-existing container must be preserved');
      const labels = docker(['inspect', '--format', '{{ index .Config.Labels "aibeego.test.run" }}', name]);
      if (labels.status !== 0 || labels.stdout.trim() !== id) throw Error('Fixture ownership could not be verified');
      const removed = docker(['rm', '-f', name]);
      if (removed.status !== 0) throw Error('Fixture removal failed');
    }
    const after = docker(['container', 'ls', '-aq', '--filter', `name=^/${name}$`]);
    if (after.status !== 0 || after.stdout.trim()) throw Error('Fixture container still exists or baseline could not be checked');
    if(mediaFixture){
      const target=path.resolve(mediaFixture);
      if(!target.startsWith(path.resolve(os.tmpdir())+path.sep)||!path.basename(target).startsWith('aibeego-image-media-'+id+'-'))throw Error('Unsafe media fixture cleanup path');
      fs.rmSync(target,{recursive:true,force:true});
      if(fs.existsSync(target))throw Error('Media fixture directory remains');
    }
    emit({ type: 'cleanup', status: 'PASS', expected: 'Fixture container absent; no DB or website mutations', actual: { remainingContainers: [], databaseUsed: false } });
  } catch (e) {
    failed = true;
    emit({ type: 'cleanup', status: 'FAILED', expected: 'Verified empty fixture baseline', actual: e.message });
  }
}
if (failed) process.exitCode = 1;
