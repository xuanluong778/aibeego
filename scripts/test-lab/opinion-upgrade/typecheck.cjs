const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const ts = require('/app/node_modules/typescript');

// Stage source tree onto container-local Linux filesystem to avoid slow Windows bind-mount stat loops
const srcRoot = '/workspace';
const root = '/tmp/tc-workspace';
fs.mkdirSync(root + '/packages', { recursive: true });
fs.mkdirSync(root + '/apps/api', { recursive: true });
fs.mkdirSync(root + '/apps/web', { recursive: true });
execFileSync('cp', ['-a', srcRoot + '/packages/config', root + '/packages/config']);
execFileSync('cp', ['-a', srcRoot + '/packages/shared', root + '/packages/shared']);
execFileSync('cp', ['-a', srcRoot + '/packages/database', root + '/packages/database']);
execFileSync('cp', ['-a', srcRoot + '/apps/api/tsconfig.json', root + '/apps/api/tsconfig.json']);
execFileSync('cp', ['-a', srcRoot + '/apps/api/src', root + '/apps/api/src']);
execFileSync('cp', ['-a', srcRoot + '/apps/web/tsconfig.json', root + '/apps/web/tsconfig.json']);
execFileSync('cp', ['-a', srcRoot + '/apps/web/src', root + '/apps/web/src']);
const base = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.base.json', 'utf8'));
const next = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.nextjs.json', 'utf8'));
const nestjs = JSON.parse(fs.readFileSync(root + '/packages/config/tsconfig.nestjs.json', 'utf8'));
const web = JSON.parse(fs.readFileSync(root + '/apps/web/tsconfig.json', 'utf8'));
const api = JSON.parse(fs.readFileSync(root + '/apps/api/tsconfig.json', 'utf8'));

function checkProgram(label, compilerOptsJson, baseDir, targetRelPaths, fallbackFile) {
  const converted = ts.convertCompilerOptionsFromJson(compilerOptsJson, baseDir);
  if (converted.errors.length) {
    throw new Error(
      label +
        ' tsconfig error: ' +
        converted.errors.map((e) => ts.flattenDiagnosticMessageText(e.messageText, '\n')).join('; '),
    );
  }
  const options = converted.options;
  const targets = targetRelPaths.map((p) => root + '/' + p);
  const host = ts.createCompilerHost(options);
  const cache = ts.createModuleResolutionCache(root, (x) => x, options);
  host.resolveModuleNames = (names, containingFile) =>
    names.map((name) => {
      const local = ts.resolveModuleName(name, containingFile, options, host, cache).resolvedModule;
      if (local) return local;
      return ts.resolveModuleName(name, fallbackFile, options, host, cache).resolvedModule;
    });

  const program = ts.createProgram(targets, options, host);
  const focus = new Set(targets);
  const targetErrors = [];
  for (const target of targets) {
    const sf = program.getSourceFile(target);
    if (!sf) {
      targetErrors.push({ file: target, code: 0, line: null, message: 'Missing source file in program' });
      continue;
    }
    const diags = [
      ...program.getSyntacticDiagnostics(sf),
      ...program.getSemanticDiagnostics(sf),
    ];
    for (const d of diags) {
      if (!d.file || focus.has(d.file.fileName)) {
        targetErrors.push({
          file: d.file?.fileName || target,
          code: d.code,
          line: d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : null,
          message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
        });
      }
    }
  }
  return {
    targetCount: targets.length,
    targetErrors,
  };
}

const webTargets = [
  'apps/web/src/types/content-marketing.ts',
  'apps/web/src/lib/content-marketing-form.ts',
  'apps/web/src/hooks/use-content-marketing.ts',
  'apps/web/src/components/content-marketing/personal-opinion-form.tsx',
  'apps/web/src/components/content-marketing/personal-post-studio.tsx',
];

const apiTargets = [
  'apps/api/src/openai/openai.service.ts',
  'apps/api/src/content-marketing/opinion-article-extractor.util.ts',
  'apps/api/src/content-marketing/opinion-video-story.util.ts',
  'apps/api/src/content-marketing/opinion-originality.util.ts',
  'apps/api/src/content-marketing/opinion-analyze.logic.ts',
  'apps/api/src/content-marketing/opinion-generate.logic.ts',
  'apps/api/src/content-marketing/dto/content-marketing.dto.ts',
  'apps/api/src/content-marketing/content-marketing.service.ts',
  'apps/api/src/content-marketing/content-marketing.controller.ts',
];

const dbDecl = root + '/packages/database/src/index.ts';
const sharedDecl = root + '/packages/shared/src/index.ts';
const ssrfDecl = root + '/packages/shared/src/ssrf-fetch.ts';

const webRes = checkProgram(
  'web',
  {
    ...base.compilerOptions,
    ...next.compilerOptions,
    ...web.compilerOptions,
    incremental: false,
    noEmit: true,
    skipLibCheck: true,
    paths: {
      '@/*': [root + '/apps/web/src/*'],
      '@marketingspa/shared': [sharedDecl],
    },
    typeRoots: ['/app/apps/web/node_modules/@types', '/app/node_modules/@types'],
  },
  root + '/apps/web',
  webTargets,
  '/app/apps/web/typecheck.ts',
);

const apiRes = checkProgram(
  'api',
  {
    ...base.compilerOptions,
    ...nestjs.compilerOptions,
    ...api.compilerOptions,
    rootDir: undefined,
    incremental: false,
    noEmit: true,
    skipLibCheck: true,
    paths: {
      '@/*': [root + '/apps/api/src/*'],
      '@marketingspa/shared': [sharedDecl],
      '@marketingspa/shared/dist/ssrf-fetch': [ssrfDecl],
      '@marketingspa/database': [dbDecl],
    },
    typeRoots: ['/app/apps/api/node_modules/@types', '/app/node_modules/@types'],
  },
  root + '/apps/api',
  apiTargets,
  '/app/apps/api/typecheck.ts',
);

const summary = {
  compiler: ts.version,
  noEmit: true,
  apiTargetCount: apiRes.targetCount,
  webTargetCount: webRes.targetCount,
  apiErrors: apiRes.targetErrors,
  webErrors: webRes.targetErrors,
};

fs.writeFileSync('/output/typecheck-diagnostics.json', JSON.stringify(summary, null, 2));
console.log('OPINION_TYPE_RESULT ' + JSON.stringify(summary));
