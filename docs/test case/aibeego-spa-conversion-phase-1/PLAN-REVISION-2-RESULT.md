# Kết quả sửa thứ tự kiểm thử — execution revision2

## Đã sửa

Theo yêu cầu chủ dự án, dependency vòng G0-PLAN-001 được xử lý **ở cấp kế hoạch**:

1. G0: dữ liệu/quyền/public slug và baseline hiện có; hồi quy review sandbox
   không cần cờ Spa. Mục chạy tiếp **SP1-SAFE05**; SAFE01/02 giữ run đã PASS.
2. G1: sau BASELINE_READY mới triển khai cờ opt-in riêng LP trong sandbox.
3. G2: sau cờ thật mới chạy SAFE03/04/06, FR06, so đầy đủ trước/sau FR01-01/02,
   chạy lại review regression. Không dùng cờ giả để nhận coverage.
4. G3/G4: mẫu Spa, sửa đơn giản, Form→CRM, UAT/rollback và regression, từng mục
   test/cleanup PASS mới chuyển. Menu chung tiếp tục DEFERRED_SCOPE.

Các mốc BASELINE_READY/ROLLOUT_VERIFIED_SANDBOX không thay nghiệm thu đủ phạm vi
hoặc production. Phần config production/live chưa được kiểm vẫn NOT_RUN; không
suy từ Meta App Review đã duyệt rằng các bài test mới đã PASS.

## Đồng bộ tài liệu và giữ bằng chứng

- `G0-EXECUTION-PLAN.md` và `EXECUTION-PLAN-REVISION-2.md`: thứ tự hiện hành.
- `EXECUTION-SCHEDULE-R2.json`: mapping đủ40SP1+18FR theo stage và dependency.
- `SCOPE-AND-PLAN.md`, `TEST-DESIGN.md`, `FACEBOOK-TEST-DESIGN.md`,
  `FACEBOOK-REVIEW-PROTECTION.md` và README: điều kiện vào/ra theo stage.
- `G0-PROGRESS.json`: IN_PROGRESS, nextCase SAFE05, issue dependency đã resolved
  ở cấp plan; rollout và các test sau rollout vẫn chưa thực hiện.
- `G0-CASE-RESULTS.json`: giữ PASS/run/cleanup SAFE01/02; SAFE03 NOT_RUN và có
  lastPreconditionObservation/history trỏ bản BLOCKED_PRECONDITION revision1.

Bản trước sửa giữ ở `history/execution-plan-before-revision-2/`; báo cáo điểm
dừng và tất cả run cũ vẫn tồn tại. Không xóa FAILED/BLOCKED để tăng tỷ lệ PASS.

## Giới hạn và kiểm tra đối chiếu

Chỉ sửa tài liệu/trạng thái. Không chạy thêm test nghiệp vụ, không deploy,
không tạo cờ Spa, không sửa source/config/runtime App Review hoặc website.

Đã đối chiếu cấu trúc schedule, dependency không vòng, đủ58 ID; expected/input
trong4 file Test Case gốc và đoạn oracle P01–P07 giữ nguyên qua SHA256/text
comparison. Source ứng dụng và runtime được đọc so trước/sau. Đây là kiểm tra
tính nhất quán tài liệu, **không phải test chức năng PASS**.

Bằng chứng chỉnh tài liệu: `PLAN-REVISION-2-INTEGRITY.json` chứa digest/đối
chiếu; snapshot trước chỉnh ở `tmp/spa-review-g0/plan-revision-2-before.json`.
Mọi case mới lên lịch giữ NOT_RUN cho đến khi thực thi qua Test Lab. Lượt sửa
kế hoạch không nghiệm thu G0 và không tự chuyển sang triển khai tính năng.
