"""Offline deployment contracts. kubectl, DB backup and cluster are fixtures."""
import base64
import copy
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from unittest.mock import patch

import render
import release as engine
from capacity import capacity_report, GIB
from entrypoint import validate_release_path

ROOT = Path(__file__).resolve().parents[2]
RUN_ID = sys.argv[1]
failures = 0
case_id = None


def emit(kind, **fields):
    print("LAB_EVENT " + json.dumps({"type": kind, "caseId": case_id, **fields}, ensure_ascii=True), flush=True)


def case(number, title, inputs, expected, fn):
    global case_id, failures
    case_id = "K3S-" + str(number).zfill(2)
    emit("case-start", id=case_id, title=title, input=inputs, expected=expected,
         layer="Python renderer/rollout thật; Kubernetes và backup fixture, không chạm VPS/DB")
    actual, error = None, None
    try:
        actual = fn()
        if actual != expected:
            raise AssertionError("Actual differs from the predeclared expected result")
        emit("assertion", status="PASS", input=inputs, expected=expected, actual=actual)
    except Exception as exc:
        error = str(exc)
        failures += 1
        emit("assertion", status="FAILED", input=inputs, expected=expected, actual=actual if actual is not None else error)
    emit("case-end", status="FAILED" if error else "PASS", error=error)


def rejected(fn):
    try:
        fn()
    except (ValueError, engine.ReleaseError):
        return True
    return False


def runtime_secret():
    values = {"DATABASE_URL": "postgresql://fixture:fixture@db.internal:5432/fixture",
              "MIGRATION_DATABASE_URL": "postgresql://fixture:fixture@db.internal:5432/fixture",
              "REDIS_URL": "redis://cache.internal:6379/0", "JWT_SECRET": "fixture-jwt-value", "ENCRYPTION_KEY": "fixture-key"}
    return {"data": {k: base64.b64encode(v.encode()).decode() for k, v in values.items()}}


class FakeKubectl:
    def __init__(self, baseline, fail=None):
        self.baseline = baseline
        self.fail = fail
        self.events = []
        self.did_fail = False
        self.job_deleted = False

    def get(self, kind, name):
        self.events.append(("get", kind, name))
        if kind == "node":
            return {"status": {"conditions": [{"type": "Ready", "status": "True"}]}}
        if kind == "apiservice":
            return {"status": {"conditions": [{"type": "Available", "status": "False" if self.fail == "metrics" else "True"}]}}
        if kind == "pvc":
            return {"status": {"phase": "Bound"}}
        if kind == "secret":
            return runtime_secret() if name == "aibeego-runtime" else {"data": {}}
        if kind == "hpa":
            return {"status": {"conditions": [{"type": "ScalingActive", "status": "True"}]}}
        return copy.deepcopy(next(i for i in self.baseline if i["kind"] == kind and i["metadata"]["name"] == name))

    def apply(self, item):
        sha = item.get("spec", {}).get("template", {}).get("metadata", {}).get("annotations", {}).get("aibeego.com/commit")
        self.events.append(("apply", item["kind"], item["metadata"]["name"], sha))
        if self.fail == "rollback" and sha == "b" * 40:
            raise engine.ReleaseError("fixture rollback failure")

    def run(self, args, payload=None):
        self.events.append(("run", *args))
        if args[0] == "wait" and self.fail == "migration":
            raise engine.ReleaseError("fixture migration failure")
        if args[:2] == ["rollout", "status"] and self.fail in ("rollout", "rollback") and not self.did_fail:
            self.did_fail = True
            raise engine.ReleaseError("fixture rollout failure")
        if args[0] == "delete":
            if self.fail == "cleanup":
                raise engine.ReleaseError("fixture cleanup failure")
            self.job_deleted = True
        return ""


def rollout_actual(config, candidate, previous, failure):
    kube = FakeKubectl(previous, failure)
    def backup(_):
        kube.events.append(("backup",))
        if failure == "backup":
            raise engine.ReleaseError("fixture backup failure")
    def public_check(_):
        kube.events.append(("public-check",))
        if failure == "public":
            raise engine.ReleaseError("fixture public readiness failure")
    stopped = rejected(lambda: engine.rollout(kube, config, candidate, render.resources(config, candidate), previous, backup, public_check))
    changed = [e for e in kube.events if e[0] == "apply" and e[1] != "Job"]
    return {"failed": stopped, "applicationsApplied": bool(changed),
            "rollback": any(len(e) == 4 and e[3] == "b" * 40 for e in changed),
            "jobDeleted": kube.job_deleted, "first": kube.events[0][0]}


folder = None
try:
    folder = Path(tempfile.mkdtemp(prefix="aibeego-k3s-contract-" + RUN_ID + "-")).resolve()
    config = json.loads((ROOT / "deploy/k3s/dev.example.json").read_text())
    config.update(node_name="fixture-node", uploads_path=str(folder / "uploads"), private_uploads_path=str(folder / "private"))
    # Renderer accepts Linux paths; actual host filesystem checks are isolated and patched below.
    linux_config = copy.deepcopy(config)
    linux_config.update(uploads_path="/fixture/uploads", private_uploads_path="/fixture/private")
    candidate = {"sha": "a" * 40, "ref": "refs/heads/dev", "images": {c: config["image_prefix"] + "-" + c + "@sha256:" + "a" * 64 for c in render.COMPONENTS}}
    prior = copy.deepcopy(candidate)
    prior.update(sha="b" * 40, images={c: config["image_prefix"] + "-" + c + "@sha256:" + "b" * 64 for c in render.COMPONENTS})
    planned, previous = render.resources(linux_config, candidate), render.resources(linux_config, prior)
    by = {(i["kind"], i["metadata"]["name"]): i for i in planned}
    emit("setup", status="PASS", input={"directory": str(folder), "cluster": "fixture", "backup": "fixture"},
         expected={"websiteWrites": False}, actual={"websiteWrites": False})

    case(1, "Render ba ứng dụng, hai HPA, không tạo database", {"ref": "dev", "images": "four fixed SHA-256 digests"},
         {"deployments": ["api", "web", "worker"], "hpa": ["api", "web"], "databaseResources": 0}, lambda: {
             "deployments": sorted(i["metadata"]["name"] for i in planned if i["kind"] == "Deployment"),
             "hpa": sorted(i["metadata"]["name"] for i in planned if i["kind"] == "HorizontalPodAutoscaler"),
             "databaseResources": sum(i["metadata"]["name"] in ("postgres", "redis") for i in planned)})
    def invalid_image():
        r = copy.deepcopy(candidate); r["images"]["api"] = config["image_prefix"] + "-api:latest"
        return rejected(lambda: render.validate(linux_config, r))
    case(2, "Từ chối tag mutable", {"api": "aibeego-api:latest"}, True, invalid_image)
    case(3, "Từ chối nhánh khác dev", {"ref": "refs/heads/main"}, True,
         lambda: rejected(lambda: render.validate(linux_config, {**candidate, "ref": "refs/heads/main"})))
    def wrong_registry():
        r = copy.deepcopy(candidate); r["images"]["worker"] = "registry.invalid/worker@sha256:" + "a" * 64
        return rejected(lambda: render.validate(linux_config, r))
    case(4, "Từ chối image ngoài registry đã cấu hình", {"worker": "registry.invalid"}, True, wrong_registry)
    case(5, "HPA có CPU request và giới hạn rõ ràng", {"web": "min=2 max=3 cpu=65%"},
         {"min": 2, "max": 3, "target": 65, "request": "250m", "scaleDownSeconds": 300}, lambda: {
             "min": by["HorizontalPodAutoscaler", "web"]["spec"]["minReplicas"],
             "max": by["HorizontalPodAutoscaler", "web"]["spec"]["maxReplicas"],
             "target": by["HorizontalPodAutoscaler", "web"]["spec"]["metrics"][0]["resource"]["target"]["averageUtilization"],
             "request": by["Deployment", "web"]["spec"]["template"]["spec"]["containers"][0]["resources"]["requests"]["cpu"],
             "scaleDownSeconds": by["HorizontalPodAutoscaler", "web"]["spec"]["behavior"]["scaleDown"]["stabilizationWindowSeconds"]})
    case(6, "Release không ghi đè replicas do HPA quản lý; Worker singleton", {"api/web": "HPA-owned", "worker": "singleton"},
         {"webReplicasPresent": False, "apiReplicasPresent": False, "workerReplicas": 1, "workerStrategy": "Recreate"}, lambda: {
             "webReplicasPresent": "replicas" in by["Deployment", "web"]["spec"], "apiReplicasPresent": "replicas" in by["Deployment", "api"]["spec"],
             "workerReplicas": by["Deployment", "worker"]["spec"]["replicas"], "workerStrategy": by["Deployment", "worker"]["spec"]["strategy"]["type"]})
    case(7, "Liveness API độc lập DB; readiness kiểm dependency", {"component": "api"},
         ["/api/v1/health", "/api/v1/ready", 60], lambda: [by["Deployment", "api"]["spec"]["template"]["spec"]["containers"][0]["livenessProbe"]["httpGet"]["path"],
            by["Deployment", "api"]["spec"]["template"]["spec"]["containers"][0]["readinessProbe"]["httpGet"]["path"],
            by["Deployment", "api"]["spec"]["template"]["spec"]["containers"][0]["startupProbe"]["failureThreshold"]])
    case(8, "Volume ảnh cũ và private media được giữ trên đúng node", {"storage": "static local PV"},
         {"policies": ["Retain", "Retain"], "paths": ["/fixture/uploads", "/fixture/private"], "node": "fixture-node"}, lambda: {
             "policies": [i["spec"]["persistentVolumeReclaimPolicy"] for i in render.storage(linux_config) if i["kind"] == "PersistentVolume" and i['metadata']['name'] in ('aibeego-dev-uploads', 'aibeego-dev-private-media')],
             "paths": [i["spec"]["local"]["path"] for i in render.storage(linux_config) if i["kind"] == "PersistentVolume" and i['metadata']['name'] in ('aibeego-dev-uploads', 'aibeego-dev-private-media')],
             "node": by["Deployment", "api"]["spec"]["template"]["spec"]["nodeSelector"]["kubernetes.io/hostname"]})
    case(9, "Revalidate vào FE, Socket.IO có sticky routing", {"paths": ["/api/landing-pages/revalidate", "/socket.io"]},
         {"revalidate": "web", "socket": "api", "sticky": "true"}, lambda: {
             "revalidate": by["Ingress", "aibeego"]["spec"]["rules"][0]["http"]["paths"][0]["backend"]["service"]["name"],
             "socket": next(p for p in by["Ingress", "aibeego"]["spec"]["rules"][0]["http"]["paths"] if p["path"] == "/socket.io")["backend"]["service"]["name"],
             "sticky": by["Service", "api"]["metadata"]["annotations"]["traefik.ingress.kubernetes.io/service.sticky.cookie"]})
    case(10, "Migration là Job riêng, kết nối DB trực tiếp", {"job": "fixture-migrate"},
         {"retry": 0, "key": "MIGRATION_DATABASE_URL", "initContainers": False}, lambda: {
             "retry": render.migration(linux_config, candidate, "fixture-migrate")["spec"]["backoffLimit"],
             "key": render.migration(linux_config, candidate, "fixture-migrate")["spec"]["template"]["spec"]["containers"][0]["env"][0]["valueFrom"]["secretKeyRef"]["key"],
             "initContainers": any("initContainers" in by["Deployment", n]["spec"]["template"]["spec"] for n in ("api", "web", "worker"))})
    def bad_secret():
        s = runtime_secret(); s["data"]["REDIS_URL"] = base64.b64encode(b"redis://localhost:6379").decode()
        return rejected(lambda: engine.validate_secret(s))
    case(11, "Từ chối loopback trong Secret của Pod", {"REDIS_URL": "redis://localhost:6379"}, True, bad_secret)
    def preflight_failure(mode):
        c = copy.deepcopy(linux_config); c["cutover_complete"] = mode != "cutover"
        kube = FakeKubectl(previous, mode)
        free = (3 if mode == "disk" else 50) * 1024 ** 3
        with patch.object(Path, "is_dir", return_value=True), patch.object(engine.shutil, "disk_usage", return_value=shutil._ntuple_diskusage(100 * GIB, 100 * GIB - free, free)):
            failed = rejected(lambda: engine.preflight(kube, c, candidate))
        return {"failed": failed, "mutations": sum(e[0] in ("apply", "run") for e in kube.events)}
    case(12, "Chưa chuyển Compose sang K3s thì dừng", {"cutover_complete": False}, {"failed": True, "mutations": 0}, lambda: preflight_failure("cutover"))
    case(13, "Đĩa còn 3 GiB thì dừng trước migration", {"freeGiB": 3, "requiredGiB": 10}, {"failed": True, "mutations": 0}, lambda: preflight_failure("disk"))
    case(14, "Metrics API không hoạt động thì dừng", {"Available": False}, {"failed": True, "mutations": 0}, lambda: preflight_failure("metrics"))
    case(15, "Backup → migration → ứng dụng → cleanup", {"failAt": None},
         {"failed": False, "applicationsApplied": True, "rollback": False, "jobDeleted": True, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, None))
    case(16, "Migration lỗi: giữ nguyên ứng dụng và dọn Job", {"failAt": "migration"},
         {"failed": True, "applicationsApplied": False, "rollback": False, "jobDeleted": True, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, "migration"))
    case(17, "Rollout lỗi: khôi phục baseline ứng dụng", {"failAt": "rollout"},
         {"failed": True, "applicationsApplied": True, "rollback": True, "jobDeleted": True, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, "rollout"))
    case(18, "Rollback cũng lỗi vẫn báo FAILED và dọn Job", {"failAt": "rollback"},
         {"failed": True, "applicationsApplied": True, "rollback": True, "jobDeleted": True, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, "rollback"))
    case(19, "Cleanup không xác nhận thì không báo thành công", {"failAt": "cleanup"},
         {"failed": True, "applicationsApplied": True, "rollback": False, "jobDeleted": False, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, "cleanup"))
    case(20, "Backup lỗi thì không chạy migration hoặc cập nhật app", {"failAt": "backup"},
         {"failed": True, "applicationsApplied": False, "rollback": False, "jobDeleted": False, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, "backup"))
    def workflow():
        import yaml
        w = yaml.load((ROOT / ".github/workflows/deploy-dev-k3s.yml").read_text(), Loader=yaml.BaseLoader)
        t = yaml.load((ROOT / "deploy/k3s/traefik-nodeport.yaml").read_text(), Loader=yaml.BaseLoader)
        values = yaml.load(t["spec"]["valuesContent"], Loader=yaml.BaseLoader)
        return {"branches": w["on"]["push"]["branches"], "environment": w["jobs"]["deploy"]["environment"],
                "cancelRunning": w["concurrency"]["cancel-in-progress"], "components": w["jobs"]["build"]["strategy"]["matrix"]["component"],
                "serviceType": values["service"]["spec"]["type"], "httpPort": values["ports"]["web"]["nodePort"]}
    case(21, "Workflow dev → VPS dev; không chiếm cổng 80/443", {"files": ["deploy-dev-k3s.yml", "traefik-nodeport.yaml"]},
         {"branches": ["dev"], "environment": "dev", "cancelRunning": "false", "components": ["api", "web", "worker", "migrate"], "serviceType": "NodePort", "httpPort": "32080"}, workflow)
    def cli_version():
        lock = (ROOT / "pnpm-lock.yaml").read_text()
        import re
        version = re.search(r"prisma@([0-9.]+):", lock)[1]
        return "prisma@" + version in (ROOT / "deploy/k3s/Dockerfile.migrate").read_text()
    case(22, "Migration CLI trùng phiên bản Prisma trong lockfile", {"lock": "pnpm-lock.yaml", "dockerfile": "Dockerfile.migrate"}, True, cli_version)
    case(23, "Public smoke lỗi cũng khôi phục ứng dụng", {"failAt": "public"},
         {"failed": True, "applicationsApplied": True, "rollback": True, "jobDeleted": True, "first": "backup"},
         lambda: rollout_actual(linux_config, candidate, previous, "public"))
    def worker_readiness():
        command = by["Deployment", "worker"]["spec"]["template"]["spec"]["containers"][0]["readinessProbe"]["exec"]["command"][2]
        harness = """
        const fs=require('node:fs'),vm=require('node:vm');
        const input=JSON.parse(fs.readFileSync(0,'utf8'));let exit=-1;
        class Redis {on(){} async connect(){} async mget(){return [input.owner,input.beat]} disconnect(){}}
        (async()=>{await vm.runInNewContext(input.command,{
          require:name=>name==='ioredis'?Redis:{hostname:()=> 'fixture-pod'},
          process:{env:{REDIS_URL:'redis://fixture'},exit:code=>{exit=code}},Date:{now:()=>1000000}
        });console.log(exit)})().catch(()=>process.exit(2));
        """
        results = []
        for owner, beat in (("1:fixture-pod:1", "999999"), ("1:other-pod:1", "999999"),
                            ("1:fixture-pod:1", "800000"), (None, None)):
            result = subprocess.run(["node", "-e", harness], input=json.dumps({"command": command, "owner": owner, "beat": beat}),
                                    capture_output=True, text=True, timeout=10)
            if result.returncode:
                raise RuntimeError("Node readiness harness failed")
            results.append(int(result.stdout.strip()))
        return results
    case(24, "Readiness Worker chạy lệnh thật: đúng Pod và heartbeat mới", {
        "nodeProgram": "rendered readiness exec", "nowMs": 1000000,
        "scenarios": ["own lock/fresh", "other pod/fresh", "own lock/stale", "no lock/heartbeat"]}, [0, 1, 1, 1], worker_readiness)
    case(25, "Pipeline dev từ chối namespace production", {"namespace": "aibeego-production", "ref": "refs/heads/dev"}, True,
         lambda: rejected(lambda: render.validate({**linux_config, "namespace": "aibeego-production"}, candidate)))
    case(26, "Push dev không chạm VPS khi chưa bật CD", {"job": "deploy", "activation": "repository variable K3S_DEV_ENABLED"},
         "vars.K3S_DEV_ENABLED == 'true'", lambda: __import__('yaml').load(
             (ROOT / '.github/workflows/deploy-dev-k3s.yml').read_text(), Loader=__import__('yaml').BaseLoader)['jobs']['deploy']['if'])
    case(27, "Ngân sách gồm ngưỡng imagefs và chỗ cho image mới", {"filesystemGiB": 100, "availableGiB": 12, "releaseWorkingSetGiB": 4},
         {"requiredGiB": 19, "bootstrapRequiredGiB": 20.5, "ready": False}, lambda: {
             'requiredGiB': capacity_report(100 * GIB, 12 * GIB, linux_config)['required_available_bytes'] / GIB,
             'bootstrapRequiredGiB': capacity_report(100 * GIB, 12 * GIB, linux_config, bootstrap=True)['required_available_bytes'] / GIB,
             'ready': capacity_report(100 * GIB, 12 * GIB, linux_config)['ready']})
    fixture_releases = folder / 'releases'
    approved = fixture_releases / ('a' * 40 + '-12-1') / 'release.json'
    approved.parent.mkdir(parents=True)
    approved.write_text('{}')
    case(28, 'Root entry point accepts a bounded manifest under the release root',
         {'folder': 'fullSHA-run-attempt', 'bytes': 2}, True,
         lambda: validate_release_path(approved, fixture_releases) == approved.resolve())
    outside = folder / 'outside' / approved.parent.name / 'release.json'
    outside.parent.mkdir(parents=True); outside.write_text('{}')
    case(29, 'Root entry point rejects a manifest outside the release root',
         {'location': 'outside approved root'}, True,
         lambda: rejected(lambda: validate_release_path(outside, fixture_releases)))
    oversized = fixture_releases / ('b' * 40 + '-13-1') / 'release.json'
    oversized.parent.mkdir(); oversized.write_text('x' * 16385)
    case(30, 'Root entry point rejects an oversized manifest before parsing',
         {'bytes': 16385, 'maximum': 16384}, True,
         lambda: rejected(lambda: validate_release_path(oversized, fixture_releases)))
    malformed = fixture_releases / 'not-an-approved-release' / 'release.json'
    malformed.parent.mkdir(); malformed.write_text('{}')
    case(31, 'Root entry point rejects an arbitrary upload directory',
         {'folder': 'not-an-approved-release'}, True,
         lambda: rejected(lambda: validate_release_path(malformed, fixture_releases)))
    case(32, 'Worker backup storage survives Pod replacement and uses container Node',
         {'backupMount': '/app/backups', 'retention': 'Retain'},
         {'mount': '/app/backups', 'node': '/usr/local/bin/node', 'retention': 'Retain'}, lambda: {
             'mount': next(v['mountPath'] for v in by['Deployment', 'worker']['spec']['template']['spec']['containers'][0]['volumeMounts'] if v['name']=='worker-backups'),
             'node': next(v['value'] for v in by['Deployment', 'worker']['spec']['template']['spec']['containers'][0]['env'] if v['name']=='NODE_BIN'),
             'retention': next(i['spec']['persistentVolumeReclaimPolicy'] for i in render.storage(linux_config) if i['kind']=='PersistentVolume' and i['metadata']['name']=='aibeego-dev-worker-backups')})
    case(33, 'Legacy media access keeps all other Linux capabilities dropped',
         {'mediaOwner': 'legacy Linux website user', 'requirement': 'read/write existing uploads without recursive chmod/chown'},
         {'api': ['DAC_OVERRIDE'], 'worker': ['DAC_OVERRIDE'], 'web': [], 'dropped': ['ALL']}, lambda: {
             **{n: by['Deployment', n]['spec']['template']['spec']['containers'][0]['securityContext']['capabilities'].get('add', []) for n in ('api','worker','web')},
             'dropped': by['Deployment','api']['spec']['template']['spec']['containers'][0]['securityContext']['capabilities']['drop']})
except Exception as exc:
    failures += 1
    emit("error", status="FAILED", actual=str(exc))
finally:
    clean, error = False, None
    try:
        if folder is not None:
            assert folder.parent == Path(tempfile.gettempdir()).resolve()
            assert folder.name.startswith("aibeego-k3s-contract-" + RUN_ID + "-")
            shutil.rmtree(folder)
            clean = not folder.exists()
    except Exception as exc:
        error = str(exc)
    case_id = None
    emit("cleanup", status="PASS" if clean else "FAILED", expected={"fixtureDirectoryExists": False, "websiteWrites": False},
         actual={"fixtureDirectoryExists": not clean, "websiteWrites": False, "error": error})
    sys.exit(1 if failures or not clean else 0)
