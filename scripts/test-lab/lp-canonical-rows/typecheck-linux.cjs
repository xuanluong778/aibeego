const fs = require('node:fs'), path = require('node:path');
const ts = require('/app/node_modules/typescript');
const root = '/workspace';
// The old build image predates current schema fields. Generate declarations from
// the real schema in /output only; never migrate/connect to the website database.
const {createRequire}=require('node:module'),{spawnSync}=require('node:child_process');
const dbRequire=createRequire('/app/packages/database/package.json');
fs.copyFileSync('/app/packages/database/package.json','/output/package.json');
if(!fs.existsSync('/output/node_modules'))fs.symlinkSync('/app/packages/database/node_modules','/output/node_modules','dir');
const schema=fs.readFileSync(root+'/packages/database/prisma/schema.prisma','utf8').replace(/generator client\s*\{/, 'generator client {\n  output = "/output/prisma-client"');
fs.writeFileSync('/output/schema.prisma',schema);
const generated=spawnSync(process.execPath,[dbRequire.resolve('prisma/build/index.js'),'generate','--schema','/output/schema.prisma','--no-engine'],{cwd:'/output',encoding:'utf8',timeout:60000,env:{...process.env,DATABASE_URL:'postgresql://fixture:fixture@127.0.0.1:1/isolated',PRISMA_GENERATE_SKIP_AUTOINSTALL:'1'}});
fs.writeFileSync('/output/prisma-generate.log',(generated.stdout||'')+'\n'+(generated.stderr||''));
if(generated.status!==0||!fs.existsSync('/output/prisma-client/index.d.ts'))throw Error('Isolated Prisma generation failed: '+(generated.stderr||'').slice(-1200));
const base = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.base.json'));
const next = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.nextjs.json'));
const web = JSON.parse(fs.readFileSync(root + '/apps/web/tsconfig.json'));
const converted = ts.convertCompilerOptionsFromJson({
  ...base.compilerOptions, ...next.compilerOptions, ...web.compilerOptions,
  incremental: false, noEmit: true, experimentalDecorators: true, emitDecoratorMetadata: true,
  paths: { '@/*': [root + '/apps/web/src/*'], '@marketingspa/shared': [root + '/packages/shared/src/index.ts'] },
  typeRoots: ['/app/apps/web/node_modules/@types', '/app/node_modules/@types'],
}, root + '/apps/web');
if (converted.errors.length) throw Error(ts.formatDiagnosticsWithColorAndContext(converted.errors, { getCanonicalFileName: x => x, getCurrentDirectory: () => root, getNewLine: () => '\n' }));
const options = converted.options;
const targetList = process.env.LP_TYPECHECK_FILES ? JSON.parse(process.env.LP_TYPECHECK_FILES) : JSON.parse(fs.readFileSync(root+'/scripts/test-lab/lp-canonical-rows/product-files.json','utf8'));
const targets = targetList.map(p=>root+'/'+p);
const host = ts.createCompilerHost(options);
const cache = ts.createModuleResolutionCache(root, x => x, options);
host.resolveModuleNames = (names, containingFile) => names.map(name => {
  if(name==='@prisma/client')return {resolvedFileName:'/output/prisma-client/index.d.ts',extension:ts.Extension.Dts,isExternalLibraryImport:true};
  const local = ts.resolveModuleName(name, containingFile, options, host, cache).resolvedModule;
  if (local) return local;
  const fallback = containingFile.includes('/packages/shared/') ? '/app/packages/shared/typecheck.ts' : containingFile.includes('/apps/api/') ? '/app/apps/api/typecheck.ts' : '/app/apps/web/typecheck.ts';
  return ts.resolveModuleName(name, fallback, options, host, cache).resolvedModule;
});
const program = ts.createProgram(targets, options, host);
const diagnostics = ts.getPreEmitDiagnostics(program).map(d => ({ file: d.file?.fileName, code: d.code, line: d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null, message: ts.flattenDiagnosticMessageText(d.messageText, '\n') }));
fs.writeFileSync('/output/all-diagnostics.json', JSON.stringify(diagnostics, null, 2));
const focus = new Set(targets);
const errors = diagnostics.filter(d => !d.file || focus.has(d.file));
console.log('P0_TYPE_RESULT ' + JSON.stringify({ compiler: ts.version, targetErrors: errors, targetCount: targets.length, noEmit: true, dependencyDiagnostics: diagnostics.length - errors.length }));
