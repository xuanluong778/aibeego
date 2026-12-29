const fs = require('fs'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  B = require('../spa-review-g0/baseline.cjs');
module.exports = ['api', 'web'].map((kind, i) => ({
  id: 'BUILD-0' + (i + 1),
  title: kind === 'api' ? 'API overlay chỉ Studio đã compile' : 'Full Next.js production build',
  input: { kind, source: 'frozen context', websiteDBUsed: false },
  expected: { exit: 0, candidate: true },
  run({ out }) {
    const r = spawnSync(
      process.execPath,
      ['scripts/test-lab/content-ads-p0/release.cjs', 'build-' + kind],
      { cwd: B.root, windowsHide: true, encoding: 'utf8', timeout: 1600000, maxBuffer: 3e6 },
    );
    fs.writeFileSync(path.join(out, 'build-' + kind + '.log'), (r.stdout || '') + (r.stderr || ''));
    return {
      exit: r.status,
      candidate: fs.existsSync(
        path.join(B.root, 'tmp/content-ads-p0-20261228', kind + '-candidate.json'),
      ),
    };
  },
}));
