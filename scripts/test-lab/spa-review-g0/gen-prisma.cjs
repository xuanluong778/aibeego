const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const pkg=require.resolve('@prisma/client/package.json',{paths:['/app/packages/database']});
const outDir=path.resolve(path.dirname(pkg),'../../.prisma/client');
const raw=fs.readFileSync('/workspace/packages/database/prisma/schema.prisma','utf8');
const patched=raw.replace('provider = "prisma-client-js"','provider = "prisma-client-js"\n  output = '+JSON.stringify(outDir));
fs.writeFileSync('/app/packages/database/qa-gen.prisma',patched);
execFileSync('/app/packages/database/node_modules/.bin/prisma',['generate','--schema=/app/packages/database/qa-gen.prisma'],{cwd:'/app/packages/database',stdio:'inherit'});
