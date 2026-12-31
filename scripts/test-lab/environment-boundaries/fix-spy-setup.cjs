const fs=require('fs'),path=require('path'),f=path.join(__dirname,'worker.cjs');let s=fs.readFileSync(f,'utf8');
s=s.replace("const bash=process.platform===", "const shellPath=p=>process.platform==='win32'?p.replaceAll('\\\\','/').replace(/^([A-Za-z]):/,(_,d)=>'/'+d.toLowerCase()):p;\nconst bash=process.platform===");
s=s.replace("ENV_GUARD_PROBE_LOG:probe};const probeRun=processRun(bash,['--noprofile','--norc','-c','git'],env)","ENV_GUARD_PROBE_LOG:shellPath(probe),ENV_GUARD_FAKE_BIN:shellPath(fakeBin)};const probeRun=processRun(bash,['--noprofile','--norc','-c','export PATH=\"$ENV_GUARD_FAKE_BIN:/usr/bin:/bin\"; git'],env)");
s=s.replace("['--noprofile','--norc',path.join(root,'deploy-production.sh').replaceAll('\\\\','/'),'--check-environment']","['--noprofile','--norc','-c','export PATH=\"$ENV_GUARD_FAKE_BIN:/usr/bin:/bin\"; exec /bin/bash --noprofile --norc \"$1\" --check-environment','env-check',shellPath(path.join(root,'deploy-production.sh'))]");
fs.writeFileSync(f,s);
