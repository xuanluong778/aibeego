const Module = require('node:module');
const { instrumentAssert } = require('./events.cjs');
const original = Module._load;
const traced = instrumentAssert(require('node:assert/strict'));
Module._load = function (name, ...rest) {
  if (['assert','assert/strict','node:assert','node:assert/strict'].includes(name)) return traced;
  return original.call(this, name, ...rest);
};
