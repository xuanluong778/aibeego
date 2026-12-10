# [FLOW-069] Quy tắc tự động hóa công việc, dry-run và nhật ký áp dụng

> Cập nhật theo source ngày 01/12/2026. Đây là engine Work Management, tách với automation marketing FLOW-045.

## 1. Điều kiện tiên quyết

FLOW-057 có task/dự án; cấu hình bởi chủ workspace `FULL` với role `OWNER`/`SUPER_ADMIN` theo `requireWorkAdmin`; công tắc automation cho phép thực thi.

## 2. Tác nhân tham gia

Chủ workspace cấu hình, actor phát sự kiện, bộ xử lý outbox.

## 3. Thành phần hệ thống liên quan

- [WorkAutomationService](../../apps/api/src/work-management/work-automation.service.ts), [work-events.ts](../../apps/api/src/work-management/work-events.ts).
- [Panel quy tắc](../../apps/web/src/components/work-management/work-automation-panel.tsx).
- Model: `WorkAutomationRule`, `WorkAutomationRun`, `WorkOutbox`, `WorkAuditLog`.

## 4. Quy trình thực hiện

1. Chọn trigger trong danh sách code: `TASK_CREATED`, `TASK_MOVED`, `BLOCK`, `UNBLOCK`, `SUBMIT_REVIEW`, `APPROVE`, `REQUEST_FIX`, `OVERDUE`, `DEADLINE`.
2. Đặt bộ lọc dự án, mức ưu tiên, cột, tiêu đề chứa chuỗi, trạng thái vướng và cooldown. Chọn hành động `SET_PRIORITY` hoặc `NOTIFY_OWNER`; hiện không có hành động tùy ý xóa task/chạy mã.
3. Dry-run trên task có quyền xem, trả `matches`, danh sách actions và `mutated: false`.
4. Lưu quy tắc bật/tắt, có kiểm tra phiên bản khi sửa. Sự kiện task được ghi cùng giao dịch thay đổi nghiệp vụ nếu có rule phù hợp và công tắc bật.
5. Outbox đọc các rule hợp lệ tại thời điểm sự kiện, kiểm tra actor/quyền hiện hành và điều kiện/cooldown rồi áp dụng hoặc bỏ qua, lưu `WorkAutomationRun` và audit.
6. Khóa rule/event và khóa chống trùng bảo vệ retry; `depth` giới hạn chuỗi kích hoạt để tránh lặp tự động vô hạn.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: trigger, definition, enabled, expectedVersion; task cho dry-run.
- Ra: quy tắc, preview, thay đổi ưu tiên/thông báo và lịch sử lần chạy.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Tối đa 100 rule; mỗi rule 1–5 actions; cooldown và nội dung thông báo được giới hạn. Tài khoản cộng tác không được suy quyền quản trị engine từ EDIT task.
- Checklist: filter khớp/không khớp; dry-run không ghi task; cooldown; phát lại cùng event; rule sửa sau event; quyền actor bị thu hồi; tắt công tắc; hành động không hỗ trợ. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-067 phát trạng thái; FLOW-068 mẫu; FLOW-075 outbox và công tắc. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/automation` | [apps/api/src/work-management/work-automation.controller.ts](../../apps/api/src/work-management/work-automation.controller.ts#L34) |
| `POST /api/v1/work-management/automation` | [apps/api/src/work-management/work-automation.controller.ts](../../apps/api/src/work-management/work-automation.controller.ts#L37) |
| `POST /api/v1/work-management/automation/dry-run` | [apps/api/src/work-management/work-automation.controller.ts](../../apps/api/src/work-management/work-automation.controller.ts#L40) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-069](../Test-Design/flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | [Mục lục Flow](./README.md) | [FLOW-070 →](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md)
