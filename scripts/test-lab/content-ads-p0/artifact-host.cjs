const fs = require('fs'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  { isDeepStrictEqual: eq } = require('util'),
  { emit } = require('../events.cjs'),
  B = require('../spa-review-g0/baseline.cjs');
const id = process.argv[2],
  mode = process.argv[3],
  out = path.join(B.root, 'tmp/test-lab', id),
  name = 'ads-p0-artifact-' + id;
fs.mkdirSync(out, { recursive: true });
let before,
  failed = false;
function outsideStudio(image) {
  const script =
    "const fs=require('fs'),path=require('path'),crypto=require('crypto'),rows=[];function walk(p){if(p==='/app/dist/content-marketing/content-ads-studio')return;for(const e of fs.readdirSync(p,{withFileTypes:true})){const f=path.join(p,e.name);if(e.isDirectory())walk(f);else if(e.isFile())rows.push([f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]);}}walk('/app/dist');rows.sort((a,b)=>a[0].localeCompare(b[0]));console.log(JSON.stringify({files:rows.length,digest:crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex')}));";
  return JSON.parse(
    B.docker(['run', '--rm', '--network', 'none', '--entrypoint', 'node', image, '-e', script]),
  );
}
try {
  before = { source: B.source(), runtime: B.runtime() };
  fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(before));
  const meta = JSON.parse(
    fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/api-candidate.json')),
  );
  let image = meta.id;
  if (mode === 'local') {
    image = JSON.parse(B.docker(['inspect', 'marketingspa-api']))[0].Image;
    if (image !== meta.id) throw Error('Local API image differs from accepted candidate');
  }
  const original = JSON.parse(
    fs.readFileSync(path.join(B.root, 'tmp/content-ads-p0-20261228/release-baseline.json')),
  ).runtime.find((c) => c.name === 'marketingspa-api').image;
  const preserved = { original: outsideStudio(original), candidate: outsideStudio(image) };
  if (!eq(preserved.original, preserved.candidate))
    throw Error('Compiled API outside Studio changed');
  fs.writeFileSync(
    path.join(out, 'protected-api-artifact.json'),
    JSON.stringify(preserved, null, 2),
  );
  emit({
    type: 'setup',
    status: 'PASS',
    actual: { image, network: 'none', websiteDBUsed: false, compiledOutsideStudioUnchanged: true },
  });
  const r = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--network',
      'none',
      '--name',
      name,
      '-v',
      B.root + ':/workspace:ro',
      '-v',
      out + ':/out',
      '--entrypoint',
      'node',
      image,
      '/workspace/scripts/test-lab/content-ads-p0/artifact-cases.cjs',
    ],
    { encoding: 'utf8', windowsHide: true, timeout: 180000, maxBuffer: 8e6 },
  );
  process.stdout.write(r.stdout || '');
  process.stderr.write(r.stderr || '');
  if (r.status !== 0) failed = true;
} catch (e) {
  failed = true;
  emit({ type: 'error', status: 'FAILED', actual: e.stack });
} finally {
  spawnSync('docker', ['rm', '-f', name], { windowsHide: true, stdio: 'ignore' });
  const actual = {
      containerRemoved: !B.docker([
        'ps',
        '-a',
        '--filter',
        'name=^/' + name + '$',
        '--format',
        '{{.Names}}',
      ]),
      sourceUnchanged: !!before && eq(before.source, B.source()),
      runtimeUnchanged: !!before && eq(before.runtime, B.runtime()),
      websiteDBUsed: false,
    },
    expected = {
      containerRemoved: true,
      sourceUnchanged: true,
      runtimeUnchanged: true,
      websiteDBUsed: false,
    },
    status = eq(actual, expected) ? 'PASS' : 'FAILED';
  fs.writeFileSync(path.join(out, 'cleanup.json'), JSON.stringify({ status, expected, actual }));
  emit({ type: 'cleanup', status, expected, actual });
  process.exitCode = failed || status !== 'PASS' ? 1 : 0;
}
