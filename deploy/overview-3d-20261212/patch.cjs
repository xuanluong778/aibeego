// The same scoped feature-release mechanism used by the existing pricing/goals releases.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const crypto = require('node:crypto'),
  vm = require('node:vm');
const root = '/app/apps/web/.next',
  dir = '/tmp/overview-3d-release';
const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'source-manifest.json'), 'utf8'));
const files = (folder) =>
  fs
    .readdirSync(folder, { withFileTypes: true })
    .flatMap((item) =>
      item.isDirectory() ? files(path.join(folder, item.name)) : [path.join(folder, item.name)],
    );
const appManifest = JSON.parse(fs.readFileSync(root + '/app-build-manifest.json', 'utf8'));
const client = path.join(
  root,
  appManifest.pages['/(app)/overview/page'].find((file) => /overview\/page-/.test(file)),
);
const server = root + '/server/app/(app)/overview/page.js';
const beforeClient = fs.readFileSync(client, 'utf8'),
  beforeServer = fs.readFileSync(server, 'utf8');
assert.equal(
  sha(beforeClient),
  manifest.baseClient,
  'Base Overview client must match reviewed deployment',
);
assert.equal(
  sha(beforeServer),
  manifest.baseServer,
  'Base Overview server must match reviewed deployment',
);
const component = fs.readFileSync(dir + '/page.cjs', 'utf8');
const css = fs.readFileSync(dir + '/page.css', 'utf8');
assert.equal(sha(component), manifest.bundleHash);
assert.equal(sha(css), manifest.cssHash);
const cssName = 'overview-3d-' + sha(css).slice(0, 16) + '.css';
fs.writeFileSync(root + '/static/css/' + cssName, css);
function once(text, from, to) {
  assert.equal(text.split(from).length - 1, 1, 'Exactly one reviewed module boundary: ' + from);
  return text.replace(from, () => to);
}
function inject(before, isClient) {
  const ids = isClient
    ? {
        react: 59193,
        jsx: 25133,
        link: 28253,
        i18n: 90066,
        dashboard: 88965,
        credit: 74974,
        billing: 86854,
        card: 71180,
        badge: 72919,
        states: 49840,
        utils: 64661,
        content: 94349,
      }
    : {
        react: 19307,
        jsx: 61906,
        link: 63761,
        i18n: 96373,
        dashboard: 75127,
        credit: 74030,
        billing: 93520,
        card: 88866,
        badge: 49339,
        states: 15822,
        utils: 28583,
        content: 54173,
      };
  const get = (name) => '__OVRequire(' + ids[name] + ')';
  const imports = {
    react: get('react'),
    'react/jsx-runtime': get('jsx'),
    'next/link': get('link'),
    '@/i18n/i18n-provider': '({useT:' + get('i18n') + '.kj,useI18n:' + get('i18n') + '.s9})',
    '@/hooks/use-dashboard': '({useDashboardData:' + get('dashboard') + '.e})',
    '@/hooks/use-credit': '({useCreditBalance:' + get('credit') + '.JB})',
    '@/hooks/use-billing': '({useCurrentSubscription:' + get('billing') + '.KY})',
    '@/components/ui/card':
      '({Card:' +
      get('card') +
      '.Zp,CardHeader:' +
      get('card') +
      '.aR,CardTitle:' +
      get('card') +
      '.ZB,CardContent:' +
      get('card') +
      '.Wu})',
    '@/components/ui/badge': '({Badge:' + get('badge') + '.E})',
    '@/components/shared/page-state':
      '({LoadingState:' + get('states') + '.LoadingState,ErrorState:' + get('states') + '.W})',
    '@/lib/utils': '({cn:' + get('utils') + '.cn})',
    '@/lib/content-auto-post-routes': '({buildContentAutoPostHref:' + get('content') + '.sP})',
  };
  const compiled = component.replace(/require\("([^"]+)"\)/g, (_, name) => {
    assert.ok(imports[name], 'Dependency must be mapped to retained runtime: ' + name);
    return imports[name];
  });
  assert.ok(!compiled.includes('require('), 'No unresolved external imports');
  const helper =
    'var __OVRequire=' +
    (isClient ? 'n' : 'c') +
    ',__OVComponent=(function(){var module={exports:{}},exports=module.exports;' +
    compiled +
    ';return module.exports.default})();function __Overview3DPage(props){return ' +
    get('jsx') +
    '.jsxs(' +
    get('react') +
    '.Fragment,{children:[' +
    get('jsx') +
    '.jsx("link",{rel:"stylesheet",href:"/_next/static/css/' +
    cssName +
    '",precedence:"overview-3d"}),' +
    get('jsx') +
    '.jsx(__OVComponent,props)]})}';
  const boundary = isClient ? 'function P(){' : 'function L(){';
  const exported = isClient ? 'n.d(t,{default:()=>P});' : 'c.d(b,{default:()=>L});';
  let after = once(before, boundary, helper + boundary);
  after = once(
    after,
    exported,
    isClient ? 'n.d(t,{default:()=>__Overview3DPage});' : 'c.d(b,{default:()=>__Overview3DPage});',
  );
  new vm.Script(after);
  return after;
}
const afterClient = inject(beforeClient, true),
  afterServer = inject(beforeServer, false);
const oldHash = path.basename(client).match(/page-([a-f0-9]+)\.js$/)[1];
const newHash = sha(afterClient).slice(0, 16),
  nextClient = client.replace(oldHash, newHash);
fs.writeFileSync(nextClient, afterClient);
fs.writeFileSync(server, afterServer);
const changes = [];
function rewrite(from, to, skip = new Set()) {
  for (const file of files(root)) {
    if (skip.has(file) || !/\.(js|json|html|rsc|txt|meta)$/.test(file)) continue;
    const before = fs.readFileSync(file, 'utf8');
    if (!before.includes(from)) continue;
    const after = before.split(from).join(to);
    if (file.endsWith('.js')) new vm.Script(after);
    fs.writeFileSync(file, after);
    changes.push(path.relative(root, file));
  }
}
const runtimes = new Map(
  files(root + '/static/chunks')
    .filter((file) => /\/webpack-[^/]+\.js$/.test(file))
    .map((file) => [file, fs.readFileSync(file, 'utf8')]),
);
rewrite(oldHash, newHash, new Set([client, nextClient]));
for (const [file, before] of runtimes) {
  const now = fs.readFileSync(file, 'utf8');
  if (now === before) continue;
  const target = file.replace(/webpack-[^.]+\.js$/, 'webpack-' + sha(now).slice(0, 16) + '.js');
  fs.writeFileSync(target, now);
  fs.writeFileSync(file, before);
  rewrite(path.basename(file), path.basename(target), new Set([file, target, client, nextClient]));
}
for (const [file, expected] of Object.entries(manifest.baseAssets)) {
  assert.equal(
    sha(fs.readFileSync(path.join(root, file))),
    expected,
    'Existing static asset retained byte-for-byte: ' + file,
  );
}
const report = {
  ...manifest,
  client: path.relative(root, nextClient),
  css: 'static/css/' + cssName,
  existingStaticAssetsUnchanged: Object.keys(manifest.baseAssets).length,
  referenceChanges: changes,
};
fs.writeFileSync('/app/overview-3d-release.json', JSON.stringify(report, null, 2));
console.log(
  JSON.stringify({
    release: report.release,
    client: report.client,
    css: report.css,
    existingStaticAssetsUnchanged: report.existingStaticAssetsUnchanged,
  }),
);
