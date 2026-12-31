"""Dev release on the current VPS. Requires a completed Compose -> K3s cutover."""
import argparse
import base64
import copy
import datetime
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
from urllib.parse import urlsplit
from urllib.request import urlopen

from render import migration, resources, validate
from capacity import capacity_report


class ReleaseError(RuntimeError):
    pass


class Kubectl:
    def __init__(self, config):
        self.prefix = ["kubectl", "--context", config["context"], "--namespace", config["namespace"]]

    def run(self, args, payload=None):
        result = subprocess.run(self.prefix + args, input=json.dumps(payload) if payload is not None else None,
                                text=True, capture_output=True, timeout=1020)
        if result.returncode:
            # Do not echo kubectl output: admission errors can contain Secret values or connection strings.
            raise ReleaseError("kubectl failed: " + " ".join(args[:2]))
        return result.stdout

    def get(self, kind, name):
        return json.loads(self.run(["get", kind, name, "-o", "json"]))

    def apply(self, item):
        self.run(["apply", "--server-side", "--field-manager=aibeego-release", "-f", "-"], item)


def clean_snapshot(item):
    item = copy.deepcopy(item)
    item.pop("status", None)
    for key in ("uid", "resourceVersion", "generation", "creationTimestamp", "managedFields"):
        item["metadata"].pop(key, None)
    item["metadata"].get("annotations", {}).pop("kubectl.kubernetes.io/last-applied-configuration", None)
    if item["kind"] == "Deployment" and item["metadata"]["name"] in ("api", "web"):
        item["spec"].pop("replicas", None)
    return item


def validate_secret(secret):
    data = secret.get("data", {})
    for key in ("DATABASE_URL", "MIGRATION_DATABASE_URL", "REDIS_URL", "JWT_SECRET", "ENCRYPTION_KEY"):
        try:
            value = base64.b64decode(data[key], validate=True).decode()
        except (KeyError, ValueError, UnicodeError):
            raise ReleaseError("Missing or invalid runtime Secret key: " + key) from None
        if not value or "change_me" in value.lower() or "replace" in value.lower():
            raise ReleaseError("Unconfigured runtime Secret key: " + key)
        if key.endswith("URL"):
            try:
                host = urlsplit(value).hostname
            except ValueError:
                host = None
            if not host or host in ("localhost", "127.0.0.1", "::1", "postgres", "redis"):
                raise ReleaseError("Runtime URL must be reachable from Pods: " + key)


def preflight(kube, config, release):
    validate(config, release)
    if config.get("cutover_complete") is not True:
        raise ReleaseError("Compose -> K3s cutover has not been completed; auto-deployment is not enabled")
    if any(not Path(config[key]).is_dir() for key in ("uploads_path", "private_uploads_path")):
        raise ReleaseError("Existing uploads or private media directory is missing")
    disk = shutil.disk_usage("/")
    budget = capacity_report(disk.total, disk.free, config)
    if not budget['ready']:
        raise ReleaseError('Insufficient disk space: available %.2f GiB, required %.2f GiB including imagefs pressure reserve and release images' %
                           (disk.free / 1024 ** 3, budget['required_available_bytes'] / 1024 ** 3))
    node = kube.get("node", config["node_name"])
    if not any(c["type"] == "Ready" and c["status"] == "True" for c in node.get("status", {}).get("conditions", [])):
        raise ReleaseError("Target node is not Ready")
    metrics = kube.get("apiservice", "v1beta1.metrics.k8s.io")
    if not any(c["type"] == "Available" and c["status"] == "True" for c in metrics.get("status", {}).get("conditions", [])):
        raise ReleaseError("Metrics API is not Available; HPA cannot operate")
    for name in ("aibeego-uploads", config.get("private_media_claim_name", "aibeego-private-media"), "aibeego-worker-backups"):
        if kube.get("pvc", name).get("status", {}).get("phase") != "Bound":
            raise ReleaseError("Media PVC is not Bound: " + name)
    if config.get("private_media_layout_version") == 2:
        public, private = (Path(config[key]).resolve() for key in ("uploads_path", "private_uploads_path"))
        if public == private or public in private.parents or private in public.parents:
            raise ReleaseError("Public/private realpaths must remain separate")
        for claim, expected in (("aibeego-uploads", public), (config["private_media_claim_name"], private)):
            pvc = kube.get("pvc", claim)
            pv = kube.get("pv", pvc["spec"]["volumeName"])
            backing = pv.get("spec", {}).get("local", {}).get("path")
            if not backing or Path(backing).resolve() != expected:
                raise ReleaseError("Media PV backing differs from config: " + claim)
    kube.get("secret", "ghcr-pull")
    validate_secret(kube.get("secret", "aibeego-runtime"))
    # Baselines must exist before any change. First installation is a separate migration operation.
    planned = resources(config, release)
    return planned, [clean_snapshot(kube.get(i["kind"], i["metadata"]["name"])) for i in planned]


def backup_database(config):
    folder = Path(config["backup_dir"])
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%S")
    target = folder / ("before-release-" + stamp + "-" + str(os.getpid()) + ".dump")
    fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as stream:
        result = subprocess.run(["docker", "exec", config["postgres_container"], "sh", "-ec",
            'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc'], stdout=stream, stderr=subprocess.PIPE, timeout=600)
    if result.returncode or target.stat().st_size == 0:
        raise ReleaseError("Database backup failed; retained incomplete backup for investigation")
    with target.open("rb") as stream:
        result = subprocess.run(["docker", "exec", "-i", config["postgres_container"], "pg_restore", "--list"],
                                stdin=stream, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
    if result.returncode or not result.stdout.strip():
        raise ReleaseError("Backup archive directory validation failed")
    # pg_restore --list validates the archive directory, not a full restore drill.
    print("Database backup created; archive directory verified: " + str(target), flush=True)
    return target


def wait_rollouts(kube):
    for name in ("api", "web", "worker"):
        kube.run(["rollout", "status", "deployment/" + name, "--timeout=900s"])


def verify_hpa(kube):
    for name in ("api", "web"):
        hpa = kube.get("hpa", name)
        if not any(c["type"] == "ScalingActive" and c["status"] == "True" for c in hpa.get("status", {}).get("conditions", [])):
            raise ReleaseError("HPA metrics are not active: " + name)


def verify_public(config):
    for attempt in range(5):
        try:
            base = config["public_url"].rstrip("/")
            with urlopen(base + "/login", timeout=30) as response:
                if response.status != 200:
                    raise ReleaseError("Public login page failed")
            with urlopen(base + "/api/v1/ready", timeout=30) as response:
                if response.status != 200 or json.load(response).get("status") != "ready":
                    raise ReleaseError("Public API readiness failed")
            return
        except Exception:
            if attempt == 4:
                raise ReleaseError("Public dev smoke checks failed") from None
            time.sleep(5)


def rollout(kube, config, release, planned, snapshots, backup=backup_database, public_check=verify_public):
    # Back up before migration; never restore the live DB automatically on application failure.
    backup(config)
    job = "migrate-" + release["sha"][:12] + "-" + str(int(time.time()))
    mutated, failure, cleanup_error = False, None, None
    try:
        kube.apply(migration(config, release, job))
        kube.run(["wait", "--for=condition=complete", "job/" + job, "--timeout=660s"])
        for item in planned:
            mutated = True  # Even a failing apply may have reached the API server.
            kube.apply(item)
        wait_rollouts(kube)
        # HPA sampling is asynchronous. Give Metrics Server time to sample the new Pods.
        for attempt in range(12):
            try:
                verify_hpa(kube)
                break
            except ReleaseError:
                if attempt == 11:
                    raise
                time.sleep(10)
        public_check(config)
    except Exception as error:
        failure = error
        if mutated:
            print("Release failed; restoring previous Kubernetes application resources", flush=True)
            try:
                for item in snapshots:
                    kube.apply(item)
                wait_rollouts(kube)
                print("Application rollback completed; database migrations/data were retained", flush=True)
            except Exception:
                raise ReleaseError("Release FAILED and application rollback FAILED; operator action required") from None
    finally:
        try:
            kube.run(["delete", "job", job, "--ignore-not-found=true", "--cascade=foreground", "--wait=true", "--timeout=120s"])
            remaining = kube.run(["get", "job", job, "--ignore-not-found=true", "-o", "name"])
            if remaining.strip():
                raise ReleaseError("Migration Job still exists")
            print("Migration Job cleanup: PASS", flush=True)
        except Exception:
            cleanup_error = ReleaseError("Migration Job cleanup could not be confirmed")
            print("Migration Job cleanup: FAILED", flush=True)
    if failure:
        raise ReleaseError("Release FAILED; " + ("cleanup FAILED" if cleanup_error else "cleanup PASS")) from failure
    if cleanup_error:
        raise cleanup_error
    print("Release PASS: " + release["sha"], flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True)
    parser.add_argument("--release", required=True)
    args = parser.parse_args()
    config, release = (json.loads(Path(p).read_text()) for p in (args.config, args.release))
    # The server lock covers backup/migration/rollout/rollback across all CI runs.
    import fcntl
    with open("/var/lock/aibeego-k3s-dev-release.lock", "a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise ReleaseError("Another release is already running") from None
        kube = Kubectl(config)
        planned, snapshots = preflight(kube, config, release)
        # Server-side validation before backup or any persistent mutation.
        kube.run(["apply", "--server-side", "--field-manager=aibeego-release", "--dry-run=server", "-f", "-"],
                 {"apiVersion": "v1", "kind": "List", "items": planned})
        # Private recovery baseline survives an SSH disconnect/process failure. Never publish this file.
        snapshot_path = Path(args.release).resolve().parent / "previous-resources.private.json"
        with os.fdopen(os.open(snapshot_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as snapshot:
            json.dump({"apiVersion": "v1", "kind": "List", "items": snapshots}, snapshot)
        rollout(kube, config, release, planned, snapshots)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Errors deliberately do not include kubectl stdout, stderr, or runtime Secret values.
        print("Deployment stopped: " + (str(error) if isinstance(error, (ReleaseError, ValueError)) else type(error).__name__), file=sys.stderr)
        sys.exit(1)
