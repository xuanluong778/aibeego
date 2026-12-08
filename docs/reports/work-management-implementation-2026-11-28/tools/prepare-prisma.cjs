const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const store='/workspace/node_modules/.pnpm', folder=p=>fs.readdirSync(store).find(n=>n.startsWith(p));
const cli=path.join(store,folder('prisma@'),'node_modules/prisma/build/index.js');
const client=path.join(store,folder('@prisma+client@'),'node_modules/@prisma/client');
fs.mkdirSync('/qa/node_modules/@prisma',{recursive:true});
for(const [p,target] of [['.pnpm',store],['typescript','/workspace/node_modules/typescript'],['@prisma/client',client]]) if(!fs.existsSync('/qa/node_modules/'+p)) fs.symlinkSync(target,'/qa/node_modules/'+p);
for(const p of ['','apps/api','apps/worker','packages/database']){let t=path.join('/qa',p,'node_modules/@prisma/client');fs.mkdirSync(path.dirname(t),{recursive:true});try{fs.unlinkSync(t)}catch{}fs.symlinkSync(client,t);}
fs.writeFileSync('/qa/packages/database/prisma/schema.qa.prisma',fs.readFileSync('/qa/packages/database/prisma/schema.prisma','utf8').replace(/(provider\s*=\s*"prisma-client-js")/,'$1\n output = "/qa/generated-client"'));
let r=spawnSync(process.execPath,[cli,'generate','--schema','/qa/packages/database/prisma/schema.qa.prisma'],{cwd:'/qa',encoding:'utf8',env:{...process.env,PRISMA_GENERATE_SKIP_AUTOINSTALL:'1'},timeout:90000});
console.log(r.stdout,r.stderr);if(r.status!==0)process.exit(1);
for(const p of ['','apps/api','apps/worker','packages/database']){let t=path.join('/qa',p,'node_modules/@prisma/client');fs.mkdirSync(path.dirname(t),{recursive:true});try{fs.unlinkSync(t)}catch{}fs.symlinkSync('/qa/generated-client',t);}
fs.writeFileSync('/qa/prisma-cli',cli);
