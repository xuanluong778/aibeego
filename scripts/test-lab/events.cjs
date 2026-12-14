const { AsyncLocalStorage } = require('node:async_hooks');
const { inspect } = require('node:util');
const context = new AsyncLocalStorage();
function clean(value, key = '', seen = new WeakSet()) {
  if (/token|secret|authorization|cookie|passwordHash|encrypted/i.test(key)) return '[Đã ẩn thông tin xác thực]';
  if (value === undefined) return '[undefined]';
  if (typeof value === 'string') return value.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,'[JWT đã ẩn]').replace(/ms_refresh_token=[^;\s]+/g,'ms_refresh_token=[đã ẩn]');
  if (typeof value === 'function') return value.toString();
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (Object.prototype.toString.call(value) === '[object Date]') return value.toISOString();
  if (Object.prototype.toString.call(value) === '[object RegExp]') return value.toString();
  if (value instanceof Map) return clean([...value.entries()], key, seen);
  if (value instanceof Set) return clean([...value], key, seen);
  if (!value || typeof value !== 'object') return value;
  if (Buffer.isBuffer(value)) return { bytes: value.length, text: value.toString('utf8').slice(0, 1000) };
  if (seen.has(value)) return '[Tham chiếu lặp]';
  seen.add(value);
  const result = Array.isArray(value) ? [] : {};
  for (const k of Object.keys(value)) result[k] = clean(value[k], k, seen);
  return result;
}
function emit(event) {
  const item = { at: new Date().toISOString(), caseId: context.getStore(), ...event };
  process.stdout.write('LAB_EVENT ' + JSON.stringify(clean(item)) + '\n');
}
function instrumentAssert(original) {
  function wrap(name, fn) {
    return function (...args) {
      const id = context.getStore();
      if (!id) return Reflect.apply(fn, original, args);
      const stack = new Error().stack.split('\n').find(s => /test-security|acceptance\.cjs/.test(s))?.trim();
      const unary = ['ok', 'assert'].includes(name);
      const names={equal:'Giá trị phải bằng expected',strictEqual:'Giá trị phải bằng expected',deepEqual:'Nội dung phải khớp expected',deepStrictEqual:'Nội dung phải khớp expected',notEqual:'Giá trị phải khác expected',notStrictEqual:'Giá trị phải khác expected',ok:'Điều kiện bắt buộc phải đúng',assert:'Điều kiện bắt buộc phải đúng',match:'Nội dung phải khớp mẫu',rejects:'Phải trả lỗi đúng điều kiện',throws:'Phải phát sinh lỗi đúng điều kiện'};
      const data = { type: 'assertion', title: names[name]||'Đối chiếu '+name, operator: name, source: stack,
        input: clean(args), expected: unary ? {condition:'Điều kiện truthy',evaluation:true} : ['rejects', 'throws'].includes(name) ? args[1] || 'Phải phát sinh lỗi' : ['doesNotThrow', 'doesNotReject'].includes(name) ? 'Không phát sinh lỗi' : args[1], actual: unary?{value:args[0],evaluation:Boolean(args[0])}:args[0] };
      let observedError;
      const errorDetails = e => ({ name: e?.name, message: e?.message, httpStatus: typeof e?.getStatus === 'function' ? e.getStatus() : e?.status, code: e?.code });
      if (['throws','doesNotThrow','rejects','doesNotReject'].includes(name)) {
        const first=args[0];
        const capture=e=>{observedError=errorDetails(e);throw e;};
        if (typeof first==='function') args[0]=function(){try{const v=first();return v?.then?v.catch(capture):v;}catch(e){return capture(e);}};
        else if(first?.then)args[0]=first.catch(capture);
      }
      try {
        const output = Reflect.apply(fn, original, args);
        if (output?.then) return output.then(v => { emit({ ...data, status: 'PASS', actual: observedError || 'Không phát sinh lỗi' }); return v; }, e => { emit({ ...data, status: 'FAILED', actual: observedError || e.actual || e.message }); throw e; });
        emit({ ...data, status: 'PASS',actual:observedError||data.actual }); return output;
      } catch (e) { emit({ ...data, status: 'FAILED', actual: e.actual ?? e.message }); throw e; }
    };
  }
  const base = wrap('assert', original);
  return new Proxy(base, { get(_, key) {
    if (key === 'strict') return base;
    return typeof original[key] === 'function' ? wrap(String(key), original[key]) : original[key];
  } });
}
module.exports = { context, emit, clean, instrumentAssert };
