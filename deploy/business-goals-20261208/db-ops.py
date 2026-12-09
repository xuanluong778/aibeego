"""Narrow deployment operations; credentials remain inside process/container environments."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[2]
BACKUP = ROOT / 'backups' / 'business-goals-20261208'
CLIENT = 'codex-business-goals-dbops-20261208'
MIGRATION = ROOT / 'packages/database/prisma/migrations/20261208090000_business_goal_planner/migration.sql'

def run(args, **kwargs):
    return subprocess.run(args, check=True, capture_output=True, **kwargs)

def inspect_database():
    configuration = json.loads(run(['docker', 'inspect', 'marketingspa-api']).stdout)[0]
    environment = dict(item.split('=', 1) for item in configuration['Config']['Env'] if '=' in item)
    url = urlsplit(environment['DATABASE_URL'])
    if url.hostname != '116.118.45.72' or url.port != 5433 or url.path != '/marketingspa':
        raise RuntimeError('Configured database target changed; refusing migration or backup.')
    return configuration, url

def sql(statement):
    result = run(['docker', 'exec', '-i', CLIENT, 'psql', '-X', '-v', 'ON_ERROR_STOP=1', '-A', '-t'], input=statement.encode())
    return result.stdout.decode().strip()

def main():
    configuration, url = inspect_database()
    action = sys.argv[1]
    if action == 'backup':
        BACKUP.mkdir(parents=True, exist_ok=True)
        environment = os.environ.copy()
        environment.update(PGHOST=url.hostname, PGPORT=str(url.port), PGUSER=unquote(url.username), PGPASSWORD=unquote(url.password), PGDATABASE=url.path[1:])
        run(['docker', 'run', '-d', '--name', CLIENT, '--network', 'aibeego_default',
             '--env', 'PGHOST', '--env', 'PGPORT', '--env', 'PGUSER', '--env', 'PGPASSWORD', '--env', 'PGDATABASE',
             'postgres:16-alpine', 'sleep', '7200'], env=environment)
        baseline = sql("SELECT json_build_object('database', current_database(), 'version', current_setting('server_version'), 'scenarioCount', (SELECT count(*) FROM business_goal_scenarios), 'plannerExists', EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_goal_scenarios' AND column_name='planner'), 'migrationTable', to_regclass('public._prisma_migrations') IS NOT NULL);")
        (BACKUP / 'database-before.json').write_text(baseline, encoding='utf-8')
        print('Database inspected; starting full compressed backup.', flush=True)
        run(['docker', 'exec', CLIENT, 'pg_dump', '--format=custom', '--no-owner', '--no-acl', '--file=/tmp/before.dump'])
        listing = run(['docker', 'exec', CLIENT, 'pg_restore', '--list', '/tmp/before.dump']).stdout
        if b'business_goal_scenarios' not in listing:
            raise RuntimeError('Backup does not contain the business goal table.')
        target = BACKUP / 'before.dump'
        if target.exists():
            raise RuntimeError('Existing backup must not be overwritten.')
        run(['docker', 'cp', f'{CLIENT}:/tmp/before.dump', str(target)])
        web = json.loads(run(['docker', 'inspect', 'marketingspa-web']).stdout)[0]
        manifest = {'date': '2026-12-08', 'target': {'host': url.hostname, 'port': url.port, 'database': url.path[1:]},
                    'backup': target.name, 'bytes': target.stat().st_size, 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                    'apiImage': configuration['Image'], 'webImage': web['Image'], 'baseline': json.loads(baseline)}
        (BACKUP / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
        print(json.dumps(manifest), flush=True)
    elif action == 'migrate':
        manifest = json.loads((BACKUP / 'manifest.json').read_text(encoding='utf-8'))
        dump = BACKUP / manifest['backup']
        if hashlib.sha256(dump.read_bytes()).hexdigest() != manifest['sha256']:
            raise RuntimeError('Backup verification failed.')
        text = MIGRATION.read_text(encoding='utf-8')
        expected = 'ALTER TABLE "business_goal_scenarios" ADD COLUMN IF NOT EXISTS "planner" JSONB;'
        if [line.strip() for line in text.splitlines() if line.strip() and not line.startswith('--')] != [expected]:
            raise RuntimeError('Only the reviewed additive migration is allowed.')
        checksum = hashlib.sha256(MIGRATION.read_bytes()).hexdigest()
        migration_name = MIGRATION.parent.name
        baseline = manifest['baseline']
        record = ''
        if baseline['migrationTable']:
            record = f"INSERT INTO public._prisma_migrations (id,checksum,finished_at,migration_name,logs,rolled_back_at,started_at,applied_steps_count) SELECT gen_random_uuid()::text,'{checksum}',now(),'{migration_name}',NULL,NULL,now(),1 WHERE NOT EXISTS(SELECT 1 FROM public._prisma_migrations WHERE migration_name='{migration_name}' AND finished_at IS NOT NULL AND rolled_back_at IS NULL);"
        result = sql("BEGIN; SELECT pg_advisory_xact_lock(12082026, 501); SET LOCAL lock_timeout='10s'; " + expected + ' ' + record + ' COMMIT;')
        after = json.loads(sql("SELECT json_build_object('scenarioCount',(SELECT count(*) FROM business_goal_scenarios),'plannerType',(SELECT data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='business_goal_scenarios' AND column_name='planner'),'legacyRows',(SELECT count(*) FROM business_goal_scenarios WHERE planner IS NULL));"))
        if after['plannerType'] != 'jsonb':
            raise RuntimeError('Migration verification failed.')
        (BACKUP / 'migration-after.json').write_text(json.dumps(after, indent=2), encoding='utf-8')
        print(json.dumps({'migration': migration_name, 'status': 'applied', 'after': after}))
    elif action == 'verify-candidate':
        environment = os.environ.copy()
        container_environment = dict(item.split('=',1) for item in configuration['Config']['Env'] if '=' in item)
        environment['DATABASE_URL'] = container_environment['DATABASE_URL']
        program = "const p=new(require('@marketingspa/database').PrismaClient)();(async()=>{const count=await p.businessGoalScenario.count();await p.businessGoalScenario.findMany({take:1,select:{id:true,planner:true}});console.log(JSON.stringify({candidatePrisma:'connected',scenarioCount:count,plannerColumn:'readable'}));await p.$disconnect()})().catch(e=>{console.error(e.message);process.exitCode=1});"
        result=run(['docker','run','--rm','--network','aibeego_default','--env','DATABASE_URL','aibeego-api:local-business-goals-20261208','node','-e',program],env=environment)
        print(result.stdout.decode().strip())
    else:
        raise RuntimeError('Unknown action')

if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError as error:
        print(error.stderr.decode(errors='replace'), file=sys.stderr)
        raise SystemExit(error.returncode)
