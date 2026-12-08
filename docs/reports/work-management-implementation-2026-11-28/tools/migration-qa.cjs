const fs=require('fs'),{spawnSync}=require('child_process');
const cli=fs.readFileSync('/qa/prisma-cli','utf8');
const run=args=>{const r=spawnSync(process.execPath,[cli,...args],{cwd:'/qa',encoding:'utf8',timeout:90000});if(r.status!==0)throw Error(r.stdout+'\n'+r.stderr);return r.stdout};
console.log(run(['db','push','--schema','/workspace/.tmp/work-management-upgrade/schema-before.prisma','--skip-generate']));
const sql=run(['migrate','diff','--from-schema-datamodel','/workspace/.tmp/work-management-upgrade/schema-before.prisma','--to-schema-datamodel','/qa/packages/database/prisma/schema.prisma','--script']);
fs.writeFileSync('/results/stage-2-migration-generated.sql',sql);
fs.writeFileSync('/qa/stage-2-migration.sql',sql);
console.log(run(['db','execute','--schema','/qa/packages/database/prisma/schema.prisma','--file','/qa/stage-2-migration.sql']));
