// Run source-level units without importing application bootstrap or a database client.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Module = require('node:module');
const root = path.resolve(__dirname, '../..');

// Backups can contain the packages but lose pnpm's junctions. No files are changed.
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  try {
    return originalResolve.call(this, request, parent, ...rest);
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' || request.startsWith('.') || path.isAbsolute(request))
      throw error;
    const parts = request.split('/');
    const name = request.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    const store = path.join(root, 'node_modules/.pnpm');
    for (const entry of fs
      .readdirSync(store)
      .filter((s) => s.startsWith(name.replace('/', '+') + '@'))
      .sort()
      .reverse()) {
      try {
        return originalResolve.call(
          this,
          request,
          { ...parent, paths: [path.join(store, entry, 'node_modules')] },
          ...rest,
        );
      } catch {
        /* try another installed version */
      }
    }
    throw error;
  }
};
const ts = require('typescript');
function parse(file) {
  return ts.createSourceFile(
    file,
    fs.readFileSync(path.join(root, file), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}
function nodes(source, predicate) {
  const found = [];
  function visit(node) {
    if (predicate(node)) found.push(node);
    ts.forEachChild(node, visit);
  }
  visit(source);
  return found;
}
function evaluate(code, globals = {}) {
  const js = ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      experimentalDecorators: true,
    },
  }).outputText;
  return vm.runInNewContext(js, {
    require,
    exports: {},
    Buffer,
    structuredClone,
    URL,
    Date,
    console,
    process,
    setTimeout,
    clearTimeout,
    ...globals,
  });
}
function functions(file, names, globals = {}) {
  const source = parse(file);
  const code = names
    .map((name) => {
      const matches = nodes(source, (n) => ts.isFunctionDeclaration(n) && n.name?.text === name);
      if (matches.length !== 1) throw new Error(`Expected one source function: ${name}`);
      return matches[0].getText(source).replace(/^export\s+/, '');
    })
    .join('\n');
  return evaluate(`${code}\n;({${names.join(',')}});`, globals);
}
function methods(file, names, globals = {}) {
  const source = parse(file);
  const code = names
    .map((name) => {
      const matches = nodes(
        source,
        (n) => ts.isMethodDeclaration(n) && n.name.getText(source) === name,
      );
      if (matches.length !== 1) throw new Error(`Expected one source method: ${name}`);
      return matches[0].getText(source).replace(/^(?:private|public|protected)\s+/, '');
    })
    .join(',\n');
  return evaluate(`({${code}});`, globals);
}
function constants(file, names, globals = {}) {
  const source = parse(file);
  const code = names
    .map((name) => {
      const found = nodes(
        source,
        (n) => ts.isVariableDeclaration(n) && n.name.getText(source) === name,
      );
      if (found.length !== 1) throw new Error(`Expected one source constant: ${name}`);
      return `const ${found[0].getText(source)};`;
    })
    .join('\n');
  return evaluate(`${code}\n;({${names.join(',')}});`, globals);
}
function sourceClass(file, name, globals = {}) {
  const source = parse(file);
  const matches = nodes(source, (n) => ts.isClassDeclaration(n) && n.name?.text === name);
  if (matches.length !== 1) throw new Error(`Expected one source class: ${name}`);
  const code = matches[0].getText(source).replace(/\bexport\s+class\b/, 'class');
  return evaluate(`${code}\n;${name};`, globals);
}
module.exports = { root, ts, parse, nodes, evaluate, functions, methods, constants, sourceClass };
