const fs = require('node:fs'), path = require('node:path');
const ts = require('/app/node_modules/typescript');
const root = '/workspace';
const base = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.base.json'));
const next = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.nextjs.json'));
const web = JSON.parse(fs.readFileSync(root + '/apps/web/tsconfig.json'));
const converted = ts.convertCompilerOptionsFromJson({
  ...base.compilerOptions, ...next.compilerOptions, ...web.compilerOptions,
  incremental: false, noEmit: true,
  paths: { '@/*': [root + '/apps/web/src/*'], '@marketingspa/shared': [root + '/packages/shared/src/index.ts'] },
  typeRoots: ['/app/apps/web/node_modules/@types', '/app/node_modules/@types'],
}, root + '/apps/web');
if (converted.errors.length) throw Error(ts.formatDiagnosticsWithColorAndContext(converted.errors, { getCanonicalFileName: x => x, getCurrentDirectory: () => root, getNewLine: () => '\n' }));
const options = converted.options;
const targets = ['packages/shared/src/landing-page-template-content.ts', 'packages/shared/src/landing-page-template-content-review.ts', 'packages/shared/src/landing-page-template-controls.ts', ...['content-dialog', 'schedule-input', 'value-input', 'sidebar', 'slot-group', 'field-ai'].map(name=>'apps/web/src/components/landing-pages/landing-page-template-'+name+(name==='sidebar'?'.ts':'.tsx'))].map(p=>root+'/'+p);
const host = ts.createCompilerHost(options);
const cache = ts.createModuleResolutionCache(root, x => x, options);
host.resolveModuleNames = (names, containingFile) => names.map(name => {
  const local = ts.resolveModuleName(name, containingFile, options, host, cache).resolvedModule;
  if (local) return local;
  const fallback = containingFile.includes('/packages/shared/') ? '/app/packages/shared/typecheck.ts' : '/app/apps/web/typecheck.ts';
  return ts.resolveModuleName(name, fallback, options, host, cache).resolvedModule;
});
const program = ts.createProgram(targets, options, host);
const diagnostics = ts.getPreEmitDiagnostics(program).map(d => ({ file: d.file?.fileName, code: d.code, line: d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null, message: ts.flattenDiagnosticMessageText(d.messageText, '\n') }));
fs.writeFileSync('/output/all-diagnostics.json', JSON.stringify(diagnostics, null, 2));
const focus = new Set(targets);
const errors = diagnostics.filter(d => !d.file || focus.has(d.file));
console.log('P0_TYPE_RESULT ' + JSON.stringify({ compiler: ts.version, targetErrors: errors, targetCount: targets.length, noEmit: true, dependencyDiagnostics: diagnostics.length - errors.length }));
