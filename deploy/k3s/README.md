# Dev CI/CD with K3s

> **Mô hình môi trường chuẩn:** Local `http://localhost:8080`; DEV `https://aibeego.com` (`dev` branch, namespace `aibeego-dev`); production `https://marketingautoaz.com` (`main` branch, workflow riêng). Xem [`docs/deployment-environments.md`](../../docs/deployment-environments.md) và [`deploy/environments.json`](../environments.json).

Target: `xuanluong778/aibeego`, branch `dev`, current dev VPS `116.118.45.72`.
Production is a different future VPS. The renderer rejects every namespace except
`aibeego-dev`.

Push `dev` runs Test Lab checks, then builds Web/API/Worker/migration Linux images
on GitHub Actions and publishes immutable digests to GHCR. When the **repository**
variable `K3S_DEV_ENABLED=true`, the deploy job runs in GitHub environment `dev`.
While that variable is false/missing, CI still builds images and the deploy job is
skipped. A skipped deployment is not evidence that CD or K3s is operational.

## Node capacity

K3s base CPU/RAM requirements exclude application workload. The current single
filesystem node must also keep Kubelet's default imagefs free-space reserve (15%).
`capacity.py` budgets `max(minimum_free_gib, 15% filesystem + release working set)`;
initial installation budgets another 1.5 GiB for packaged components/state.
For a 100 GiB filesystem and 4 GiB release working set this means 19 GiB before
a release and 20.5 GiB before bootstrap. Do not reduce eviction thresholds or the
budget to make a full node pass. Separate image/node filesystems need a separate
capacity plan.

The example's absolute 10 GiB floor is not the complete capacity requirement.
VPS free space and image sizes must be checked live before installation/cutover.

## One-time bootstrap and cutover

1. Resolve storage capacity first, inventory existing apps/network/storage and keep
   backups and rollback images. Install a pinned K3s release with ServiceLB disabled.
   Keep Metrics Server. Account for existing Docker workloads in Kubelet reservations;
   K3s does not reserve resources automatically for these unrelated containers.
2. Existing host Nginx keeps TLS/80/443. For a compatible Traefik chart v40+ (installed v42.4.1), apply
   `traefik-nodeport.yaml`; verify NodePort 32080 and forwarding from the host proxy.
   Keep Kubernetes/NodePort management access restricted to the intended network.
3. Copy `dev.example.json` to `/etc/aibeego-k3s/dev.json` (0600), set node/context,
   domains and actual paths. Keep `cutover_complete=false` until the cutover is real.
4. Keep the current PostgreSQL/Redis containers and data volumes. Create namespace
   `aibeego-dev`, registry Secret `ghcr-pull` with durable package-read credentials,
   and `aibeego-runtime` from the existing runtime configuration. Do not commit envs.
   Set DB/Redis endpoints reachable from Pods; Docker service DNS and localhost are
   not the same network. `MIGRATION_DATABASE_URL` must point directly to PostgreSQL.
5. Inventory old uploads, private Studio media, recordings/transcriptions and
   release-specific mounts. Preserve and verify existing data before changing paths.
   `render.py --storage` generates static local PV/PVC with Retain and node affinity;
   this currently requires API/Worker on that same node. Multi-node storage is a
   separate change. Shared Cloudinary integration is not implemented by this kit.
6. Use release.json with four exact GHCR image digests. Back up DB, apply one
   migration Job (`render.py --migration-job migrate-bootstrap`), stop the actual
   legacy Worker and bootstrap app resources using server-side field manager
   `aibeego-release`. Do not disable the Worker singleton guard to run two copies.
7. Verify Web/API/Worker, old/private uploads, publish/unpublish, Socket.IO sticky
   sessions and provider integrations. Switch only the intended host vhost to the
   new NodePort after candidate checks. Validate Nginx before reload. Keep unrelated
   apps and PostgreSQL/Redis running. Verify real Pod recovery and HPA scale-up/down;
   offline configuration checks do not replace those integration/load tests.
8. Set `cutover_complete=true`, provision the deployment account/SSH credentials,
   then enable the repository variable. All app/service/HPA/Ingress baselines and
   bound media PVCs must already exist for routine releases.

## GitHub configuration

Repository variables: `DEV_APP_URL`, `DEV_API_URL`, `DEV_WS_URL`, optional public
`DEV_GOOGLE_CLIENT_ID`, and activation variable `K3S_DEV_ENABLED`.
Next public URL values are baked into the Web image; changing them requires a build.

Environment `dev` secrets:
`K3S_DEV_VPS_HOST`, `K3S_DEV_VPS_USER`, optional `K3S_DEV_VPS_PORT` (22),
`K3S_DEV_VPS_SSH_KEY`, `K3S_DEV_VPS_KNOWN_HOSTS` (verified host keys).
Use a dedicated deployment key, not a personal key shared with other servers.
The account needs write access to `/opt/aibeego-k3s/dev/releases` and sudo permission only for root-owned `/usr/local/sbin/aibeego-k3s-release`. Install `entrypoint.py` there as root (0755); keep render/release/capacity helpers root-owned in `/opt/aibeego-k3s/dev/kit`. CI uploads manifests, but never executes uploaded Python as root. Deployment-kit changes require an operator to update that root-owned kit. Runtime credentials and kubeconfig stay on VPS.

## Routine release behavior

- Web/API: requests/limits, startup/live/ready probes, rolling updates and CPU HPA.
  Omit replicas in applied Deployments so releases do not reset HPA decisions.
- Worker: one replica, Recreate, singleton guard; readiness checks ownership and
  heartbeat, process exits restart normally. No Worker HPA or process-local liveness.
- Next multi-replica public-page fetch uses no-store until a shared ISR cache exists.
- Backup before migration, one migration Job, restore app resources on rollout/public
  smoke failures, retain schema/data. Migrations must stay backward compatible.
- Cleanup is reported separately. Unconfirmed Job cleanup is a failed release.
- Server-side validation and a server release lock precede mutation. A private
  previous-resources snapshot is saved in the release directory for interrupted runs.
  Do not publish that snapshot or use database restore to clean a failed test.

Sources: [K3s requirements](https://docs.k3s.io/installation/requirements),
[Kubelet eviction defaults](https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/).

The current node uses private management address 10.41.0.1 on a dummy interface and NodePort 32080 restricted by kube-proxy to that address. Public Nginx forwards to that private address. API TRUST_PROXY=2 accounts for Nginx then Traefik; direct public API/NodePort access must remain restricted.

Worker image includes ffmpeg/ffprobe/yt-dlp for transcription and Bash/PostgreSQL 16 client/backup scripts. Its separate Retain PV points to `<backup_dir>/worker`, mounted at `/app/backups`; preserve the existing encryption key there as encryption.key (0600) during bootstrap. Release backups outside that subdirectory remain outside the Worker mount. The image smoke checks binary execution and script presence without accessing DB or external backup providers.

API/Worker retain only DAC_OVERRIDE in addition to dropping all capabilities, because existing upload directories belong to the legacy Linux website user. This keeps existing ownership/modes unchanged while allowing uploads. Web has no added capability. The Linux image smoke verifies writes in an isolated directory with equivalent legacy ownership.
