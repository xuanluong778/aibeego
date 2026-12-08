from pathlib import Path
import subprocess,tarfile
root=Path.cwd()
files=subprocess.check_output(['git','ls-files','--cached','--others','--exclude-standard','-z']).decode().split('\0')
with tarfile.open(root/'.tmp/work-management-upgrade/source.tar.gz','w:gz',compresslevel=1) as out:
 for f in files:
  if f and not f.startswith(('docs/','backups/','review-code/','tmp-credit-economy-build/','chatbot_cskh_bundle_')) and (root/f).is_file() and '.env' not in Path(f).name:
   out.add(root/f,arcname=f,recursive=False)
