const fs = require('node:fs'),
  path = require('node:path');
require('./studio/load-source.cjs');
const ts = require('typescript'),
  root = path.resolve(__dirname, '../..');
const base = JSON.parse(
  fs.readFileSync(path.join(root, 'packages/config/tsconfig.base.json'), 'utf8'),
).compilerOptions;
const targets = process.argv.includes('--web')
 ? ['apps/web/src/components/seo-settings/wordpress-plugin-section.tsx','apps/web/src/components/seo-settings/publishing-section.tsx','apps/web/src/components/seo-settings/seo-settings-view.tsx']
 : ['apps/api/src/seo-settings/seo-settings.module.ts','apps/api/src/content-ai/content-ai.module.ts'];
const options = ts.convertCompilerOptionsFromJson(
  {
    ...base,
    module: 'CommonJS',
    moduleResolution: 'Node',
    jsx: 'preserve',
    experimentalDecorators: true,
    emitDecoratorMetadata: true,
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    declaration: false,
    declarationMap: false,
    noEmit: true,
    incremental: false,
    baseUrl: root,
    paths: {
      '@/*': ['apps/web/src/*'],
      express: [path.join(path.dirname(require.resolve('@types/express/package.json')), 'index.d.ts')],
      '@marketingspa/shared': ['packages/shared/dist/index.d.ts'],
      '@marketingspa/shared/dist/*': ['packages/shared/dist/*'],
      '@marketingspa/database': ['packages/database/dist/index.d.ts'],
      multer: [
        path.join(path.dirname(require.resolve('@types/multer/package.json')), 'index.d.ts'),
      ],
    },
  },
  root,
).options;
// This Windows backup retains pnpm packages but not all junctions. Resolve real declaration packages.
for (const entry of fs.readdirSync(path.join(root,'node_modules/.pnpm'))) {
  const match = /^@types\+([^@]+)@/.exec(entry);
  if (!match) continue;
  try {
    const directory = path.dirname(require.resolve('@types/'+match[1]+'/package.json'));
    const meta = JSON.parse(fs.readFileSync(path.join(directory,'package.json'),'utf8'));
    const file = path.join(directory,meta.types || meta.typings || 'index.d.ts');
    if(fs.existsSync(file)) options.paths[match[1].replace('__','/')] = [file];
  } catch {}
}
options.typeRoots = [
  path.dirname(path.dirname(require.resolve('@types/node/package.json'))),
  path.dirname(path.dirname(require.resolve('@types/react/package.json'))),
];
const host = ts.createCompilerHost(options),
  standard = host.resolveModuleNames;
host.resolveModuleNames = (names, containing) =>
  names.map((name) => {
    const found = ts.resolveModuleName(name, containing, options, host).resolvedModule;
    if (found) return found;
    try {
      let file;
      try {
        file = require.resolve(name, { paths: [path.dirname(containing)] });
      } catch {
        file = require.resolve(name);
      }
      if (file.endsWith('.js') && fs.existsSync(file.replace(/\.js$/, '.d.ts')))
        file = file.replace(/\.js$/, '.d.ts');
      if (!/\.[cm]?tsx?$/.test(file)) {
        let directory = path.dirname(file);
        for (let i = 0; i < 8; i++) {
          const pkg = path.join(directory, 'package.json');
          if (fs.existsSync(pkg)) {
            const meta = JSON.parse(fs.readFileSync(pkg, 'utf8'));
            if (meta.name === name && (meta.types || meta.typings)) {
              const candidate = path.resolve(directory, meta.types || meta.typings);
              if (fs.existsSync(candidate)) {
                file = candidate;
                break;
              }
            }
          }
          directory = path.dirname(directory);
        }
      }
      if (!/\.[cm]?tsx?$/.test(file)) return undefined;
      return {
        resolvedFileName: file,
        extension: file.endsWith('.d.ts') ? ts.Extension.Dts : ts.Extension.Ts,
        isExternalLibraryImport: !name.startsWith('.'),
      };
    } catch {
      return undefined;
    }
  });
const extra = path.join(root, 'tmp/maz-seo-hardening-20261212/css-modules.d.ts');
fs.mkdirSync(path.dirname(extra), { recursive: true });
fs.writeFileSync(
  extra,
  'declare module "*.module.css" { const classes: Record<string,string>; export default classes; }',
);
const program = ts.createProgram([...targets.map((f) => path.join(root, f)), extra], options, host);
const diagnostics = ts.getPreEmitDiagnostics(program),
  own = diagnostics.filter((d) =>
    d.file?.fileName.replace(/\\/g, '/').includes('/seo-settings/'),
  );
const format = (ds) =>
  ts.formatDiagnosticsWithColorAndContext(ds, {
    getCanonicalFileName: (f) => f,
    getCurrentDirectory: () => root,
    getNewLine: () => '\n',
  });
console.log(format(own));
console.log(
  JSON.stringify({
    scope: targets,
    featureErrors: own.length,
    otherDependencyDiagnostics: diagnostics.length - own.length,
  }),
);
fs.writeFileSync(
  path.join(
    root,
    'tmp/maz-seo-hardening-20261212/typecheck-' + (process.argv.includes('--web') ? 'web' : 'api') + '.txt',
  ),
  format(diagnostics),
);
process.exitCode = diagnostics.length ? 1 : 0;
if (process.argv.includes('--emit') && !diagnostics.length) {
  const out = path.join(root, 'tmp/maz-seo-hardening-20261212/build/api');
  fs.mkdirSync(out, { recursive: true });
  const emitOptions = {
    ...options,
    noEmit: false,
    rootDir: path.join(root, 'apps/api/src'),
    outDir: out,
  };
  const emitHost = ts.createCompilerHost(emitOptions);
  emitHost.resolveModuleNames = host.resolveModuleNames;
  const built = ts
    .createProgram(
      targets.map((f) => path.join(root, f)),
      emitOptions,
      emitHost,
    )
    .emit();
  if (built.emitSkipped) throw new Error('API emit skipped');
  console.log(
    JSON.stringify({
      apiEmitted: fs.existsSync(
        path.join(out, 'seo-settings/seo-settings.module.js'),
      ),
    }),
  );
}
