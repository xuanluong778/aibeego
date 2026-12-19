"""Read-only checks after the explicitly authorized VPS maintenance; never repeats cleanup."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
run_id = sys.argv[1]
if len(run_id) != 12 or any(c not in '0123456789abcdef' for c in run_id):
    raise ValueError('Invalid Test Lab run ID')
folder = None
child = None
failed = False
case_id = None


def emit(kind, **data):
    print('LAB_EVENT ' + json.dumps({'type': kind, 'caseId': case_id, **data}, ensure_ascii=True), flush=True)


def read_events(name):
    return [json.loads(line) for line in (ROOT / 'tmp' / name).read_text(encoding='utf-8-sig').splitlines() if line.strip()]


def canonical(containers):
    return sorted([{**c, 'mounts': sorted(c['mounts'], key=lambda m: json.dumps(m, sort_keys=True))} for c in containers], key=lambda c: c['id'])


def check(number, title, inputs, expected, actual, condition):
    global case_id, failed
    case_id = 'VPS-SPACE-' + str(number).zfill(2)
    emit('case-start', id=case_id, title=title, input=inputs, expected=expected,
         layer='SSH read-only trên VPS dev; so sánh baseline trước bảo trì, không chạy lại thao tác dọn')
    passed = bool(condition)
    emit('assertion', status='PASS' if passed else 'FAILED', input=inputs, expected=expected, actual=actual)
    emit('case-end', status='PASS' if passed else 'FAILED')
    failed = failed or not passed


try:
    # Oracles are the user's preservation contract, the pre-maintenance baseline and
    # the manifest verified against the original backup BEFORE its uncompressed copy was removed.
    initial = read_events('vps-dev-full-maintenance-20261214-result.jsonl')
    before = next(x['inventory'] for x in initial if x['stage'] == 'baseline')
    archived = read_events('vps-dev-full-maintenance-20261214-resume-result.jsonl')
    backup = next(x for x in archived if x.get('action') == 'backup_compressed_verified')
    docker = read_events('vps-dev-docker-cache-recovery-20261214-result.jsonl')
    history = next(x for x in docker if x.get('action') == 'old_build_history_archived')
    prune = next(x for x in docker if x.get('action') == 'docker_unused_cache_prune')
    fresh = next(x for x in initial if x.get('action') == 'fresh_database_backup')
    helpers = (ROOT / 'tmp/vps-dev-disk-cleanup-20261214.py').read_text().split('\nbefore = None\n')[0]
    config = {'backup': backup['archive'], 'source': backup['source'], 'history': history['archive'], 'fresh': fresh['path']}
    script = helpers + '\npaths = json.loads(' + repr(json.dumps(config)) + ')\n' + '''
import hashlib,tarfile
def digest(path):
    h=hashlib.sha256()
    with open(path,'rb') as stream:
        for chunk in iter(lambda:stream.read(1024*1024),b''): h.update(chunk)
    return h.hexdigest()
after=inventory()
with tarfile.open(paths['backup'],'r|gz') as archive:
    entries=sum(1 for member in archive)
with open(paths['fresh'],'rb') as stream:
    p=subprocess.run(['docker','exec','-i','marketingspa-postgres','pg_restore','--list'],
        stdin=stream,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120)
records=[json.loads(x) for x in command(['docker','buildx','history','ls','--format','json']).splitlines() if x.strip()]
print(json.dumps(dict(inventory=after,backup_digest=digest(paths['backup']),backup_entries=entries,
    backup_source_absent=not Path(paths['source']).exists(),fresh_backup_archive_valid=p.returncode==0 and bool(p.stdout),
    history_digest=digest(paths['history']),recent_history_records=len(records))))
'''
    folder = Path(tempfile.mkdtemp(prefix='aibeego-vps-space-' + run_id + '-')).resolve()
    child = subprocess.Popen(['ssh', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
        '-o', 'ControlMaster=no', '-o', 'ControlPath=none', '-o', 'ConnectTimeout=10',
        'webauto-vps', 'python3', '-'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        text=True, encoding='utf-8')
    output, errors = child.communicate(script, timeout=180)
    if child.returncode:
        raise RuntimeError('Read-only SSH snapshot failed: ' + errors[:300])
    actual = json.loads(output)
    (folder / 'snapshot.private.json').write_text(json.dumps(actual), encoding='utf-8')
    emit('setup', status='PASS', input={'ssh': 'webauto-vps', 'writes': 'local temporary snapshot only'},
         expected={'remote_application_writes': False, 'baseline_retained': True},
         actual={'remote_application_writes': False, 'baseline_retained': True})
    after = actual['inventory']

    same = canonical(before['containers']) == canonical(after['containers'])
    check(1, 'Container giữ nguyên ID, image, restart, health và mounts', {'baseline': 'snapshot trước bảo trì', 'containers': len(before['containers'])},
        {'unchanged': True}, {'unchanged': same, 'container_count': len(after['containers'])}, same)

    images = before['images'] == after['images']; volumes = before['volumes'] == after['volumes']
    check(2, 'Giữ toàn bộ image/tag và Docker volume', {'policy': 'không prune image/volume'},
        {'image_inventory_unchanged': True, 'volume_inventory_unchanged': True},
        {'image_inventory_unchanged': images, 'volume_inventory_unchanged': volumes,
         'image_tag_rows': len(after['images']), 'volumes': len(after['volumes'])}, images and volumes)

    backup_ok = actual['backup_digest'] == backup['archive_sha256'] and actual['backup_entries'] == backup['verified_entries']
    check(3, 'Archive backup giữ đúng nội dung đã xác minh và DB backup mới đọc được',
        {'archive': backup['archive'], 'checksum_oracle': 'manifest đã đối chiếu source trước khi bỏ thư mục chưa nén', 'restore_drill': False},
        {'checksum_matches': True, 'entries': backup['verified_entries'], 'uncompressed_source_absent': True, 'fresh_db_archive_directory_valid': True},
        {'checksum_matches': backup_ok, 'entries': actual['backup_entries'], 'uncompressed_source_absent': actual['backup_source_absent'],
         'fresh_db_archive_directory_valid': actual['fresh_backup_archive_valid']},
        backup_ok and actual['backup_source_absent'] and actual['fresh_backup_archive_valid'])

    increased = after['disk_available_bytes'] > before['disk_available_bytes']
    check(4, 'Dung lượng trống thực tế tăng sau tối ưu', {'before_available_bytes': before['disk_available_bytes'], 'metric': 'statvfs f_bavail × block size'},
        {'relation': 'after_available_bytes > before_available_bytes'},
        {'before_available_bytes': before['disk_available_bytes'], 'after_available_bytes': after['disk_available_bytes'],
         'increase_bytes': after['disk_available_bytes'] - before['disk_available_bytes']}, increased)

    preserved = actual['history_digest'] == history['sha256'] and actual['recent_history_records'] >= history['keep_recent_at_least']
    check(5, 'Lịch sử build cũ có archive; giữ nhóm gần đây; native prune hoàn tất',
        {'archive': history['archive'], 'keep_recent_at_least': history['keep_recent_at_least'], 'prune_evidence': 'kết quả thao tác đã ghi, không chạy lại prune'},
        {'history_archive_checksum_matches': True, 'recent_records_at_least': 15, 'native_prune_exit_code': 0},
        {'history_archive_checksum_matches': actual['history_digest'] == history['sha256'], 'recent_records': actual['recent_history_records'],
         'native_prune_exit_code': prune['exit_code'], 'native_prune_output': prune['output']}, preserved and prune['exit_code'] == 0)
except Exception as error:
    failed = True
    emit('error', status='FAILED', actual=str(error))
finally:
    case_id = None
    clean = True
    try:
        if child is not None and child.poll() is None:
            child.kill(); child.wait(timeout=10)
        if folder is not None:
            if folder.parent != Path(tempfile.gettempdir()).resolve() or not folder.name.startswith('aibeego-vps-space-' + run_id + '-'):
                raise RuntimeError('Unsafe fixture cleanup path')
            shutil.rmtree(folder)
            clean = not folder.exists()
    except Exception as error:
        clean = False
        emit('error', status='FAILED', actual=str(error))
    emit('cleanup', status='PASS' if clean else 'FAILED', expected={'ssh_process_ended': True, 'temporary_snapshot_absent': True, 'maintenance_baseline_retained': True},
         actual={'ssh_process_ended': child is None or child.poll() is not None, 'temporary_snapshot_absent': folder is None or not folder.exists(),
                 'maintenance_baseline_retained': (ROOT / 'tmp/vps-dev-full-maintenance-20261214-result.jsonl').exists()})
    sys.exit(1 if failed or not clean else 0)
