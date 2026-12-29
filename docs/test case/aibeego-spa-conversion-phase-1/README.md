# Chuyển đổi AiBeeGo chuyên Spa — tài liệu và trạng thái hiện hành

**Execution plan revision2 đã áp dụng theo yêu cầu sửa thứ tự.** G0 đang
IN_PROGRESS; **mục tiếp theo G0.3 legacy baseline**. SAFE01/02/05 đã PASS+cleanup PASS theo
run gốc. SAFE03/04/06 và FR06 chạy sau cờ rollout thật ởG2, vẫn chưa chạy.
G0-PLAN-001 đã được xử lý ở cấp kế hoạch, chưa triển khai tính năng hoặc nhận
PASS cho test tương lai. MarketingAutoAZ đã duyệt và vùng App Review giữ nguyên.

## Đọc theo thứ tự

1. [Kế hoạch thực thi hiện hành](G0-EXECUTION-PLAN.md) và [schedule JSON](EXECUTION-SCHEDULE-R2.json).
2. [Tiến độ](G0-PROGRESS.json), [kết quả case riêng](G0-CASE-RESULTS.json).
3. [Phạm vi/contract](SCOPE-AND-PLAN.md), [Test Design](TEST-DESIGN.md), [dữ liệu/setup/cleanup](TEST-DATA.md).
4. [40 Test Case SP1](TEST-CASES.md), [Test Design Facebook](FACEBOOK-TEST-DESIGN.md), [18 Test Case Facebook](FACEBOOK-TEST-CASES.md).
5. [Vùng bảo vệ review](FACEBOOK-REVIEW-PROTECTION.md) và [manifest MarketingAutoAZ](APP-REVIEW-TARGET.json).
6. [Đối chiếu source](SOURCE-REVIEW.md), [tái dùng adapter](REUSE-MATRIX.md).

G0 BASELINE_READY chỉ cho phép bước triển khai LP opt-in trong sandbox; không
phải nghiệm thu đầy đủ40SP1/18FR hoặc production. Case chưa chạy/deferred/live
chưa có quyền giữ trạng thái riêng. Mỗi mục test và cleanup đều PASS mới chuyển
mục phụ thuộc; lỗi dừng đúng mục. Không ghi/restore DB website.

## Lịch sử và bằng chứng

- [Kế hoạch/trạng thái trước revision2](history/execution-plan-before-revision-2/G0-EXECUTION-PLAN.md).
- [Điểm dừng SAFE03 ở revision1](G0-STOP-SAFE03.md).
- [Lượt chuẩn bị ban đầu](G0-RESULTS.md); [xác nhận domain và preflight](G0-MARKETINGAUTOAZ-UPDATE.md).
- [Báo cáo sửa kế hoạch revision2](PLAN-REVISION-2-RESULT.md).

Test Lab của các lượt đã chạy: http://127.0.0.1:4386. Lượt sửa kế hoạch này chỉ
cập nhật tài liệu/trạng thái, không chạy thêm test nghiệp vụ hoặc deploy.
Các file TEST-CASES.* là thiết kế khóa, kết quả thực thi đọc riêng; snapshot
hoặc kiểm tra cấu trúc tài liệu không được tính thành test chức năng PASS.

SAFE05: xem [SAFE05-RESULT.md](SAFE05-RESULT.md), bao gồm lịch sử FAILED do setup
và lượt PASS sau sửa adapter đúng prerequisite, không đổi expected.
