"""Render Kubernetes JSON (also valid YAML). No cluster access or dependencies."""
import argparse
import copy
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ENVIRONMENT_FILE = Path(__file__).resolve().with_name("environments.json")
if not ENVIRONMENT_FILE.is_file():
    ENVIRONMENT_FILE = Path(__file__).resolve().parents[1] / "environments.json"
ENVIRONMENTS = json.loads(ENVIRONMENT_FILE.read_text())
DEV = ENVIRONMENTS["dev"]

COMPONENTS = ("api", "web", "worker", "migrate")
PRIVATE_MEDIA_SUBPATHS = {"work", "hrm", "auto-post", "content-ads-studio", "teleprompter-recordings",
                          "video-transcriptions", "messaging-campaigns", "chatbot-avatars"}
MEDIA_LAYOUT_VERSION = 2


def validate(config, release):
    if config.get("namespace") != DEV["namespace"] or config.get("environment", "dev") != "dev":
        raise ValueError("The dev deployer only supports namespace aibeego-dev")
    if config.get("public_url") != DEV["app_url"]:
        raise ValueError("The DEV deployer only supports https://aibeego.com")
    if not config.get("hosts") or any(host not in DEV["ingress_hosts"] for host in config["hosts"]):
        raise ValueError("DEV ingress hosts must belong to the approved DEV environment")
    for key in ("context", "node_name", "image_prefix", "uploads_path", "private_uploads_path", "backup_dir", "postgres_container"):
        value = config.get(key, "")
        if not isinstance(value, str) or not value or "REPLACE" in value:
            raise ValueError("Missing configuration: " + key)
    for key in ("uploads_path", "private_uploads_path", "backup_dir"):
        if not config[key].startswith("/") or ".." in Path(config[key]).parts:
            raise ValueError("Expected absolute Linux path: " + key)
    if config.get("private_media_layout_version", 1) not in (1, 2):
        raise ValueError("Unsupported private media layout")
    if config.get("private_media_layout_version") == 2:
        public, private = Path(config["uploads_path"]), Path(config["private_uploads_path"])
        if public == private or public in private.parents or private in public.parents:
            raise ValueError("Public/private media roots must not alias or nest")
        for key in ("private_media_pv_name", "private_media_claim_name"):
            if not re.fullmatch(r"aibeego-[a-z0-9-]{1,50}", config.get(key, "")):
                raise ValueError("Invalid dedicated DEV media resource: " + key)
        subpaths = config.get("private_legacy_subpaths", [])
        if not isinstance(subpaths, list) or len(subpaths) != len(set(subpaths)) or set(subpaths) != PRIVATE_MEDIA_SUBPATHS:
            raise ValueError("Layout v2 requires exactly the approved private legacy subpaths")
    if not re.fullmatch(r"[a-z0-9.-]+", config["node_name"]):
        raise ValueError("Invalid node_name")
    if not config.get("hosts") or any(not re.fullmatch(r"(?:\*\.)?[a-z0-9.-]+", h) for h in config["hosts"]):
        raise ValueError("Invalid hosts")
    public = urlsplit(config.get("public_url", ""))
    if public.scheme != "https" or public.hostname not in config["hosts"] or public.username or public.password or public.path not in ("", "/") or public.query or public.fragment:
        raise ValueError("public_url must be the HTTPS origin of an approved host")
    if config.get("minimum_free_gib", 0) < 10:
        raise ValueError("Reserve at least 10 GiB before deployment")
    for name in ("api", "web"):
        settings = config[name]
        if not (2 <= settings["min"] <= settings["max"] <= 10 and 10 <= settings["cpu_target"] <= 90):
            raise ValueError("Invalid HPA bounds for " + name)
        for field in ("cpu_request", "cpu_limit"):
            if not re.fullmatch(r"[1-9][0-9]*m", settings[field]):
                raise ValueError("CPU must be specified in millicores")
        for field in ("memory_request", "memory_limit"):
            if not re.fullmatch(r"[1-9][0-9]*Mi", settings[field]):
                raise ValueError("Memory must be specified in Mi")
        for request, limit in (("cpu_request", "cpu_limit"), ("memory_request", "memory_limit")):
            if int(re.sub(r"\D", "", settings[request])) > int(re.sub(r"\D", "", settings[limit])):
                raise ValueError("Resource request exceeds limit")
    if release.get("ref") != "refs/heads/dev" or not re.fullmatch(r"[0-9a-f]{40}", release.get("sha", "")):
        raise ValueError("A full commit SHA from refs/heads/dev is required")
    if set(release.get("images", {})) != set(COMPONENTS):
        raise ValueError("Exactly four release images are required")
    for name in COMPONENTS:
        pattern = re.escape(config["image_prefix"] + "-" + name) + r"@sha256:[0-9a-f]{64}"
        if not re.fullmatch(pattern, release["images"][name]):
            raise ValueError("Expected approved registry image by digest: " + name)


def obj(kind, name, namespace, spec, api="v1", annotations=None):
    metadata = {"name": name, "namespace": namespace, "labels": {"app.kubernetes.io/part-of": "aibeego"}}
    if annotations:
        metadata["annotations"] = annotations
    return {"apiVersion": api, "kind": kind, "metadata": metadata, "spec": spec}


def probe(path, port, period=10, failures=3):
    return {"httpGet": {"path": path, "port": port}, "periodSeconds": period,
            "timeoutSeconds": 5, "failureThreshold": failures}


def pod(config, release, name):
    port = 4000 if name == "api" else 3000
    env = {"NODE_ENV": "production", "HOST": "0.0.0.0", "HOSTNAME": "0.0.0.0"}
    if name == "api":
        env.update(PORT="4000", PROCESS_ROLE="api", SOCKET_REDIS_ADAPTER="1", DATABASE_CONNECTION_LIMIT="4", TRUST_PROXY="2")
    elif name == "worker":
        env.update(PROCESS_ROLE="worker", WORKER_SINGLETON_GUARD="1", DATABASE_CONNECTION_LIMIT="4",
                   NODE_BIN="/usr/local/bin/node", BACKUP_DIR="/app/backups/postgres",
                   BACKUP_OFFSITE_DIR="/app/backups/offsite", BACKUP_ENCRYPTION_KEY_FILE="/app/backups/encryption.key",
                   BACKUP_OFFSITE_STATUS="/app/backups/postgres/last-offsite.json",
                   OPS_ALERT_COOLDOWN_FILE="/app/backups/ops/alert-cooldown.json", OPS_ALERT_LOG="/app/backups/ops/alerts.log")
    else:
        env.update(PORT="3000", API_INTERNAL_URL="http://api:4000", AIBEEGO_MULTI_REPLICA="1")
    resources = config.get(name, {"cpu_request": "200m", "cpu_limit": "1000m", "memory_request": "384Mi", "memory_limit": "1024Mi"})
    container = {"name": name, "image": release["images"][name], "imagePullPolicy": "IfNotPresent",
                 "envFrom": [{"secretRef": {"name": "aibeego-runtime"}}],
                 "env": [{"name": k, "value": v} for k, v in env.items()],
                 "resources": {"requests": {"cpu": resources["cpu_request"], "memory": resources["memory_request"]},
                               "limits": {"cpu": resources["cpu_limit"], "memory": resources["memory_limit"]}},
                 "securityContext": {"allowPrivilegeEscalation": False, "capabilities": {"drop": ["ALL"]}}}
    spec = {"automountServiceAccountToken": False, "imagePullSecrets": [{"name": "ghcr-pull"}],
            "nodeSelector": {"kubernetes.io/hostname": config["node_name"]},
            "terminationGracePeriodSeconds": 600 if name == "worker" else 45, "containers": [container]}
    if name in ("api", "worker"):
        # Preserve legacy upload ownership without recursively changing customer files.
        container['securityContext']['capabilities']['add'] = ['DAC_OVERRIDE']
        env.update(AUTO_POST_UPLOADS_DIR="/app/uploads", CONTENT_ADS_STUDIO_STORAGE_DIR="/app/uploads-private/content-ads-studio",
                   TELEPROMPTER_UPLOAD_DIR="/app/uploads-private/teleprompter-recordings",
                   VIDEO_TRANSCRIPTION_UPLOAD_DIR="/app/uploads-private/video-transcriptions")
        container["env"] = [{"name": k, "value": v} for k, v in env.items()]
        container["volumeMounts"] = [{"name": n, "mountPath": p} for n, p in (
            ("uploads", "/app/uploads"), ("private-media", "/app/uploads-private"))]
        spec["volumes"] = [{"name": n, "persistentVolumeClaim": {"claimName": c}} for n, c in (
            ("uploads", "aibeego-uploads"), ("private-media", config.get("private_media_claim_name", "aibeego-private-media")))]
        if config.get("private_media_layout_version") == 2:
            container["volumeMounts"].extend({"name": "private-media", "mountPath": "/app/uploads/" + subpath,
                                             "subPath": subpath} for subpath in config["private_legacy_subpaths"])
        if name == "worker":
            container["volumeMounts"].append({"name": "worker-backups", "mountPath": "/app/backups"})
            spec["volumes"].append({"name": "worker-backups", "persistentVolumeClaim": {"claimName": "aibeego-worker-backups"}})
    if name != "worker":
        container["ports"] = [{"name": "http", "containerPort": port}]
        live, ready = ("/api/v1/health", "/api/v1/ready") if name == "api" else ("/login", "/login")
        container.update(startupProbe=probe(live, port, 5, 60), livenessProbe=probe(live, port),
                         readinessProbe=probe(ready, port, 10, 3),
                         lifecycle={"preStop": {"exec": {"command": ["node", "-e", "setTimeout(()=>{},10000)"]}}})
    else:
        # Readiness must belong to this Pod, not merely observe another worker's shared heartbeat.
        ready_js = (
            "const R=require('ioredis'),host=require('os').hostname();"
            "const r=new R(process.env.REDIS_URL,{lazyConnect:true,connectTimeout:1500,"
            "commandTimeout:1500,maxRetriesPerRequest:0,retryStrategy:()=>null});r.on('error',()=>{});"
            "(async()=>{await r.connect();const [owner,beat]=await r.mget('marketingspa:worker:singleton',"
            "'marketingspa:worker:heartbeat');const age=Date.now()-Number(beat);"
            "const ok=!!owner&&owner.split(':')[1]===host&&!!beat&&age>=0&&age<120000;"
            "r.disconnect();process.exit(ok?0:1)})().catch(()=>{r.disconnect();process.exit(1)});"
        )
        container["readinessProbe"] = {"exec": {"command": ["node", "-e", ready_js]},
                                       "periodSeconds": 10, "timeoutSeconds": 5, "failureThreshold": 3}
    # Worker has no process-local liveness endpoint; a Redis outage must not cause restart storms.
    return {"metadata": {"labels": {"app": name, "app.kubernetes.io/part-of": "aibeego"},
                         "annotations": {"aibeego.com/commit": release["sha"]}}, "spec": spec}


def resources(config, release):
    validate(config, release)
    ns, items = config["namespace"], []
    for name in ("api", "web", "worker"):
        spec = {"selector": {"matchLabels": {"app": name}}, "template": pod(config, release, name),
                "revisionHistoryLimit": 5, "progressDeadlineSeconds": 900,
                "strategy": {"type": "Recreate"} if name == "worker" else {
                    "type": "RollingUpdate", "rollingUpdate": {"maxUnavailable": 0, "maxSurge": 1}}}
        if name == "worker":
            spec["replicas"] = 1
        # Omit replicas for HPA-owned Deployments; applying a release must not reset HPA decisions.
        items.append(obj("Deployment", name, ns, spec, "apps/v1"))
        if name == "worker":
            continue
        annotations = None if name == "web" else {
            "traefik.ingress.kubernetes.io/service.sticky.cookie": "true",
            "traefik.ingress.kubernetes.io/service.sticky.cookie.name": "aibeego_api_route",
            "traefik.ingress.kubernetes.io/service.sticky.cookie.secure": "true",
            "traefik.ingress.kubernetes.io/service.sticky.cookie.httponly": "true"}
        items.append(obj("Service", name, ns, {"selector": {"app": name}, "ports": [{"port": 4000 if name == "api" else 3000, "targetPort": "http"}]}, annotations=annotations))
        h = config[name]
        items.append(obj("HorizontalPodAutoscaler", name, ns, {
            "scaleTargetRef": {"apiVersion": "apps/v1", "kind": "Deployment", "name": name},
            "minReplicas": h["min"], "maxReplicas": h["max"],
            "metrics": [{"type": "Resource", "resource": {"name": "cpu", "target": {"type": "Utilization", "averageUtilization": h["cpu_target"]}}}],
            "behavior": {"scaleDown": {"stabilizationWindowSeconds": 300}, "scaleUp": {"stabilizationWindowSeconds": 30}}}, "autoscaling/v2"))
    paths = [("/api/landing-pages/revalidate", "Exact", "web", 3000), ("/api", "Prefix", "api", 4000),
             ("/socket.io", "Prefix", "api", 4000), ("/uploads", "Prefix", "api", 4000),
             ("/chatbot/widget.js", "Exact", "api", 4000), ("/", "Prefix", "web", 3000)]
    route = [{"path": p, "pathType": t, "backend": {"service": {"name": n, "port": {"number": port}}}} for p, t, n, port in paths]
    # TLS terminates at the existing host Nginx. No new public 80/443 listener is installed here.
    items.append(obj("Ingress", "aibeego", ns, {"ingressClassName": "traefik", "rules": [
        {"host": h, "http": {"paths": copy.deepcopy(route)}} for h in config["hosts"]]}, "networking.k8s.io/v1",
        {"traefik.ingress.kubernetes.io/router.entrypoints": "web"}))
    return items


def migration(config, release, job_name):
    validate(config, release)
    spec = {"restartPolicy": "Never", "automountServiceAccountToken": False,
            "nodeSelector": {"kubernetes.io/hostname": config["node_name"]},
            "imagePullSecrets": [{"name": "ghcr-pull"}], "containers": [{"name": "migrate", "image": release["images"]["migrate"],
                "env": [{"name": "DATABASE_URL", "valueFrom": {"secretKeyRef": {"name": "aibeego-runtime", "key": "MIGRATION_DATABASE_URL"}}}],
                "resources": {"requests": {"cpu": "100m", "memory": "128Mi"}, "limits": {"cpu": "500m", "memory": "512Mi"}}}]}
    return obj("Job", job_name, config["namespace"], {"backoffLimit": 0, "activeDeadlineSeconds": 600,
        "ttlSecondsAfterFinished": 86400, "template": {"spec": spec}}, "batch/v1")


def storage(config):
    ns = config["namespace"]
    items = [{"apiVersion": "v1", "kind": "Namespace", "metadata": {"name": ns}}]
    for name, source in (("uploads", config["uploads_path"]), ("private-media", config["private_uploads_path"]),
                         ("worker-backups", config["backup_dir"].rstrip('/') + '/worker')):
        pv_name = config.get("private_media_pv_name", "aibeego-dev-private-media") if name == "private-media" else "aibeego-dev-" + name
        claim_name = config.get("private_media_claim_name", "aibeego-private-media") if name == "private-media" else "aibeego-" + name
        pv = obj("PersistentVolume", pv_name, ns, {
            "capacity": {"storage": "20Gi"}, "volumeMode": "Filesystem", "accessModes": ["ReadWriteOnce"],
            "persistentVolumeReclaimPolicy": "Retain", "storageClassName": "",
            "local": {"path": source}, "nodeAffinity": {"required": {"nodeSelectorTerms": [{"matchExpressions": [
                {"key": "kubernetes.io/hostname", "operator": "In", "values": [config["node_name"]]}]}]}}})
        del pv["metadata"]["namespace"]
        pvc = obj("PersistentVolumeClaim", claim_name, ns, {"accessModes": ["ReadWriteOnce"], "storageClassName": "",
            "volumeName": pv["metadata"]["name"], "resources": {"requests": {"storage": "20Gi"}}})
        items.extend((pv, pvc))
    return items


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True)
    parser.add_argument("--release", required=True)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--storage", action="store_true")
    mode.add_argument("--migration-job")
    args = parser.parse_args()
    config, release = (json.loads(Path(p).read_text()) for p in (args.config, args.release))
    validate(config, release)
    if args.migration_job:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,61}[a-z0-9]", args.migration_job):
            raise ValueError("Invalid migration Job name")
        print(json.dumps(migration(config, release, args.migration_job), indent=2))
    else:
        print(json.dumps({"apiVersion": "v1", "kind": "List", "items": storage(config) if args.storage else resources(config, release)}, indent=2))
