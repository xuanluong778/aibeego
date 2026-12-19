const {test}=require('node:test');const assert=require('node:assert/strict');const {spawnSync}=require('node:child_process');const path=require('node:path');
const {clean}=require('./events.cjs');
test('Sanitize credentials, preserve exact fixture input and falsy values',()=>{
 const v=clean({password:'Fixture-only-password-7!',accessToken:'sensitive',flag:false,value:0,missing:undefined});
 assert.equal(v.password,'Fixture-only-password-7!');assert.notEqual(v.accessToken,'sensitive');assert.equal(v.flag,false);assert.equal(v.value,0);assert.equal(v.missing,'[undefined]');
});
test('A wrong expected value is FAILED and preserves both values',()=>{
 const script="const {context,instrumentAssert}=require('./scripts/test-lab/events.cjs');context.run('FAILURE-PROBE',()=>{try{instrumentAssert(require('node:assert/strict')).equal(403,200)}catch{process.exitCode=1}})";
 const r=spawnSync(process.execPath,['-e',script],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8'});
 assert.equal(r.status,1);const e=JSON.parse(r.stdout.trim().slice(10));assert.equal(e.status,'FAILED');assert.equal(e.expected,200);assert.equal(e.actual,403);
});
test('Expected rejection shows the real HTTP error and keeps original assertion',()=>{
 const script="const {context,instrumentAssert}=require('./scripts/test-lab/events.cjs');context.run('ERROR-PROBE',async()=>{const e=new Error('Denied');e.getStatus=()=>403;await instrumentAssert(require('node:assert/strict')).rejects(async()=>{throw e},e=>e.getStatus()===403)})";
 const r=spawnSync(process.execPath,['-e',script],{cwd:path.resolve(__dirname,'../..'),encoding:'utf8'});
 assert.equal(r.status,0);const e=JSON.parse(r.stdout.trim().slice(10));assert.equal(e.status,'PASS');assert.equal(e.actual.httpStatus,403);assert.equal(e.actual.message,'Denied');
});
test('HTTP run endpoint rejects cross-origin and missing token',async()=>{
 const r=await fetch('http://127.0.0.1:4318/api/runs',{method:'POST',headers:{Origin:'https://other.example','Content-Type':'application/json'},body:JSON.stringify({suite:'unit-1-4'})});assert.equal(r.status,403);
 const unknown=await fetch('http://127.0.0.1:4318/api/runs/../../package.json');assert.notEqual(unknown.status,200);
});
