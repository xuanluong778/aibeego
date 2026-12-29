# G0 — MarketingAutoAZ là app/domain đã được duyệt

## 1. Thông tin đã khóa

Chủ dự án xác nhận **marketingautoaz.com đã được Facebook App Review duyệt**.
Trạng thái này được dùng cho kế hoạch hiện tại; báo cáo NO-GO trong hồ sơ audit
cũ là lịch sử, không được dùng để khẳng định app hiện tại chưa được duyệt.
Không sửa/xóa hồ sơ audit lịch sử hoặc tự gửi review lại.

Manifest: `APP-REVIEW-TARGET.json`. App ID `1045516051171576` được pin từ source
`apps/api/src/meta/meta-enforcement-gate.ts` và tài liệu reviewer, đồng nhất với
runtime local đã capture. Chủ dự án xác nhận domain/trạng thái duyệt; không
được ghi rằng chủ dự án đã xác nhận riêng App ID/config ID hay đã kiểm dashboard.

Callback HTTPS kỳ vọng kế thừa tài liệu là
`https://marketingautoaz.com/api/v1/auto-post/facebook/oauth/callback`.
Callback localhost chỉ phục vụ local; không sửa thành callback production,
không đưa localhost vào cấu hình app đã duyệt. ConfigId trong tài liệu cũ chỉ
là provenance lịch sử, chưa kiểm current production. Không truy cập/sửa Meta
Dashboard, không provision reviewer, không kết nối/ngắt Page, đăng bài/gửi tin
hoặc xóa dữ liệu thật.

## 2. Các mục đã chạy tuần tự trong lượt tiếp theo

| Mục | Suite/run | Kết quả | Cleanup | Phạm vi |
|---|---|---|---|---|
| D2b pin target | `spa-review-g0-target` / `dc868e752bbd` |2/2 PASS | PASS | Manifest/source consistency, tách local/HTTPS; không xác minh runtime production |
| G0a preflight | `spa-review-g0-sandbox` / `d1f55a305a02` |4/4 PASS | PASS | Internal network, PG tmpfs, source readonly, Redis, schema/rollback và Nest/controller fixture |
| G0b source policy | `spa-review-g0-policy` / `ddcab18cd79d` |2/2 PASS | PASS | PermissionsGuard và reviewer canary helper thật, identity/metadata fixture; không HTTP/JWT/UI/live |

Chỉ chạy suite thứ hai sau khi suite đầu và cleanup PASS. Preflight tái dùng
adapter đã có, giữ nguyên expected. Bốn nhóm này chứa kiểm môi trường/contract
hardening cũ, không phải18case App Review hoặc315case Builder được thực thi.

PG/Redis và runner có ID/network riêng, không mở cổng host; source chỉ đọc,
không load env website vào runner. Có write/rollback thật trên DB fixture và
Redis riêng. Nest dùng auth/provider fixture, **không phải kiểm JWT/login
reviewer thật**. Dọn container/network/volume và kiểm baseline website riêng.
Source/meta/ui/config của website không được sửa trong lượt này.

## 3. Trạng thái chính xác sau lượt này

Source policy chạy sau sandbox PASS+cleanup PASS, trong container network none,
source readonly. Expected được định nghĩa trước: OWNER/SUPER_ADMIN giữ quyền;
Viewer đọc được nhưng ghi403, user thiếu quyền đọc403; reviewer fixture được
qua canary, Owner khác không tự được qua, org allowlist/SUPER_ADMIN được qua,
canary tắt giữ hành vi hiện tại. Chỉ env fixture trong container được đặt;
không đổi enforcement/canary hoặc account website. Hai check không thay thế
SAFE02 đầy đủ ở API hay FR02 reviewer login/UI. Cleanup/container/hash PASS.

- D1/D2a của lượt trước vẫn giữ bằng chứng gốc; không chạy lại để tăng số.
- Chặn thiếu nhận diện domain đã được gỡ; target declaration đã pin.
- G0a môi trường sẵn sàng. **G0 toàn phần chưa PASS**: còn SAFE01–06 và regression
  UI/auth/Pages/rollout theo phạm vi chưa thực thi/ánh xạ đủ. FR01-03 phần đối
  chiếu config production vẫn NOT_RUN; live OAuth không được suy từ preflight.
-18case FR và40case SP1 thiết kế chưa được nhận PASS. NAV01–06 tiếp tục hoãn.
- Chưa chuyển sang sửa menu, template/default Spa hoặc simple editor. Mục kế
  tiếp theo kế hoạch là G0b bảo toàn dữ liệu/quyền trong sandbox, không sửa
  shared sidebar/auth/global CSS hoặc cấu hình app đã duyệt.

Không cần thay đổi hồ sơ Facebook đã duyệt để phát triển các phần Landing Page
đã tách phạm vi. Bất cứ dependency buộc chạm vùng review phải được tách và báo
riêng, không tự đổi scope dưới tên G0.

## 4. Bằng chứng

Test Lab: http://127.0.0.1:4386.

- `tmp/test-lab-spa-review-g0/dc868e752bbd.json`
- `tmp/test-lab/dc868e752bbd/target-lock.json`, `cleanup.json`
- `tmp/test-lab-spa-review-g0/d1f55a305a02.json`
- `tmp/test-lab/d1f55a305a02/phase2-api.log`, `phase2-baseline.json`,
  `phase2-website-after.json`; sự kiện cleanup trong run report.
- `tmp/test-lab-spa-review-g0/ddcab18cd79d.json`
- `tmp/test-lab/ddcab18cd79d/source-policy.log`, `cleanup.json`

Lệnh tái hiện (server4386 đã chạy):

```powershell
$env:TEST_LAB_PORT='4386'
node scripts/test-lab/run.cjs spa-review-g0-target
# Chỉ sau PASS + cleanup PASS:
node scripts/test-lab/run.cjs spa-review-g0-sandbox
# Chỉ sau PASS + cleanup PASS:
node scripts/test-lab/run.cjs spa-review-g0-policy
```
