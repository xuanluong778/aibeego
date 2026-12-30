const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'../..');
const evidence=require('./evidence.cjs');evidence.atomic=require('./lp-canonical-rows/atomic.cjs')(evidence.atomic,path.join(root,'tmp/test-lab-lp-builder-audit'));
const {createLab}=require('./lab-server.cjs');
createLab({root,port:4439,output:path.join(root,'tmp/test-lab-lp-builder-audit'),suites:JSON.parse(fs.readFileSync(path.join(root,'tmp/lp-builder-audit-20261230/suites.json')))}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1;});
