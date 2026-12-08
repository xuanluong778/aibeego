# Deployment 03/12/2026

Running URL: http://160.22.122.33:9999

Server directory: `/opt/aibeego9999`. Compose project: `aibeego9999`.
Release tag: `20261203-92e05e9`. Services restart automatically with Docker.
Only Nginx publishes a host port (`9999`); API, web, PostgreSQL and Redis use the
deployment's private Docker network.

## Build artifacts

API and web were rebuilt for Linux/amd64 from commit `92e05e9`. These are compiled
Node.js production applications distributed as Docker image archives, rather than
a single native executable. The runtime images do not require the source checkout.

Local artifacts are in `tmp/vps-9999/20261203-92e05e9/`; copies and SHA256 manifests
are on the VPS under `releases/20261203-92e05e9/`.

| Archive | Bytes | SHA256 |
| --- | ---: | --- |
| aibeego9999-backend-20261203-92e05e9.tar.gz | 355964765 | d70076a385563bfa0c4ca873dfecc4382185dec9c5182ac0983f8a79688c34e1 |
| aibeego9999-web-20261203-92e05e9.tar.gz | 181476732 | 294c721395201a92fab3da46cd3c3a23fe596691c7a75b484790085f4906bc3f |
| aibeego9999-proxy-20261203-92e05e9.tar.gz | 26418696 | e130dc878668a6c60b045d72ecb0527e28586aa228e0af7431fabfd311135716 |

The worker source has six existing compilation errors involving legacy SLA fields
and missing Google Ads mutation adapters. This deployment preserves the compiled
worker that was running locally: source image
`sha256:12b5546da4d41b3a40cedd8654397fd3cd85b85920ac1ce546f03b632bf1af37`.
It is packaged as `aibeego9999-worker:20261203-92e05e9` and its heartbeat is healthy.

## One-time database clone

The selected source was the database actually used by the local application,
`116.118.45.72:5433/marketingspa`. It was copied into a new PostgreSQL instance and
database `aibeego9999`, with separate credentials and a persistent Docker volume.
The source database was read only during export. 733 local upload files were copied.

The snapshot retained 55 users, 61 organizations and 19 work tasks. These counts
were checked again after removing the disposable authentication test fixture.
Eleven work-management migrations were applied successfully; the database has
118 historical applied migration records and zero failed migrations.

The source contains existing orphan references. A first transactional restore
rolled back when PostgreSQL tried to validate them. The successful restore kept
all source rows, loaded foreign keys as NOT VALID, and validated them individually.
All except these six were validated:

- `customers_lead_source_id_fkey`
- `landing_page_domain_connections_landing_page_id_fkey`
- `landing_page_events_landing_page_id_fkey`
- `landing_page_versions_landing_page_id_fkey`
- `leads_landing_page_id_fkey`
- `leads_lead_source_id_fkey`

These six still enforce foreign keys for new writes, while retaining the existing
orphan rows. No source rows were deleted or rewritten to hide the inconsistency.

`/opt/aibeego9999/CLONED_ONCE.json` records the successful snapshot hash and import.
A second invocation of `initialize-once.sh` was tested and refused with exit code 3.
Normal `docker compose up -d` and future code updates do not import this snapshot.

## Verification

- API TypeScript build and production Next.js build succeeded.
- Work-management RBAC and collaboration unit tests both returned ALL_PASS.
- Public `/health`, `/ready`, `/login`, `/`, `/pricing` and `/work-management/my`
  returned HTTP 200.
- Readiness confirmed PostgreSQL, Redis and worker heartbeat.
- All 18 JavaScript/CSS resources referenced by the login page returned HTTP 200.
- Login, authenticated profile, refresh rotation and logout passed using a temporary
  verified account; the account, organization, role and login-attempt row were removed.
- The refresh cookie is HttpOnly. Nginx removes its Secure flag specifically for
  this explicitly HTTP deployment on port 9999.
- Nginx configuration validation passed. All six containers were running at handover.

The existing local Google public client ID was embedded in the web build and
checked in the compiled JavaScript. External Google/Meta OAuth and other third-party
providers were not tested for this IP/HTTP origin; provider origin/redirect settings
may need configuration separately.

## Operations

```sh
cd /opt/aibeego9999
docker compose ps
docker compose logs --tail=100 api web worker nginx
docker compose up -d
```

Keep `.env`, `runtime.env`, `uploads/`, persistent volumes and `CLONED_ONCE.json`
when updating code. The environment files and database archive contain private
data and were not committed to Git.
