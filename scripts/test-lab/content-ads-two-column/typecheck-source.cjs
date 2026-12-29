const fs = require('node:fs'),
  path = require('node:path');
require('../studio/load-source.cjs');
const ts = require('typescript'),
  root = path.resolve(__dirname, '../../..');
const base = JSON.parse(
  fs.readFileSync(path.join(root, 'packages/config/tsconfig.base.json'), 'utf8'),
).compilerOptions;
// Optional isolated declarations from the current Shared source; avoid stale dist in local workspaces.
const sharedTypes = process.env.STUDIO_SHARED_TYPES_DIR || path.join(root, 'packages/shared/dist');
const targets = process.argv.includes('--web')
  ? [
      'apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx',
      'apps/web/src/components/content-marketing/content-ads-studio/studio-draft-inbox.tsx',
    ]
  : ['apps/api/src/content-marketing/content-ads-studio/studio.module.ts'];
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
      'react-dom': [path.join(path.dirname(require.resolve('@types/react-dom/package.json')), 'index.d.ts')],
      '@marketingspa/shared': [path.join(sharedTypes, 'index.d.ts')],
      '@marketingspa/shared/dist/*': ['packages/shared/dist/*'],
      '@marketingspa/database': ['packages/database/dist/index.d.ts'],
      multer: [
        path.join(path.dirname(require.resolve('@types/multer/package.json')), 'index.d.ts'),
      ],
    },
  },
  root,
).options;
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
const extra = path.join(root, 'tmp/content-ads-studio/css-modules.d.ts');
fs.mkdirSync(path.dirname(extra), { recursive: true });
fs.writeFileSync(
  extra,
  'declare module "*.module.css" { const classes: Record<string,string>; export default classes; }',
);
const program = ts.createProgram([...targets.map((f) => path.join(root, f)), extra], options, host);
const diagnostics = ts.getPreEmitDiagnostics(program),
  own = diagnostics.filter((d) =>
    d.file?.fileName.replace(/\\/g, '/').includes('/content-ads-studio/'),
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
    'tmp/content-ads-studio/typecheck-' + (process.argv.includes('--web') ? 'web' : 'api') + '.txt',
  ),
  format(diagnostics),
);
process.exitCode = diagnostics.length ? 1 : 0;
if (process.argv.includes('--emit') && !diagnostics.length) {
  const out = path.join(root, 'tmp/content-ads-studio/build/api');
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
  const wrapper = 'apps/api/src/content-marketing/content-marketing.module.ts';
  const compiled = ts.transpileModule(fs.readFileSync(path.join(root, wrapper), 'utf8'), {
    compilerOptions: emitOptions,
  }).outputText;
  fs.writeFileSync(path.join(out, 'content-marketing/content-marketing.module.js'), compiled);
  console.log(
    JSON.stringify({
      apiEmitted: fs.existsSync(
        path.join(out, 'content-marketing/content-ads-studio/studio.module.js'),
      ),
    }),
  );
}
