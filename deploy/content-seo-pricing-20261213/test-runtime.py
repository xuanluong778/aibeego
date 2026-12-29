from pathlib import Path
import json,os,signal,subprocess,sys,time
STATE=Path('/tmp/content-seo-pricing-native');CANDIDATE=STATE/'candidate'
LIVE=Path('/var/www/marketingaut_usr/data/releases/aibeego-merge-20261208')
NODE='/var/www/marketingaut_usr/data/.nvm/versions/node/v22.22.3/bin/node'
pid_file=STATE/'test-web.pid'
if sys.argv[1]=='start-web':
 if pid_file.exists():raise RuntimeError('Test web already recorded.')
 cli=subprocess.check_output([NODE,'-e',"process.stdout.write(require('module').createRequire("+json.dumps(str(LIVE/'apps/web/package.json'))+").resolve('next/dist/bin/next'))"],text=True)
 log=(STATE/'test-web.log').open('ab')
 process=subprocess.Popen([NODE,cli,'start',str(CANDIDATE/'web'),'-p','4342','-H','127.0.0.1'],cwd=CANDIDATE/'web',env={**os.environ,'NODE_ENV':'production','API_INTERNAL_URL':'http://127.0.0.1:9'},stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
 pid_file.write_text(str(process.pid));print(json.dumps({'started':True,'pid':process.pid}))
else:
 if pid_file.exists():
  pid=int(pid_file.read_text());proc=Path('/proc')/str(pid)
  if proc.exists() and (proc/'stat').read_text().split()[2]!='Z' and (os.readlink(proc/'cwd')!=str(CANDIDATE/'web') or os.readlink(proc/'exe')!=NODE):raise RuntimeError('PID is not the owned test web.')
  if proc.exists():
   os.kill(pid,signal.SIGTERM)
   for _ in range(50):
    if not proc.exists() or (proc/'stat').read_text().split()[2]=='Z':break
    time.sleep(.1)
   else:os.kill(pid,signal.SIGKILL)
  pid_file.unlink()
 import socket
 s=socket.socket();s.settimeout(1);closed=s.connect_ex(('127.0.0.1',4342))!=0;s.close();print(json.dumps({'stopped':True,'portClosed':closed}))
