// Release the compiled pricing presentation over the existing web image.
// Existing login, plan loading, checkout and all other pages retain their current code.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), assert = require('node:assert/strict'), vm = require('node:vm');
const root = '/app/apps/web/.next', dir = '/tmp/pricing-redesign';
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const changes = [];
const files = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const record = (file, before, after) => {
  if (file.endsWith('.js')) new vm.Script(after, { filename: file });
  fs.writeFileSync(file, after);
  changes.push({ file: path.relative(root, file), before: hash(before), after: hash(after) });
};
function once(text, from, to) {
  assert.equal(text.split(from).length - 1, 1, 'Expected one match: ' + from);
  return text.replace(from, to);
}
function inject(text, client) {
  const req = client ? 'n' : 'c', jsx = client ? 25133 : 61906;
  const icons = `({Check:${req}(${client ? 76826 : 3196}).A,Loader2:${req}(${client ? 81232 : 11766}).A,ChevronDown:function(props){return ${req}(${jsx}).jsx("svg",{...props,xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round",children:${req}(${jsx}).jsx("path",{d:"m6 9 6 6 6-6"})})}})`;
  const imports = {
    react: `${req}(${client ? 59193 : 19307})`,
    'react/jsx-runtime': `${req}(${jsx})`,
    'lucide-react': icons,
    '@/components/ui/button': `({Button:${req}(${client ? 53702 : 79468}).$})`,
    '@/lib/format': `({formatCurrency:${req}(${client ? 26123 : 14915}).vv})`,
  };
  let component = fs.readFileSync(dir + '/overview.cjs', 'utf8');
  component = component.replace(/require\("([^"]+)"\)/g, (_, name) => { assert.ok(imports[name], 'Unknown dependency: ' + name); return imports[name]; });
  assert.ok(!component.includes('require('));
  const helper = `var __PricingOverview=(function(){var module={exports:{}},exports=module.exports;${component};return module.exports.PricingPlanOverview})();`;
  text = once(text, client ? 'let w={PENDING:' : 'let x={PENDING:', helper + (client ? 'let w={PENDING:' : 'let x={PENDING:'));
  const runtime = client ? 's' : 'd';
  const start = text.indexOf(`(0,${runtime}.jsx)("div",{id:"plans"`);
  const end = text.indexOf(`(0,${runtime}.jsx)(${client ? 'k' : 'A'},{orderId:`, start);
  assert.ok(start > 0 && end > start, 'Pricing presentation boundaries');
  const old = text.slice(start, end);
  assert.ok(old.includes('PLAN_FEATURE_LABELS') && old.includes('PLAN_LIMIT_LABELS'));
  text = text.slice(0, start) + `(0,${runtime}.jsx)(__PricingOverview,{plans:${client ? 'Q' : 'O'},pending:${client ? 'I' : 'F'}.isPending,onChoose:${client ? 'G' : 'P'}}),` + text.slice(end);
  text = once(text, 'className:"mx-auto max-w-7xl space-y-10 pb-12"', 'id:"pricing-redesign",className:"mx-auto max-w-7xl space-y-7 pb-12"');
  const oldSubtitle = String.raw`Chọn g\xf3i ph\xf9 hợp với c\xf4ng việc v\xe0 quy m\xf4 kinh doanh của bạn.`;
  text = once(text, oldSubtitle, 'Basic để bắt đầu · Pro để tự động hóa · VIP để mở rộng quy mô.');
  text = once(text, 'className:"text-sm text-emerald-700"', 'className:"text-sm text-emerald-200"');
  return text;
}
const client = root + '/static/chunks/app/(app)/pricing/page-0afac1e4c30ef2d1.js';
const server = root + '/server/app/(app)/pricing/page.js';
const clientBefore = fs.readFileSync(client, 'utf8'), serverBefore = fs.readFileSync(server, 'utf8');
assert.equal(hash(clientBefore), '658612a9b61c91800a48c1004076ef1650a9494ec65ba8a6b9331c0a22e0bb05');
assert.equal(hash(serverBefore), '6980242092a6d947f35d7b1507a8685637e6fcfa11d6620ec80055d86b8370d1');
const clientAfter = inject(clientBefore, true), newHash = hash(clientAfter).slice(0, 16);
const newClient = client.replace('0afac1e4c30ef2d1', newHash);
record(newClient, clientBefore, clientAfter);
record(server, serverBefore, inject(serverBefore, false));
function rewrite(from, to, skip = new Set()) {
  let count = 0;
  for (const file of files(root)) {
    if (skip.has(file) || !/\.(js|json|html|rsc|txt|meta)$/.test(file)) continue;
    const before = fs.readFileSync(file, 'utf8');
    if (!before.includes(from)) continue;
    record(file, before, before.split(from).join(to)); count++;
  }
  assert.ok(count > 0, 'References updated for ' + from);
}
const runtimes = new Map(files(root + '/static/chunks').filter(file => /\/webpack-[^/]+\.js$/.test(file)).map(file => [file, fs.readFileSync(file, 'utf8')]));
rewrite('0afac1e4c30ef2d1', newHash, new Set([client, newClient]));
const mainCss = fs.readdirSync(root + '/static/css').filter(file => fs.readFileSync(root + '/static/css/' + file, 'utf8').includes('.work-my-content-grid'));
assert.equal(mainCss.length, 1, 'Keep the current stylesheet including previous UI fixes');
const cssBefore = fs.readFileSync(root + '/static/css/' + mainCss[0], 'utf8');
const cssAfter = cssBefore + '\n' + fs.readFileSync(dir + '/pricing.css', 'utf8') + '\n#pricing-redesign>:not([hidden])~:not([hidden]){margin-top:1.75rem}';
const newCss = hash(cssAfter).slice(0, 16) + '.css';
record(root + '/static/css/' + newCss, cssBefore, cssAfter);
rewrite(mainCss[0], newCss, new Set([client, newClient, ...runtimes.keys()]));
for (const [file, before] of runtimes) {
  const after = fs.readFileSync(file, 'utf8');
  if (before === after) continue;
  const next = file.replace(/webpack-[^.]+\.js$/, 'webpack-' + hash(after).slice(0, 16) + '.js');
  record(next, before, after); fs.writeFileSync(file, before);
  rewrite(path.basename(file), path.basename(next), new Set([file, next, client]));
}
fs.writeFileSync('/app/pricing-redesign-release.json', JSON.stringify({ release: 'pricing-redesign-20261201', baseImage: 'aibeego-web:local-opinion-ai-white-20261130', componentSource: JSON.parse(fs.readFileSync(dir + '/source-manifest.json', 'utf8')), newClient: path.basename(newClient), newCss, changes }, null, 2));
console.log(JSON.stringify({ release: 'pricing-redesign-20261201', newClient: path.basename(newClient), newCss, changedFiles: changes.length }));
