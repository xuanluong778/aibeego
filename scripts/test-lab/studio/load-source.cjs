const fs = require('node:fs');
require('../../helpers/security-regression-harness.cjs');
const Module = require('node:module'),
  path = require('node:path'),
  previousResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...args) {
  for (const name of ['shared', 'database']) {
    const prefix = '@marketingspa/' + name;
    if (request === prefix || request.startsWith(prefix + '/')) {
      const relative = request === prefix ? 'dist/index.js' : request.slice(prefix.length + 1);
      return previousResolve.call(
        this,
        path.resolve(__dirname, '../../../packages', name, relative),
        parent,
        ...args,
      );
    }
  }
  return previousResolve.call(this, request, parent, ...args);
};
const ts = require('typescript');
require.extensions['.ts'] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
