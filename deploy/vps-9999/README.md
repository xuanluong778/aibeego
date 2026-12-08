# VPS 160.22.122.33:9999

Deployed release details and validation: [DEPLOYMENT-20261203.md](DEPLOYMENT-20261203.md).

Runtime: `/opt/aibeego9999`, Compose project `aibeego9999`. PostgreSQL and Redis
use private Docker networking and persistent named volumes. API, web and worker
run compiled production images. The only published port is `9999`.
API and web are rebuilt from commit `92e05e9`. The worker preserves the exact
compiled artifact from the local running container because its repository source
has existing SLA schema and Google Ads adapter compilation errors.

The initial database is a one-time snapshot of the database used by the local
application. `initialize-once.sh` refuses a second import and refuses to overwrite
a nonempty database. It writes `/opt/aibeego9999/CLONED_ONCE.json` after a successful
transactional restore. Do not remove that marker or database volume to update code.

Normal restart (does not import data):

```sh
cd /opt/aibeego9999
docker compose up -d
```

Code updates: load new production images, change `RELEASE` in the server's `.env`,
run `docker compose run --rm migrate` if needed, then `docker compose up -d`.
Keep `.env`, `runtime.env`, database volumes, `uploads`, and `CLONED_ONCE.json`.
The runtime environment and database archive contain private data and belong
outside version control. Build outputs are under `tmp/vps-9999/<release>` locally.
