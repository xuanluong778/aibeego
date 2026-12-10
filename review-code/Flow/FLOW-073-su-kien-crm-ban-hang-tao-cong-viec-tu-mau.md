# [FLOW-073] Sự kiện CRM/bán hàng tạo công việc từ mẫu

> Cập nhật theo source ngày 01/12/2026. Chỉ ba loại sự kiện nguồn đang được hỗ trợ.

## 1. Điều kiện tiên quyết

FLOW-028/030 hoặc FLOW-035 phát sinh nghiệp vụ; workspace có quyền gói CRM/sales tương ứng; FLOW-068 có mẫu đang hoạt động; chủ workspace cấu hình kết nối.

## 2. Tác nhân tham gia

Chủ workspace, nhân viên tạo lead/thu tiền, scanner sự kiện và outbox.

## 3. Thành phần hệ thống liên quan

- [WorkIntegrationService](../../apps/api/src/work-management/work-integration.service.ts), [panel kết nối](../../apps/web/src/components/work-management/work-integration-panel.tsx).
- Model: `AuditLog`, `WorkIntegrationRule`, `WorkIntegrationRun`, `WorkTask`, `WorkOutbox`.

## 4. Quy trình thực hiện

1. Chọn trigger `LEAD_CREATED`, `LEAD_STATUS_CHANGED`, `SALES_PAYMENT_RECORDED`; cấu hình mẫu và bộ lọc trạng thái.
2. Xem các audit event gần đây; chọn một event chạy dry-run để xem khớp điều kiện và nguồn còn tồn tại. Preview không tạo task.
3. Lưu/bật quy tắc. Scanner đọc sự kiện theo cursor, tạo run QUEUED/SKIPPED và job trong giao dịch; không tự suy ra các trigger khác như đơn hủy/lịch hẹn.
4. Handler kiểm tra lại người cấu hình còn quyền, rule/gói/công tắc `integrations`, nguồn nghiệp vụ còn hợp lệ, trạng thái hiện tại khớp và mẫu chưa lưu trữ.
5. Sinh task từ mẫu bằng operation key của run, ghi APPLIED và nguồn liên kết. Replay/retry trả task đã có thay vì tạo trùng.
6. Chi tiết task xem nguồn qua `integrations/tasks/:id`; source chỉ được trả khi actor có quyền với nghiệp vụ nguồn. Mất quyền xem nguồn không tự cho phép đọc dữ liệu CRM/sales qua task.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: trigger, templateId, statuses, auditEventId và version quy tắc khi sửa.
- Ra: dry-run, rule/run, task nguồn mẫu và liên kết nghiệp vụ.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Giới hạn 20 kết nối; rule, audit event, source, template và task phải đúng tổ chức. Đơn CANCELLED/RETURNED hoặc nguồn mất hiệu lực bị kiểm tra lại trước thực thi.
- Checklist: lead mới/chuyển trạng thái/thanh toán; trạng thái đổi trước khi handler chạy; rule bị tắt; source bị xóa; replay audit; thu hồi quyền; gói nguồn hết hạn; task nhìn thấy nhưng source không được xem. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-028/030/035 phát nguồn; FLOW-068 tạo mẫu; FLOW-069 xử lý sự kiện task; FLOW-075 vận hành job. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/integrations` | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L47) |
| `GET /api/v1/work-management/integrations/events` | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L50) |
| `POST /api/v1/work-management/integrations` | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L53) |
| `POST /api/v1/work-management/integrations/dry-run` | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L56) |
| `GET /api/v1/work-management/integrations/tasks/:id` | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L59) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-scheduler.service.ts](../../apps/api/src/work-management/work-scheduler.service.ts)
- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-073](../Test-Design/flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [Mục lục Flow](./README.md) | [FLOW-074 →](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md)
