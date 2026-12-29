# G0 execution plan — giữ nguyên Facebook App Review

Trạng thái mới: domain MarketingAutoAZ đã duyệt theo xác nhận chủ dự án;
D2b target declaration2/2 PASS+cleanup PASS; G0a4/4 PASS+cleanup PASS. Xem
`G0-MARKETINGAUTOAZ-UPDATE.md` và `G0-PROGRESS.json` để lấy trạng thái hiện hành.
Bảng bên dưới giữ lịch sử lập kế hoạch trước xác nhận; kiểm config production
và regression chức năng vẫn chưa được nhận PASS.

## Thứ tự bắt buộc

| Mục | Đầu vào/expected | Adapter/đầu ra | Trạng thái hiện tại |
|---|---|---|---|
| D1 |18case/36bước, oracle P01–P07, fixture và cleanup, không false PASS | `spa-review-design`; chỉ document checks | PASS3/3, cleanup PASS; run f837c1d3d0d6 |
| D2a |Source hiện có +runtime local, không reset/ghi config | `spa-review-g0-baseline` | PASS2/2, cleanup PASS; run bb2ab3ed58f5 |
| D2b |Domain/AppId mục tiêu do chủ dự án xác nhận; cấu hình nguồn current review được phép | Manifest mục tiêu, FR01-03 prerequisite | **BLOCKED_INPUT**; chưa chọn Aibeego/MarketingAutoAZ thay người dùng |
| G0a |Sandbox internal network+PG/Redis/tmpfs/sourceRO và provider sink, không dùng env website | Có thể tái dùng setup `landing-page-phase2-preflight` sau khi khóa gate đầu vào | NOT_RUN trong lượt này; không tự nhận PASS từ lịch sử |
| G0b |Guard/tenant/legacy SAFE01–06 theo scope mới, xác định capability/module | Adapter cô lập tương ứng; rollout thật thiếu thì case phụ thuộc BLOCKED | NOT_RUN |
| R1 |FR02–FR06: UI thực tế/auth/OAuth fixture/Pages/rollout, không thao tác reviewer thật | Adapter đầy đủ từng case còn cần bổ sung; live tách riêng | NOT_RUN; NOT_MAPPED_FULL_CASE |
| G1+ |Spa LP templates/simple editor theo scope bảo vệ, không đổi menu dùng chung | Chỉ xem xét khi các gate trước và cleanup đều PASS | NOT_STARTED |

Mỗi gate phụ thuộc mục trên. Khi D2b chưa khóa, không khởi tạo test live,
không chạy script reviewer smoke/provision và không chuyển sang sửa tính năng.
Chuẩn bị tài liệu/harness và đọc source không phải kết quả FR UI/CRM/Meta.

## Mapping phạm vi mới

- SP1-NAV01–NAV06: **DEFERRED_SCOPE** trong execution plan do chủ dự án cấm
  ảnh hưởng menu/AppReview dùng chung. File40case thiết kế vẫn giữ lịch sử NOT_RUN.
- SP1-SAFE01–06 và18FR: prerequisite của các thay đổi Spa; chưa chạy/không được
  tự đánh PASS bằng5check chuẩn bị. SAFE06/FR06 yêu cầu cơ chế opt-in thực tế;
  chưa tồn tại thì nêu BLOCKED, không mock cờ và nhận tính năng đã có.
- Không bật `HRM_PERMISSIONS_ENFORCE` hoặc `AUTO_POST_OAUTH_CANARY` toàn website.
  Local capture thấy enforce=true, canary=false, reviewer identity chưa cấu hình;
  đó chỉ là local, không kết luận trạng thái production review.

## Lệnh kiểm đã thực hiện

```powershell
$env:TEST_LAB_PORT='4386'
node scripts/test-lab/run.cjs spa-review-design
# Chỉ sau PASS + cleanup PASS:
node scripts/test-lab/run.cjs spa-review-g0-baseline
```

Test Lab http://127.0.0.1:4386. Baseline/hashes/public identifiers và cleanup nằm
trong `tmp/test-lab/<runId>/`; event/input/expected/actual tại
`tmp/test-lab-spa-review-g0/<runId>.json`. Báo cáo giữ lại là tài nguyên có chủ
đích; không có browser/test DB/container tạm trong hai suite read-only này.

## Đầu vào còn thiếu để tiếp tục

Domain HTTPS và Meta App ID **đang được review**, không password/token. Nếu
muốn kiểm live sau này cần quyền/account/evidence riêng phù hợp; không tự truy
cập Meta Dashboard hoặc connect/disconnect Page thật. Không hardcode manifest
mục tiêu từ runtime localhost hoặc tài liệu MarketingAutoAZ lịch sử.
