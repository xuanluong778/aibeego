"""Build a reproducible plugin ZIP, synchronize download copies, and record its inputs."""
from pathlib import Path
import hashlib
import io
import json
import re
import zipfile

root = Path(__file__).resolve().parents[1]
source = root / 'packages/wp-plugin/maz-seo'
version = re.search(r'Version:\s+([\d.]+)', (source / 'maz-seo.php').read_text(encoding='utf-8')).group(1)
assert f'Stable tag: {version}' in (source / 'readme.txt').read_text(encoding='utf-8')
assert f"WP_PLUGIN_VERSION = '{version}'" in (root / 'apps/api/src/seo-settings/seo-settings.constants.ts').read_text(encoding='utf-8')
buffer = io.BytesIO()
files = {}
with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for file in sorted(source.rglob('*')):
        if not file.is_file():
            continue
        if file.is_symlink() or not file.resolve().is_relative_to(source.resolve()):
            raise RuntimeError('Plugin package must contain regular files within its source directory.')
        name = 'maz-seo/' + file.relative_to(source).as_posix()
        data = file.read_bytes()
        entry = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
        entry.compress_type = zipfile.ZIP_DEFLATED
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, data, compresslevel=9)
        files[name] = hashlib.sha256(data).hexdigest()
data = buffer.getvalue()
for target in [root / 'maz-seo.zip', root / 'apps/api/assets/maz-seo.zip']:
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix('.zip.tmp')
    temporary.write_bytes(data)
    temporary.replace(target)
manifest = {'version': version, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data),
            'files': files, 'phpFiles': sum(name.endswith('.php') for name in files)}
out = root / 'tmp/maz-seo-release' / version
out.mkdir(parents=True, exist_ok=True)
(out / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
print(json.dumps({key: value for key, value in manifest.items() if key != 'files'}))
