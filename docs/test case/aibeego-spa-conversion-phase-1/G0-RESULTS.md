# Kết quả triển khai tuần tự tài liệu và G0

**Cập nhật theo xác nhận mới:** MarketingAutoAZ đã được chủ dự án xác nhận
review duyệt; target đã pin, G0a sandbox đã PASS. Xem
[G0-MARKETINGAUTOAZ-UPDATE.md](G0-MARKETINGAUTOAZ-UPDATE.md). Phần BLOCKED_INPUT
dưới đây là lịch sử lượt trước, không còn là lý do dừng vì thiếu domain.

**G0 toàn phần: BLOCKED_INPUT; chưa chuyển sang nâng cấp Spa.**

## 1. Đã hoàn thành

- `FACEBOOK-TEST-DESIGN.md`: oracle P01–P07, dữ liệu reviewer/Page fixture,
  tầng test, mạng/DB/provider cô lập, setup/cleanup và cổng nghiệm thu.
- `FACEBOOK-TEST-CASES.md` và JSON:18case P0,36bước với input/expected, prerequisite,
  actual rỗng NOT_RUN, cleanup profile riêng. Bảo vệ6nhóm FR01–FR06.
- `G0-EXECUTION-PLAN.md`: thứ tự gate, điểm dừng, case menu hoãn, mapping còn thiếu.
- Adapter Test Lab mới chỉ cho document checks và capture read-only baseline;
  không thay UI/API/auth/config/OAuth của App Review.

## 2. Những gì thực sự đã chạy

| Suite/run | Phạm vi thực thi | Kết quả chức năng của suite | Cleanup |
|---|---|---|---|
| spa-review-design / f837c1d3d0d6 |3 kiểm cấu trúc/contract tài liệu, zero UI/Meta cases |3/3 PASS | PASS |
| spa-review-g0-baseline / bb2ab3ed58f5 |2 kiểm capture source hiện tại, runtime local/config có che secret |2/2 PASS | PASS |

Sau suite đầu PASS+cleanup PASS mới chạy suite thứ hai. Source ứng dụng được
hash trước/sau: không đổi. Container ID/image/env digest trước/sau: không đổi.
Không ghi DB website, không restore DB, không browser/reviewer login, không
OAuth grant/Meta Graph call/connect/disconnect/Page deletion/provider write.
Test Lab4386 giữ chạy để chủ dự án xem báo cáo; file evidence giữ có chủ đích.

## 3. Kết quả đọc local cần phân biệt

API/Web/Worker local có Meta App ID công khai `1045516051171576` và callback
`http://localhost:8080/api/v1/auto-post/facebook/oauth/callback`.
Local `HRM_PERMISSIONS_ENFORCE=true`, `AUTO_POST_OAUTH_CANARY=false`, không có
reviewer identity được cấu hình trong các container đã capture.

Source trang Facebook integration dùng domain AiBeeGo; tài liệu review lịch sử
dùng MarketingAutoAZ. Không kết luận app lỗi hoặc sửa lại callback từ sự khác
biệt này: cần xác nhận hồ sơ **đang review** và nguồn config đúng môi trường.
Đã hỏi chủ dự án domain/App ID công khai; không hỏi password/token.

## 4. Chưa chạy và lý do dừng

18case FR vẫn NOT_RUN, cleanup NOT_RUN;40case SP1 chuyển đổi cũng chưa chạy
trong lượt này.5check chuẩn bị không được quy đổi thành5case chức năng FR hoặc
claim toàn bộ review không ảnh hưởng. Chưa có sandbox/live regression đủ scope,
chưa nghiệm thu quyền/tenant/legacy/rollout và chưa có live Meta evidence.

Dừng tại D2b theo nguyên tắc chỉ qua mục phụ thuộc khi PASS và cleanup PASS.
Không tự chọn domain/app target, không sửa cấu hình reviewer thật để test PASS.
Sau khi mục tiêu được xác nhận mới khóa manifest và tiếp tục G0 sandbox theo plan.

Bằng chứng:
- `tmp/test-lab-spa-review-g0/f837c1d3d0d6.json`
- `tmp/test-lab/f837c1d3d0d6/design-lock.json`, `cleanup.json`
- `tmp/test-lab-spa-review-g0/bb2ab3ed58f5.json`
- `tmp/test-lab/bb2ab3ed58f5/protected-source.json`, `runtime-baseline.json`,
  `local-config-candidates.json`, `cleanup.json`
