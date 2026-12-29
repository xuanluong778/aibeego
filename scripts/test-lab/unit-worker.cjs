// Run existing source regressions in a fresh process; preserve real assertions.
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const Module = require('node:module');
const { context, emit, instrumentAssert } = require('./events.cjs');
const originalLoad = Module._load;
const nativeTest = require('node:test');
const nativeAssert = require('node:assert/strict');
const tracedAssert = instrumentAssert(nativeAssert);
const dirs = new Set(); let index = 0;
const originalMkdtemp = fs.mkdtempSync;
fs.mkdtempSync = function (...args) { const dir = originalMkdtemp.apply(this, args); dirs.add(dir); return dir; };
const promises = require('node:fs/promises'), asyncMkdtemp = promises.mkdtemp;
promises.mkdtemp = async function (...args) { const dir = await asyncMkdtemp.apply(this, args); dirs.add(dir); return dir; };
function test(name, options, fn) {
  if (typeof options === 'function') { fn = options; options = {}; }
  const id = 'UNIT-' + String(++index).padStart(3, '0');
  return nativeTest.test(name, options, async t => context.run(id, async () => {
    emit({ type: 'case-start', id, title: name, layer: 'Source thật; DB/mail được giả lập', input: { fixtureCode: fn.toString() } });
    const before=new Set(dirs);let failure;
    emit({type:'setup',status:'PASS',input:{testName:name},expected:'Fixture của case mới, không dùng DB website',actual:{fixtureProcess:process.pid,temporaryDirectories:[]}});
    try { await fn(t); }
    catch (error) { failure=error; }
    finally {
      const owned=[...dirs].filter(d=>!before.has(d));
      try {for(const dir of owned){if(!path.resolve(dir).startsWith(path.resolve(os.tmpdir())+path.sep))throw new Error('Đường dẫn cleanup không hợp lệ');fs.rmSync(dir,{recursive:true,force:true});if(fs.existsSync(dir))throw new Error('Không xóa được fixture');}emit({type:'teardown-case',status:'PASS',expected:'Không còn file fixture của case; dữ liệu giả lập hết phạm vi sử dụng',actual:{removedDirectories:owned,remainingDirectories:owned.filter(d=>fs.existsSync(d))}});}
      catch(e){failure ||= e;emit({type:'teardown-case',status:'FAILED',actual:e.message});}
    }
    emit({type:'case-end',status:failure?'FAILED':'PASS',error:failure?.message});
    if(failure)throw failure;
  }));
}
Module._load = function (request, ...rest) {
  if (request === 'node:test') return { ...nativeTest, test };
  if (['assert', 'assert/strict', 'node:assert', 'node:assert/strict'].includes(request)) return tracedAssert;
  return originalLoad.call(this, request, ...rest);
};
process.on('exit', () => {
  const errors = [];
  for (const dir of dirs) {
    const target = path.resolve(dir), parent = path.resolve(os.tmpdir());
    try {
      if (!target.startsWith(parent + path.sep)) throw new Error('Đường dẫn ngoài thư mục tạm');
      fs.rmSync(target, { recursive: true, force: true });
      if (fs.existsSync(target)) throw new Error('Thư mục tạm còn tồn tại');
    } catch (e) { errors.push({ path: dir, error: e.message }); }
  }
  emit({ type: 'cleanup', status: errors.length ? 'FAILED' : 'PASS', expected: 'Không còn thư mục fixture của lượt chạy', actual: { checkedDirectories: [...dirs], errors, databaseUsed: false, fixtureProcessDisposed: true } });
  if (errors.length) process.exitCode = 1;
});
const allowed = { 'proxy-chain': 'test-trust-proxy.cjs', 'unit-1-4': 'test-security-priority-1-4.cjs', 'unit-5-9': 'test-security-priority-5-9.cjs', 'unit-lab':'test-lab/test-lab.spec.cjs' };
if (!allowed[process.argv[2]]) throw new Error('Unknown suite');
emit({ type: 'setup', status: 'PASS', input: { suite: process.argv[2], isolation: 'Tiến trình riêng, dữ liệu giả lập mới, thư mục tạm riêng' }, expected: 'Không dùng database website', actual: 'Chỉ nạp source regression có trong danh sách cho phép' });
const harness=require('../helpers/security-regression-harness.cjs');
for(const name of ['functions','methods']){
 const original=harness[name];harness[name]=function(...args){const result=original(...args);for(const [key,fn] of Object.entries(result))if(typeof fn==='function')result[key]=function(...input){const snapshot=cleanInput(input);try{const v=Reflect.apply(fn,this,input);if(v?.then)return v.then(actual=>{emit({type:'call',title:key,status:'OBSERVED',input:snapshot,actual,expected:'Kết quả được đối chiếu ở assertion tiếp theo'});return actual;},e=>{emit({type:'call',title:key,status:'OBSERVED',input:snapshot,actual:{error:e.message,httpStatus:e.getStatus?.()},expected:'Lỗi cũng cần được đối chiếu ở assertion tiếp theo'});throw e;});emit({type:'call',title:key,status:'OBSERVED',input:snapshot,actual:v,expected:'Kết quả được đối chiếu ở assertion tiếp theo'});return v;}catch(e){emit({type:'call',title:key,status:'OBSERVED',input:snapshot,actual:{error:e.message,httpStatus:e.getStatus?.()},expected:'Lỗi cũng cần được đối chiếu ở assertion tiếp theo'});throw e;}};return result;};
}
function cleanInput(v){return require('./events.cjs').clean(v);}
require(path.resolve(__dirname, '..', allowed[process.argv[2]]));
