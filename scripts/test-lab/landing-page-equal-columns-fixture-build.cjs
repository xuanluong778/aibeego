const fs = require('node:fs');
const path = require('node:path');
const ts = require('/app/node_modules/typescript');
const shared = require('/app/packages/shared/dist');
const base = '/workspace/apps/web/src/components/landing-pages';
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} };
  cache.set(file, module);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const requireFixture = name => {
    if (name === '@marketingspa/shared') return shared;
    if (name.startsWith('./')) return load(path.resolve(path.dirname(file), name + '.ts'));
    throw new Error('Unexpected fixture import: ' + name);
  };
  new Function('require', 'module', 'exports', js)(requireFixture, module, module.exports);
  return module.exports;
}
const catalog = load(path.join(base, 'landing-page-section-library-catalog.ts'));
const source = fs.readFileSync(path.join(base, 'landing-page-section-library-preview.tsx'), 'utf8');
const ast = ts.createSourceFile('preview.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declaration = ast.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'buildSectionLibraryPreviewSpec');
if (!declaration) throw new Error('Preview fixture factory not found');
const js = ts.transpileModule(declaration.getText(ast).replace(/^export\s+/, ''), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const factory = new Function('createEmptyLandingPageSpec', 'LANDING_PAGE_THEME_PRESETS', 'sanitizeLandingPageDraftSpec', 'materializeSectionLibraryTemplate', js + '\nreturn buildSectionLibraryPreviewSpec;')(
  shared.createEmptyLandingPageSpec, shared.LANDING_PAGE_THEME_PRESETS,
  shared.sanitizeLandingPageDraftSpec, catalog.materializeSectionLibraryTemplate,
);
const spec = factory(catalog.getSectionLibraryTemplate('imgc-04'));
fs.writeFileSync('/output/columns-fixture.json', JSON.stringify(spec, null, 2));
console.log(JSON.stringify({ template: 'imgc-04', blocks: spec.blocks.length, type: spec.blocks[0].type, headline: spec.blocks[0].headline }));
