"""Restore once, retaining pre-existing orphan rows without weakening new FK writes."""
import hashlib
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

root = Path('/opt/aibeego9999')
release = sys.argv[1]
if not re.fullmatch(r'[A-Za-z0-9._-]+', release):
    raise SystemExit('Invalid release')
marker = root / 'CLONED_ONCE.json'
if marker.exists():
    raise SystemExit('Database was already cloned. Refusing a second import.')
folder = root / 'releases' / release
dump = folder / 'database.dump'
compose = ['docker', 'compose']
def sql(query):
    return subprocess.check_output(compose + ['exec', '-T', 'postgres', 'psql', '-U', 'aibeego', '-d', 'aibeego9999', '-Atc', query], cwd=root).decode().strip()
if sql("SELECT count(*) FROM information_schema.tables WHERE table_schema='public';") != '0':
    raise SystemExit('Target database is not empty. Refusing to overwrite it.')
postgres = subprocess.check_output(compose + ['ps', '-q', 'postgres'], cwd=root).decode().strip()
subprocess.run(['docker', 'cp', str(dump), postgres + ':/tmp/initial-clone.dump'], check=True)
content = subprocess.check_output(['docker', 'exec', postgres, 'pg_restore', '--no-owner', '--no-privileges', '--file=-', '/tmp/initial-clone.dump'])
# Source has orphan rows despite its declared FK constraints. Load those FKs as
# NOT VALID first, then validate each individually. NOT VALID still checks new
# writes; the source rows remain byte-for-byte unchanged.
pattern = rb'(ADD CONSTRAINT [^;\n]+ FOREIGN KEY [^;\n]+)(;)'
content, changed = re.subn(pattern, lambda m: m[0] if b'NOT VALID' in m[1] else m[1] + b' NOT VALID;', content)
result = subprocess.run(compose + ['exec', '-T', 'postgres', 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-U', 'aibeego', '-d', 'aibeego9999'], cwd=root, input=b'BEGIN;\n' + content + b'\nCOMMIT;\n', stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
(folder / 'restore.log').write_bytes(result.stdout)
if result.returncode:
    raise SystemExit('Restore failed and was rolled back. See the private restore.log.')
record = {'release': release, 'source': 'local application database', 'sha256': hashlib.file_digest(dump.open('rb'), 'sha256').hexdigest(), 'clonedAt': datetime.now(timezone.utc).isoformat(), 'importPolicy': 'once-only'}
marker.write_text(json.dumps(record, indent=2))
marker.chmod(0o600)
validation = """DO $$ DECLARE r record; BEGIN
FOR r IN SELECT conrelid, conname FROM pg_constraint WHERE contype='f' AND NOT convalidated LOOP
BEGIN EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I', r.conrelid::regclass, r.conname);
EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'Existing orphan data: %', r.conname;
END; END LOOP; END $$;"""
sql(validation)
invalid = json.loads(sql("SELECT coalesce(json_agg(conname), '[]'::json) FROM pg_constraint WHERE contype='f' AND NOT convalidated;"))
record['sourceOrphanForeignKeys'] = invalid
record['foreignKeysProcessed'] = changed
marker.write_text(json.dumps(record, indent=2))
subprocess.run(['docker', 'exec', postgres, 'rm', '/tmp/initial-clone.dump'], check=True)
print(json.dumps(record), flush=True)
