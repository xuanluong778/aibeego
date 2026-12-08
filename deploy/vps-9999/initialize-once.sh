#!/usr/bin/env bash
set -euo pipefail
cd /opt/aibeego9999
release=${1:?release required}
[[ "$release" =~ ^[A-Za-z0-9._-]+$ ]] || exit 2
dump="releases/$release/database.dump"
marker=CLONED_ONCE.json
if [[ -f "$marker" ]]; then
    echo 'Database clone was already completed. Refusing to import again.'
    exit 3
fi
test -f "$dump"
docker compose up -d --wait postgres redis
tables=$(docker compose exec -T postgres psql -U aibeego -d aibeego9999 -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';")
if [[ "$tables" != '0' ]]; then
    echo 'The target database is not empty. Refusing to overwrite it.' >&2
    exit 4
fi
python3 restore-snapshot.py "$release"
docker compose exec -T postgres psql -U aibeego -d aibeego9999 -Atc "SELECT 'users='||count(*) FROM users; SELECT 'organizations='||count(*) FROM organizations; SELECT 'tasks='||count(*) FROM work_tasks;"
