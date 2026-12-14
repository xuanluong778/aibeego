const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const hash = (b) => crypto.createHash('sha256').update(b).digest('hex');
const docker = (args) => {
  const p = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (p.status !== 0) throw Error(p.stderr || p.error?.message || p.stdout);
  return p.stdout.trim();
};
function walk(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}
module.exports = [
  {
    title: 'Baseline web/worker/schema/controller/middleware giữ nguyên',
    input: { baseline: 'tmp/image-upload/baseline.json' },
    expected: { changed: [], newProtected: [] },
    run: ({ root }) => {
      const b = JSON.parse(fs.readFileSync(path.join(root, 'tmp/image-upload/baseline.json')));
      const changed = Object.entries(b.protected)
        .filter(
          ([f, h]) =>
            !fs.existsSync(path.join(root, f)) || hash(fs.readFileSync(path.join(root, f))) !== h,
        )
        .map(([f]) => f);
      const directories = ['apps/web/src', 'apps/worker/src', 'packages/database/prisma'];
      const files = directories
        .flatMap((d) => walk(path.join(root, d)))
        .concat(walk(path.join(root, 'apps/api/src')).filter((f) => f.endsWith('controller.ts')));
      return {
        changed,
        newProtected: files
          .map((f) => path.relative(root, f).replaceAll('\\', '/'))
          .filter((f) => !b.protected[f]),
      };
    },
  },
  {
    title: 'Giữ tài nguyên host và runtime Aibeego; quan sát crash loop có sẵn riêng',
    input: {
      baseline: 'tmp/image-upload/runtime-baseline.json',
      immutableScope: 'all baseline containers/images/mounts/volumes',
      runtimeScope: 'Aibeego and previously stable containers',
      observedOnly: ['beego-web', 'beego-voice-workers', 'beego-voice-gateway', 'seoauto-worker'],
      reason:
        'Original gate ad4d05685e86 failed; these unrelated containers already had >800 restarts in the original baseline. Do not replace baseline.',
    },
    expected: {
      changedResources: [],
      changedStableRuntime: [],
      volumeDelta: [],
      testContainers: [],
      testNetworks: [],
    },
    run: ({ root, evidence }) => {
      const b = JSON.parse(
        fs.readFileSync(path.join(root, 'tmp/image-upload/runtime-baseline.json')),
      );
      const rows = JSON.parse(docker(['inspect', ...Object.keys(b.containers)])),
        changedResources = [],
        changedStableRuntime = [],
        observedCrashloops = [];
      const preexisting = [
        '/beego-web',
        '/beego-voice-workers',
        '/beego-voice-gateway',
        '/seoauto-worker',
      ];
      for (const x of rows) {
        const before = b.containers[x.Id],
          after = {
            name: x.Name,
            image: x.Image,
            mounts: x.Mounts.map((m) => [m.Type, m.Source, m.Destination]).sort(),
            started: x.State.StartedAt,
            restart: x.RestartCount,
          };
        for (const key of ['name', 'image', 'mounts']) {
          if (JSON.stringify(before[key]) !== JSON.stringify(after[key]))
            changedResources.push({ name: x.Name, field: key });
        }
        if (before.started !== after.started || before.restart !== after.restart) {
          const drift = {
            name: x.Name,
            before: { started: before.started, restart: before.restart },
            after: { started: after.started, restart: after.restart },
            oom: x.State.OOMKilled,
          };
          if (preexisting.includes(x.Name) && before.restart > 800 && !x.State.OOMKilled)
            observedCrashloops.push(drift);
          else changedStableRuntime.push(drift);
        }
      }
      const volumes = docker(['volume', 'ls', '-q']).split(/\s+/).filter(Boolean);
      const volumeDelta = [
        ...b.volumes.filter((v) => !volumes.includes(v)),
        ...volumes.filter((v) => !b.volumes.includes(v)),
      ];
      const split = (s) => (s ? s.split(/\s+/) : []);
      const result = {
        changedResources,
        changedStableRuntime,
        volumeDelta,
        testContainers: split(docker(['ps', '-aq', '--filter', 'label=aibeego.image-test'])),
        testNetworks: split(
          docker(['network', 'ls', '-q', '--filter', 'label=aibeego.image-test']),
        ),
      };
      evidence('runtime-preservation.json', {
        protectedContainers: rows.length,
        ...result,
        observedCrashloops,
        originalGlobalRuntimeGate: 'ad4d05685e86 FAILED, retained',
        globalHostHealth: 'NOT PASSED; four pre-existing unrelated crashloops remain',
      });
      return result;
    },
  },
  {
    title: 'Hướng dẫn có cấu hình, rollback, policy và giới hạn thực tế',
    input: { guide: 'docs/sharp-image-uploads.md' },
    expected: { missing: [] },
    run: ({ root }) => {
      const guide = fs.readFileSync(path.join(root, 'docs/sharp-image-uploads.md'), 'utf8');
      const required = [
        'IMAGE_OPTIMIZATION_ENABLED=false',
        'IMAGE_MAX_PIXELS',
        'IMAGE_MAX_CONCURRENT',
        'artwork',
        'hero',
        'social',
        'HRM',
        'APNG',
        'ledger',
        'Multer',
        'chưa deploy',
        'chưa kiểm chứng',
        'không tự động',
      ];
      return { missing: required.filter((s) => !guide.toLowerCase().includes(s.toLowerCase())) };
    },
  },
  {
    title: 'Source trong candidate khớp workspace và gate1–6 PASS',
    input: {
      image: 'aibeego-api:sharp-candidate',
      scope: 'API source + Sharp version + predecessor evidence',
    },
    expected: {
      sourceMatch: true,
      sharpDirect: true,
      gatesPassed: true,
      sourceEvidenceCurrent: true,
    },
    run: ({ root, runId, addCleanup, evidence }) => {
      const files = [
        'common/uploads/image-processing.service.ts',
        'common/uploads/png-animation.ts',
        'common/uploads/prepare-image-upload.ts',
        'common/uploads/plan-storage.ts',
        'landing-pages/landing-pages.service.ts',
        'auto-post/auto-post.service.ts',
        'content-marketing/content-ads-studio/studio.module.ts',
      ];
      const expected = Object.fromEntries(
        files.map((f) => [f, hash(fs.readFileSync(path.join(root, 'apps/api/src', f)))]),
      );
      const code = `const fs=require('fs'),crypto=require('crypto'),files=${JSON.stringify(files)};console.log(JSON.stringify({sources:Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync('src/'+f)).digest('hex')])),sharp:require('./package.json').dependencies.sharp}));`;
      const name = 'aibeego-image-source-' + runId,
        label = 'aibeego.image-test=' + runId;
      addCleanup(() => {
        const ids = docker(['ps', '-aq', '--filter', 'label=' + label]);
        if (ids) docker(['rm', '-f', ...ids.split(/\s+/)]);
        if (docker(['ps', '-aq', '--filter', 'label=' + label]))
          throw Error('Candidate verification container remains');
      });
      const image = JSON.parse(
        docker([
          'run',
          '--rm',
          '--name',
          name,
          '--label',
          label,
          '--network',
          'none',
          '--read-only',
          '--user',
          '1000:1000',
          'aibeego-api:sharp-candidate',
          'node',
          '-e',
          code,
        ]),
      );
      const folder = path.join(root, 'tmp/image-upload-lab');
      const records = fs
        .readdirSync(folder)
        .filter((f) => /^[a-f0-9]{12}\.json$/.test(f))
        .map((f) => JSON.parse(fs.readFileSync(path.join(folder, f))));
      const latest = Array.from(
        { length: 6 },
        (_, i) =>
          records
            .filter((r) => r.suite === `image-upload-stage-${i + 1}`)
            .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0],
      );
      const sourceEvidenceCurrent = latest.every((r) => {
        const hashes = r?.events.find((e) => e.type === 'setup')?.actual?.sourceHashes;
        return hashes && files.every((f) => hashes['apps/api/src/' + f] === expected[f]);
      });
      evidence('final-candidate.json', {
        imageId: JSON.parse(docker(['image', 'inspect', 'aibeego-api:sharp-candidate']))[0].Id,
        sources: image.sources,
        gates: latest.map((r) => ({ id: r?.id, status: r?.status, cleanup: r?.cleanup })),
        sourceEvidenceCurrent,
      });
      return {
        sourceMatch: JSON.stringify(image.sources) === JSON.stringify(expected),
        sharpDirect: image.sharp === '0.35.6',
        gatesPassed: latest.every((r) => r?.status === 'PASS' && r.cleanup === 'PASS'),
        sourceEvidenceCurrent,
      };
    },
  },
];
