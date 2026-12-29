from pathlib import Path
import json,shutil
ROOT=Path(__file__).resolve().parents[2];LAB=ROOT/'tmp/test-lab'
suites=['admin-gifts-contract','admin-gifts-policy','admin-gifts-credit','admin-gifts-integrated','admin-gifts-build','admin-gifts-artifact','admin-gifts-ui-artifact','admin-gifts-ui-deployed']
all_runs=[]
for f in LAB.glob('*.json'):
 try:
  r=json.loads(f.read_text(encoding='utf-8'));all_runs.append(r)
 except (ValueError,OSError):pass
runs=[]
for suite in suites:
 r=max((r for r in all_runs if r.get('suite')==suite),key=lambda r:r['startedAt'])
 assert r['status']=='PASS' and r['cleanup']=='PASS',suite+' is not complete'
 ends=[e for e in r['events'] if e['type']=='case-end']
 assert len(ends)==r['expectedCount'] and all(e['status']=='PASS' for e in ends),suite+' case evidence mismatch'
 runs.append(r)
state=ROOT/'tmp/admin-gifts/runtime';roll=json.loads((state/'rollout.json').read_text());migration=json.loads((state/'migration.json').read_text())
assert roll['localOnly'] and roll['otherServicesUnchanged'] and not roll['environmentChanged']
assert roll['http']['/api/v1/ready']==200 and roll['http']['/api/v1/admin/organizations/qa-no-login/gifts']==401
evidence=ROOT/'review-code/evidence/admin-gifts-20261214';evidence.mkdir(parents=True,exist_ok=True)
for name in ['desktop.png','mobile.png']:shutil.copyfile(LAB/runs[-1]['id']/name,evidence/name)
table='\n'.join('| '+r['suite']+' | '+str(r['expectedCount'])+'/'+str(r['expectedCount'])+' | PASS | `'+r['id']+'` |' for r in runs)
images='\n'.join('- '+service+': `'+image+'`' for service,image in roll['images'].items())
report=f'''# Quà tặng quản trị — đã triển khai local, 14/12/2026

Đã cập nhật đồng bộ API, worker và web tại [localhost:8080/admin/subscriptions](http://localhost:8080/admin/subscriptions).
Vào Quản trị viên → Gói đăng ký → Quà tặng. Phạm vi lượt này là local; chưa phát hành
tính năng quà tặng mới lên marketingautoaz.com hoặc aibeego.com. Không cài/chỉnh plugin WordPress.

## Hành vi đã hoàn thành

- Popup năm nhóm: Gói đăng ký, Tính năng, Hạn mức, AI Credit, Thời hạn. Ba thẻ Basic/Pro/VIP
  thể hiện đúng Content SEO 30/120/500 bài/tháng. Có nhiều quyền lợi trong một lượt tặng,
  lý do/ghi chú, lịch bắt đầu theo giờ Việt Nam, giỏ quà ban đầu trống.
- Tặng riêng Chatbot, kết nối Fanpage, Content SEO, Check Content Ads, Công việc và các
  module trong catalog; quyền phụ thuộc được cấp đủ và hiển thị kèm. Tính năng đã có
  hướng tới cộng hạn mức. Email tự động và chiến dịch nhắn tin giữ quyền riêng với module cha.
- Cộng Fanpage, bot, bài SEO, chỗ cộng tác, Landing Page và tài nguyên khác. Phân biệt
  sức chứa, lượt bổ sung một lần và lượt bổ sung mỗi chu kỳ. Usage hiện tại được giữ nguyên.
- Server tính xem trước quyền lợi/ngày trước–sau và các mốc tương lai. Bản xem trước có
  hiệu lực 5 phút, kiểm lại khi xác nhận; dữ liệu thay đổi thì yêu cầu xem lại.
- Gói mua giữ hợp đồng cũ. Mặc định quà gói xếp sau gói hiện tại và quà đã lên lịch;
  trải nghiệm gói cao ngay có thời hạn riêng. Không tự hạ gói. Gia hạn tạo quyền tiếp nối,
  không ghi đè subscription đã mua; không cộng tháng khuyến mại mua hàng vào quà.
- Credit quà có bucket/hạn riêng, ưu tiên dùng quà gần hết hạn; cấp credit gói theo tháng,
  không cộng trùng phần gói mua hoặc cấp cả năm ngay. Hoàn reserve không biến quà đã hết hạn
  thành credit mua; thu hồi chỉ trừ phần quà còn lại. Không tạo đơn thu tiền/hoa hồng.
- Lịch sử đang hiệu lực/chờ bắt đầu/hết hạn/thu hồi, lý do và nhật ký cấp/thu hồi. Chỉ
  SUPER_ADMIN được cấp/thu hồi; kiểm tra tổ chức bị khóa, đúng tổ chức, chống double click,
  retry idempotent và audit trong cùng transaction. Giữ RBAC và tài khoản WORK_ONLY.
- Popup cuộn phần thân, nút hành động cố định, thao tác bàn phím và mobile 320–1440px.
  Click nền/Escape giữ popup; X/Hủy đóng khi không đang xử lý. Thông báo thành công nằm
  trong modal để công cụ hỗ trợ đọc được. CSS chỉ áp dụng trong popup mới.

## Kiểm thử và bằng chứng

[Test Lab local](http://127.0.0.1:4318) có từng bước, input cụ thể, expected xác định trước,
actual và PASS/FAILED. Bảng dưới lấy **lượt mới nhất** của từng suite, không bỏ qua lượt
mới bị lỗi để chọn một lượt PASS cũ. Kết quả dọn dữ liệu được kiểm chứng riêng.

| Suite | Kết quả case | Cleanup/baseline | Run ID |
|---|---:|---|---|
{table}

Suite integrated/compiled lặp lại 25 API và 16 tích hợp Billing, SEO, Work, credit,
hết hạn, quyền module riêng. Hai suite UI compiled/deployed lặp cùng 15 contract.
Không cộng số lần chạy thành các case nghiệp vụ độc lập hoặc tuyên bố 688 case thiết kế đã chạy.
Typecheck gồm API, worker, chatbot, UI và dependencies, 0 diagnostic; Prisma validate thật.

PostgreSQL test dùng tmpfs/network riêng; login và provider fixture. Browser chặn API ghi
website; không cấp quà, thanh toán hay gửi Meta/AI/email thật. Finally xác nhận sạch
container/network, browser/cổng và dữ liệu fixture. Các lượt FAILED cũ giữ nguyên tại Test Lab,
gồm lỗi harness resolve package, bundle API client, và thông báo thành công ngoài modal;
đã sửa nguyên nhân và chạy lại contract gốc. Chưa chạy E2E với provider/thanh toán thật.

![Popup desktop — dữ liệu fixture](evidence/admin-gifts-20261214/desktop.png)

[Ảnh mobile](evidence/admin-gifts-20261214/mobile.png)

## Triển khai và giới hạn

Migration `{migration['checksum']}` thêm 6 bảng, không sửa/xóa dữ liệu nghiệp vụ;
baseline số tổ chức/người dùng/subscription/ví được đối chiếu giữ nguyên. Lượt đầu ghi
marker migration dùng checksum quá dài, PostgreSQL rollback cả transaction; đã sửa thành
SHA-256 đúng cột Prisma, áp thành công và lần cập nhật sau xác nhận đã cài, không chạy lại.
Không restore DB website. Lượt QA không cấp quà thật trên local.

Health, ready, login, pricing trả 200; API quà không đăng nhập trả 401. Env, mounts và port
giữ nguyên, Postgres/Redis/nginx giữ container ID; nginx reload để nhận upstream mới.
Image đang chạy:

{images}

Build hẹp từ runtime baseline để bảo toàn các thay đổi khác trong workspace. Kiểm checksum
mọi file compiled cũ, chỉ thay các method/file quà; web giữ các static cũ và dùng chunk hash mới.
Các phương thức thanh toán, chatbot và Auto Post ngoài phạm vi được giữ lại. Đây là kiểm chứng
phạm vi thay đổi và regression đã nêu, không phải bằng chứng mọi tính năng trong app đều đã E2E.

Số dự án hiện chưa có trần trong sản phẩm: lựa chọn tặng số dự án bị vô hiệu hóa có giải thích;
có thể tặng quyền Công việc hoặc thêm tài khoản cộng tác. Quyền hỗ trợ ưu tiên/hướng dẫn
thiết lập thuộc lợi ích dịch vụ của gói, không giả lập thành module tặng riêng. UI lịch sử
lưu actor ID và hiển thị nhãn quản trị viên khi chưa có tên; bảng subscription vẫn thể hiện
hợp đồng mua, quyền quà hiệu lực xem trong popup. Hết hạn/thu hồi giữ dữ liệu đã tạo.

API mới: `GET /admin/organizations/:id/gifts`, `POST .../preview`, `POST .../confirm`,
`POST .../:giftId/revoke`. Backend có `ADMIN_GIFTS_ENABLED=false` để tắt tính toán quyền quà
khi vận hành cần thiết; không bật/tắt trong lượt này. Không cấp vai trò Admin thông qua quà.

Hướng dẫn build/rollback: [deploy README](../deploy/admin-gifts-20261214/README.md).
Rollback image giữ schema/dữ liệu additive; chưa cố ý rollback bản local đang hoạt động để thử.
Các bản backup image trước thay đổi đã được lưu. Production cần một lượt phát hành riêng theo
phạm vi được chỉ đạo; không dùng script local này cho VPS.
'''
(ROOT/'review-code/ADMIN-GIFTS-IMPLEMENTATION-20261214.md').write_text(report,encoding='utf-8')
print(json.dumps({'report':'review-code/ADMIN-GIFTS-IMPLEMENTATION-20261214.md','allLatestSuitesPass':True,'cleanupVerified':True,'runs':{r['suite']:r['id'] for r in runs}},ensure_ascii=False))
