"""Per-run disposable API/PG/Redis. Always clean owned resources, even after failure."""
from pathlib import Path
import hashlib,json,os,secrets,subprocess,sys,time,io,tarfile
sys.stdout.reconfigure(encoding='utf-8',errors='replace')
ROOT=Path(__file__).resolve().parents[2]
run_id=sys.argv[1]
selected=int(sys.argv[2]) if len(sys.argv)>2 else 0
assert 0<=selected<=16
assert len(run_id)==12 and run_id.isalnum()
network='aibeego-testlab-'+run_id
names={s:network+'-'+s for s in ['postgres','redis','api']}
label='testlab.run='+run_id
image='aibeego-api:security-20261210-635a284791'
builder='aibeego9999-build:20261203-92e05e9'
def event(**data): print('LAB_EVENT '+json.dumps(data),flush=True)
def command(args,input=None):
    p=subprocess.run(args,input=input,capture_output=True)
    if p.returncode: raise RuntimeError('Command failed: '+args[0]+' '+args[1]+' (exit '+str(p.returncode)+')')
    return p.stdout
def inspect(kind,name):
    p=subprocess.run(['docker',kind,'inspect',name],capture_output=True)
    if p.returncode==0:return json.loads(p.stdout)[0]
    message=p.stderr.decode(errors='replace').lower()
    if 'no such' in message or ('network' in message and 'not found' in message):return None
    raise RuntimeError('Không xác nhận được trạng thái Docker '+kind+' '+name)
failed=False;created=False
try:
    event(type='setup-progress',status='RUNNING',title='Kiểm tra Docker và phiên bản API',input={'fixtureId':'lab00001'},expected='Có image đúng source hiện tại; dùng sandbox mới',actual='Đang kiểm tra điều kiện trước khi tạo dữ liệu')
    command(['docker','info','--format','{{.ServerVersion}}'])
    for name in [image,builder,'postgres:16-alpine','redis:7-alpine']:
        if not inspect('image',name): raise RuntimeError('Thiếu image local: '+name+'; chưa chạy test API')
    metadata=json.loads(command(['docker','run','--rm','--network','none','--entrypoint','cat',image,'/app/security-release.json']))
    for row in metadata['files']:
        if hashlib.sha256((ROOT/row['file']).read_bytes()).hexdigest()!=row['sha256']:
            raise RuntimeError('API image cũ so với source: '+row['file']+'; cần build lại image trước khi test')
    scopes=['apps/api/src','packages/shared/src','packages/database/src','packages/database/prisma/schema.prisma','pnpm-lock.yaml','apps/api/package.json','packages/shared/package.json','packages/database/package.json']
    base_files=set(command(['git','-C',str(ROOT),'ls-tree','-r','--name-only',metadata['baseCommit'],'--',*scopes]).decode().splitlines())
    patched={r['file'] for r in metadata['files'] if any(r['file']==s or r['file'].startswith(s+'/') for s in scopes)}
    current_files=set(command(['git','-C',str(ROOT),'ls-files','--cached','--others','--exclude-standard','--',*scopes]).decode().splitlines())
    assert current_files==base_files|patched,'Danh sách source khác artifact API; cần build lại image'
    archive=command(['git','-C',str(ROOT),'archive',metadata['baseCommit'],'--',*scopes])
    with tarfile.open(fileobj=io.BytesIO(archive)) as bundle:
        for name in base_files-patched:
            expected=bundle.extractfile(name).read().replace(b'\r\n',b'\n')
            if (ROOT/name).read_bytes().replace(b'\r\n',b'\n')!=expected:
                raise RuntimeError('Source ngoài bản vá cũng đã đổi: '+name+'; cần build lại API image')
    assert not inspect('network',network)
    command(['docker','network','create','--internal','--label',label,network]);created=True
    event(type='setup-progress',status='RUNNING',title='Tạo database và Redis riêng',input={'network':network},expected='Môi trường nội bộ, không mở cổng public',actual='Đang khởi tạo PostgreSQL/Redis trên tmpfs')
    password=secrets.token_hex(20)
    command(['docker','run','-d','--pull','never','--name',names['postgres'],'--label',label,'--network',network,'--network-alias','postgres','--tmpfs','/var/lib/postgresql/data','-e','POSTGRES_USER=qa','-e','POSTGRES_DB=security_qa','-e','POSTGRES_PASSWORD='+password,'postgres:16-alpine'])
    command(['docker','run','-d','--pull','never','--name',names['redis'],'--label',label,'--network',network,'--network-alias','redis','--tmpfs','/data','redis:7-alpine','redis-server','--save','','--appendonly','no'])
    for _ in range(40):
        if subprocess.run(['docker','exec',names['postgres'],'pg_isready','-U','qa'],capture_output=True).returncode==0:break
        time.sleep(.5)
    else:raise RuntimeError('PostgreSQL không sẵn sàng')
    sql=command(['docker','run','--rm','--network','none','--entrypoint','sh','--mount',f'type=bind,source={ROOT / "packages/database/prisma"},target=/schema,readonly',builder,'-c','cd /app && pnpm exec prisma migrate diff --from-empty --to-schema-datamodel /schema/schema.prisma --script'])
    command(['docker','exec','-i',names['postgres'],'psql','-U','qa','-d','security_qa','-v','ON_ERROR_STOP=1'],input=sql)
    event(type='setup-progress',status='RUNNING',title='Khởi động API thật',expected='PostgreSQL và Redis ready',actual='Schema mới đã được tạo trong security_qa; đang chờ API')
    env={'DATABASE_URL':f'postgresql://qa:{password}@postgres:5432/security_qa','REDIS_URL':'redis://redis:6379','NODE_ENV':'production','JWT_SECRET':secrets.token_hex(32),'JWT_REFRESH_SECRET':secrets.token_hex(32),'ENCRYPTION_KEY':secrets.token_hex(32),'UPLOAD_SIGNING_SECRET':secrets.token_hex(32),'APP_URL':'http://localhost:4318','NEXT_PUBLIC_APP_URL':'http://localhost:4318','OAUTH_CONNECTION':'false','SECURITY_RELEASE_QA':'1','PORT':'4000'}
    args=['docker','run','-d','--pull','never','--name',names['api'],'--label',label,'--network',network,'--network-alias','api','--tmpfs','/app/uploads']
    for k,v in env.items():args+=['-e',k+'='+v]
    command(args+[image])
    for _ in range(60):
        p=subprocess.run(['docker','exec',names['api'],'node','-e',"fetch('http://localhost:4000/api/v1/ready').then(r=>process.exit(r.status===200?0:1)).catch(()=>process.exit(1))"],capture_output=True)
        if p.returncode==0:break
        time.sleep(.5)
    else:raise RuntimeError('API không ready')
    event(type='setup',status='PASS',input={'fixtureId':'lab00001','ownerEmail':'qa-owner-lab00001@example.invalid','password':'Fixture-only-password-7!','HR':'qa-hr-lab00001@example.invalid','organizations':['QA Security A','QA Security B']},expected='Database/Redis/uploads mới riêng; không dùng dữ liệu web',actual={'network':network,'database':'security_qa','internalNetwork':True,'baseline':'Không có container/network của lượt chạy này','apiImage':inspect('container',names['api'])['Image']})
    if '--fail-after-setup' in sys.argv:raise RuntimeError('Lỗi cố ý để xác minh teardown sau setup; không phải lỗi sản phẩm')
    command(['docker','cp',str(ROOT/'scripts/test-lab'),names['api']+':/app/test-lab'])
    command(['docker','cp',str(ROOT/'deploy/security-20261210/acceptance.cjs'),names['api']+':/app/acceptance.cjs'])
    p=subprocess.Popen(['docker','exec','-e','LAB_REPORT=1','-e','LAB_FIXTURE_ID=lab00001','-e','LAB_ONLY_CASE='+str(selected),names['api'],'node','--require','/app/test-lab/api-preload.cjs','/app/acceptance.cjs'],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    for line in p.stdout: print(line.decode('utf-8',errors='replace').rstrip(),flush=True)
    if p.wait():raise RuntimeError('Có test API thất bại; xem các bước FAILED')
except Exception as error:
    failed=True;event(type='error',status='FAILED',actual=str(error),expected='Setup và test hoàn tất không có lỗi')
finally:
    errors=[]
    if created:
        for name in reversed(list(names.values())):
            try:
                obj=inspect('container',name)
                if obj:
                    assert obj['Config']['Labels'].get('testlab.run')==run_id
                    assert network in obj['NetworkSettings']['Networks']
                    command(['docker','rm','-f',name])
                assert inspect('container',name) is None
            except Exception as error:errors.append(str(error))
        try:
            obj=inspect('network',network)
            if obj:
                assert obj['Labels'].get('testlab.run')==run_id and not obj.get('Containers')
                command(['docker','network','rm',network])
            assert inspect('network',network) is None
        except Exception as error:errors.append(str(error))
    absent=None;network_absent=None
    try:
        absent=all(inspect('container',n) is None for n in names.values());network_absent=inspect('network',network) is None
        if not absent or not network_absent:errors.append('Tài nguyên của lượt chạy vẫn còn tồn tại')
    except Exception as error:errors.append(str(error))
    event(type='cleanup',status='FAILED' if errors else 'PASS',expected='Trở về baseline: không còn container/network/dữ liệu của lượt chạy',actual={'containersAbsent':absent,'networkAbsent':network_absent,'errors':errors,'method':'Hủy sandbox: DB/Redis/uploads nằm trên tmpfs; không restore đè database đang dùng'})
    if errors:failed=True
sys.exit(1 if failed else 0)
