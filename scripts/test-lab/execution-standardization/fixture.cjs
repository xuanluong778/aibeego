const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const harness = require('../../helpers/security-regression-harness.cjs');
const root = harness.root;
class Logger { log() {} warn() {} error() {} }
class HttpError extends Error {
  constructor(message) { super(typeof message === 'string' ? message : message.message); this.response = message; }
  getStatus() { return 400; }
}
function load(file, bindings = {}, env = {}) {
  const code = harness.ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { target: harness.ts.ScriptTarget.ES2022, module: harness.ts.ModuleKind.CommonJS, experimentalDecorators: true },
    fileName: file,
    reportDiagnostics: true,
  });
  const errors = (code.diagnostics || []).filter(d => d.category === harness.ts.DiagnosticCategory.Error);
  if (errors.length) throw Error(harness.ts.formatDiagnosticsWithColorAndContext(errors, {
    getCanonicalFileName: f => f, getCurrentDirectory: () => root, getNewLine: () => '\n',
  }));
  const exports = {};
  const context = vm.createContext({
    exports, console: { log() {}, warn() {}, error() {} }, Date, Buffer, URL, setTimeout, clearTimeout,
    process: { env },
    fetch() { throw Error('Network forbidden in execution fixtures'); },
    require(request) {
      if (Object.hasOwn(bindings, request)) return bindings[request];
      if (request === 'zod') return require('zod');
      if (request === '@nestjs/common') return { Injectable: () => x => x, Optional: () => () => {}, Logger, BadRequestException: HttpError, ForbiddenException: HttpError, NotFoundException: HttpError };
      if (request === 'crypto' || request === 'node:crypto') return require('node:crypto');
      throw Error('Unbound dependency (DB/network imports forbidden): ' + request + ' in ' + file);
    },
  });
  vm.runInContext(code.outputText, context, { filename: file });
  return exports;
}
function guard() { return load('packages/shared/src/marketing-autopilot-guardrail.ts'); }
function uiHashes() {
  const crypto = require('node:crypto'), result = {};
  function walk(dir) {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, d.name);
      if (d.isDirectory()) walk(f);
      else if (d.isFile()) result[path.relative(root, f).split(path.sep).join('/')] = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    }
  }
  walk(path.join(root, 'apps/web/src'));
  return result;
}
module.exports = { root, load, guard, uiHashes, Logger, HttpError, harness };
