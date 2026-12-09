// Run in the dependency build image. Copies source only into the disposable container.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = '/workspace';
for (const part of ['apps/web/src', 'packages/shared/src', 'apps/api/src/business-goals']) {
  fs.cpSync(path.join(root, part), path.join('/app', part), { recursive: true });
}
fs.mkdirSync('/app/scripts', { recursive: true });
const tests = [
  'test-business-goal-planner.ts',
  'test-business-goal-plan-form.ts',
  'test-business-goal-metrics.ts',
  'test-business-goals-regression.ts',
];
for (const file of tests) fs.copyFileSync(path.join(root, 'scripts', file), path.join('/app/scripts', file));
const config = JSON.parse(fs.readFileSync(path.join(root, 'scripts/business-goals.tsconfig.json'), 'utf8'));
config.compilerOptions.paths['@marketingspa/shared/dist/business-goal-planner'] = ['../../packages/shared/src/business-goal-planner.ts'];
fs.writeFileSync('/app/scripts/business-goals.tsconfig.json', JSON.stringify(config));
const tsx = require('node:module').createRequire('/app/packages/database/package.json').resolve('tsx/cli');
for (const file of tests) {
  execFileSync(process.execPath, [tsx, '--tsconfig', '/app/scripts/business-goals.tsconfig.json', '/app/scripts/' + file], { cwd: '/app', stdio: 'inherit' });
}
const ts = require('/app/node_modules/typescript');
const configFile = '/app/scripts/business-goals.tsconfig.json';
const loaded = ts.readConfigFile(configFile, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(loaded.config, ts.sys, path.dirname(configFile));
const program = ts.createProgram(parsed.fileNames, parsed.options);
const diagnostics = ts.getPreEmitDiagnostics(program);
// Unmodified dictionary files contain duplicate keys in the existing repository.
// Keep those visible; fail on any other diagnostic, including every planner change.
const known = diagnostics.filter(item => item.code === 1117 &&
  /\/apps\/web\/src\/i18n\/dictionaries\/(en|vi)\.ts$/.test(item.file?.fileName || ''));
const unexpected = diagnostics.filter(item => !known.includes(item));
if (known.length) console.log('EXISTING repository dictionary duplicate-key errors: ' + known.length);
if (unexpected.length) {
  console.error(ts.formatDiagnosticsWithColorAndContext(unexpected, { getCanonicalFileName:file=>file, getCurrentDirectory:()=>'/app', getNewLine:()=> '\n' }));
  process.exitCode = 1;
} else console.log('PASS no TypeScript diagnostics in the changed planner and its other dependencies');
