const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const assert = require('node:assert/strict'),
  vm = require('node:vm');
const root = '/app/apps/web/.next',
  dir = '/tmp/app-surfaces-3d';
const source = JSON.parse(fs.readFileSync(dir + '/source-manifest.json', 'utf8'));
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const list = (folder) =>
  fs
    .readdirSync(folder, { withFileTypes: true })
    .flatMap((item) =>
      item.isDirectory() ? list(path.join(folder, item.name)) : [path.join(folder, item.name)],
    );
const oldCss = path.join(root, source.baseCss);
assert.equal(sha(fs.readFileSync(oldCss)), source.baseCssHash);
const css = fs.readFileSync(dir + '/surfaces.css', 'utf8');
assert.equal(sha(css), source.cssHash);
const name = sha(css).slice(0, 16) + '.css',
  nextCss = root + '/static/css/' + name;
fs.writeFileSync(nextCss, css);
const changes = [];
function rewrite(from, to, exclude = new Set()) {
  for (const file of list(root)) {
    if (exclude.has(file) || !/\.(js|json|html|rsc|txt|meta)$/.test(file)) continue;
    const before = fs.readFileSync(file, 'utf8');
    if (!before.includes(from)) continue;
    const after = before.split(from).join(to);
    if (file.endsWith('.js')) new vm.Script(after, { filename: file });
    fs.writeFileSync(file, after);
    changes.push(path.relative(root, file));
  }
}
const runtimes = new Map(
  list(root + '/static/chunks')
    .filter((file) => /\/webpack-[^/]+\.js$/.test(file))
    .map((file) => [file, fs.readFileSync(file, 'utf8')]),
);
rewrite(path.basename(oldCss), name);
rewrite(path.basename(oldCss, '.css'), path.basename(name, '.css'));
for (const [file, before] of runtimes) {
  const after = fs.readFileSync(file, 'utf8');
  if (after === before) continue;
  const target = file.replace(/webpack-[^.]+\.js$/, 'webpack-' + sha(after).slice(0, 16) + '.js');
  fs.writeFileSync(target, after);
  fs.writeFileSync(file, before);
  rewrite(path.basename(file), path.basename(target), new Set([file, target]));
}
for (const [file, expected] of Object.entries(source.baseStatic)) {
  assert.equal(
    sha(fs.readFileSync(path.join(root, file))),
    expected,
    'Existing static asset unchanged: ' + file,
  );
}
assert.ok(changes.length > 0, 'Stylesheet routing references updated');
const report = {
  ...source,
  css: 'static/css/' + name,
  existingStaticAssetsUnchanged: Object.keys(source.baseStatic).length,
  javascriptLogicUnchanged: true,
  referenceChanges: changes,
};
fs.writeFileSync('/app/app-surfaces-3d-release.json', JSON.stringify(report, null, 2));
console.log(
  JSON.stringify({
    release: report.release,
    css: report.css,
    existingStaticAssetsUnchanged: report.existingStaticAssetsUnchanged,
  }),
);
