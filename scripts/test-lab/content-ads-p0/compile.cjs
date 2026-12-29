const fs = require('fs'),
  path = require('path'),
  { spawnSync } = require('child_process'),
  B = require('../spa-review-g0/baseline.cjs');
module.exports = ['api', 'web'].map((kind, i) => ({
  id: 'COMPILE-0' + (i + 1),
  title: kind === 'api' ? 'API Studio typecheck và emit' : 'Web Studio typecheck',
  input: { kind, scope: 'Studio + imported dependencies' },
  expected: { exit: 0 },
  run({ out }) {
    let sharedLog = '';
    if (kind === 'api') {
      const s = spawnSync(
        process.execPath,
        ['scripts/test-lab/content-ads-p0/compile-shared.cjs'],
        { cwd: B.root, windowsHide: true, encoding: 'utf8', timeout: 180000, maxBuffer: 8e6 },
      );
      sharedLog = (s.stdout || '') + (s.stderr || '');
      if (s.status !== 0) {
        fs.writeFileSync(path.join(out, kind + '-typecheck.log'), sharedLog);
        return { exit: s.status };
      }
    }
    const r = spawnSync(
      process.execPath,
      ['scripts/test-lab/studio/typecheck.cjs', kind === 'api' ? '--emit' : '--web'],
      {
        cwd: B.root,
        env: {
          ...process.env,
          STUDIO_SHARED_TYPES_DIR: path.join(B.root, 'tmp/content-ads-p0-20261228/shared'),
        },
        windowsHide: true,
        encoding: 'utf8',
        timeout: 180000,
        maxBuffer: 8e6,
      },
    );
    fs.writeFileSync(
      path.join(out, kind + '-typecheck.log'),
      sharedLog + (r.stdout || '') + (r.stderr || ''),
    );
    return { exit: r.status };
  },
}));
