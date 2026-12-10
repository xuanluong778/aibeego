# [FLOW-074] Báo cáo công việc theo kỳ, nhận xét AI và lịch gửi từng người

> Cập nhật theo source ngày 01/12/2026. Số liệu xác định từ code; nhận xét AI dựa trên dữ kiện kiểm chứng.

## 1. Điều kiện tiên quyết

FLOW-064 có workspace; FLOW-065/066 có phạm vi dữ liệu được xem. Công tắc reports cho phép; nếu tạo nhận xét AI phải qua chính sách/credit FLOW-070.

## 2. Tác nhân tham gia

Người đọc/tạo báo cáo, chủ workspace cấu hình lịch, người nhận và scheduler.

## 3. Thành phần hệ thống liên quan

- [WorkReportService](../../apps/api/src/work-management/work-report.service.ts), [xử lý múi giờ](../../apps/api/src/work-management/work-report-time.ts).
- [Panel báo cáo](../../apps/web/src/components/work-management/work-report-panel.tsx), [giao diện insights](../../apps/web/src/app/%28app%29/work-management/insights-ui.tsx).
- Model: `WorkReport`, `WorkReportSchedule`, `WorkAiRequest`, `WorkNotification`, `WorkOutbox`.

## 4. Quy trình thực hiện

1. Chọn kỳ DAY/WEEK, múi giờ và dự án nếu cần. API facts tính số tổng/mở/xong, hoàn thành trong kỳ, quá hạn, vướng, chờ nhận, chờ duyệt, chưa phân công.
2. Quét đủ các trang task được xem; loại task/dự án lưu trữ và mẫu khỏi số liệu. Đếm trạng thái tại thời điểm chụp; riêng hoàn thành trong kỳ căn cứ `completedAt` và biên ngày theo múi giờ.
3. Dữ kiện gồm tối đa 12 ví dụ kiểm chứng có deep link; giới hạn ví dụ không cắt tổng số đếm. Gửi requestId để tạo/lấy lại báo cáo đúng kỳ, lưu snapshot và digest phạm vi.
4. AI tạo nhận xét theo hợp đồng dữ liệu và liên kết kiểm chứng, không thay phép đếm hoặc đánh giá phẩm chất/kỷ luật nhân viên. Theo dõi GENERATING, READY, FAILED, RESTRICTED.
   Khi phạm vi không có task, service trả nội dung trống xác định trước với 0 credit, không gọi AI.
5. Khi mở lại, service kiểm tra phạm vi hiện tại; thay đổi phạm vi có thể khiến báo cáo RESTRICTED và yêu cầu tạo lại.
6. Chủ workspace lập lịch DAY/WEEK, ngày gửi, giờ, múi giờ, quiet hours, danh sách người nhận; mỗi người phải còn hoạt động. Lịch tối đa 10, mỗi lịch tối đa 20 người nhận.
7. Job tạo báo cáo theo **phạm vi riêng của từng người nhận**, kiểm tra lại lịch/version và quyền rồi gửi thông báo trong ứng dụng, chuyển DELIVERED. Giờ yên lặng có nhánh defer; không mô tả đây là gửi email ra ngoài.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: kỳ, timezone, projectId, requestId; cấu hình lịch và expectedVersion.
- Ra: facts, ví dụ, nhận xét, snapshot, trạng thái báo cáo, lịch và thông báo cá nhân.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Quiet hours có thể qua nửa đêm; giờ địa phương không tồn tại bị từ chối. Request key dùng lại cho kỳ khác trả conflict; report không được chuyển quyền rộng hơn bằng link.
- Checklist: DAY/WEEK qua biên tháng, timezone/DST; >500 task; ví dụ bị cắt nhưng tổng đủ; người nhận VIEW; thu hồi ACL sau tạo; lịch bị tắt trước gửi; job retry không gửi trùng; AI lỗi/thiếu credit. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-066 dashboard/export tức thời; FLOW-070 AI; FLOW-075 jobs; FLOW-061 tổng quan toàn app. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management/dashboard`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/reports` | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L46) |
| `GET /api/v1/work-management/reports/facts` | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L49) |
| `GET /api/v1/work-management/reports/schedules` | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L56) |
| `POST /api/v1/work-management/reports/schedules` | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L59) |
| `POST /api/v1/work-management/reports` | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L62) |
| `GET /api/v1/work-management/reports/:id` | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L70) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-scheduler.service.ts](../../apps/api/src/work-management/work-scheduler.service.ts)
- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-074](../Test-Design/flows/TD-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [Mục lục Flow](./README.md) | [FLOW-075 →](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md)
