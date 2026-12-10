# [FLOW-066] Việc của tôi, lịch, dashboard và hộp thư nhiều workspace

> Cập nhật theo source ngày 01/12/2026. Số liệu và link phải giữ đúng ngữ cảnh workspace.

## 1. Điều kiện tiên quyết

FLOW-004 đăng nhập; FLOW-057 có task hoặc FLOW-064 có lời mời/workspace. Tài khoản chưa gắn nhân viên có thể nhận kết quả trống/cảnh báo theo service.

## 2. Tác nhân tham gia

Người thực hiện, người giao, người quản lý, cộng tác viên nhiều công ty.

## 3. Thành phần hệ thống liên quan

- [WorkInsightsService](../../apps/api/src/work-management/work-insights.service.ts), [WorkInboxService](../../apps/api/src/work-management/work-inbox.service.ts), [lọc quyền thông báo](../../apps/api/src/work-management/work-notification-access.ts).
- [Hook inbox](../../apps/web/src/hooks/use-work-inbox.ts), [header tin nhắn](../../apps/web/src/components/layout/messages-header-icon.tsx), [ngữ cảnh/link task](../../apps/web/src/lib/work-context.ts).
- Model: `WorkNotification`, `WorkTask`, `WorkTimeLog`, `WorkAuditLog`.

## 4. Quy trình thực hiện

1. Xem trong workspace qua `/work-management/my-work`, hoặc gộp các workspace được phép qua `/work-workspaces/my-work` và `/work-workspaces/projects`.
2. Phân nhóm `today`, `upcoming`, `overdue`, `inProgress`, `pendingReview`, `done`, `assignedByMe`; ngày nghiệp vụ của My Work dùng `WORK_TZ`. Các nhóm có thể giao nhau, không cộng tổng nhóm thành số task duy nhất.
3. Trang Việc của tôi dẫn đến task bằng link chứa `workspaceId`, `projectId`, `taskId`; lịch và dashboard dùng API riêng, có bộ lọc và phạm vi truy cập.
4. Header tải inbox nhiều workspace: ưu tiên chưa đọc, có cursor/limit và bộ lọc tổ chức; `unreadCount` gồm thông báo nhìn thấy được và lời mời còn chờ. WORK_ONLY dùng nhánh công việc trên header.
5. Mở thông báo đánh dấu đọc, điều hướng đúng task hoặc báo cáo. Backend lọc lại ACL, membership và gói; thông báo cũ không tạo quyền truy cập mới.
6. Xem thống kê nhân viên, lịch sử/audit và xuất báo cáo CSV từ insights. Scheduler quét nhắc hạn/quá hạn và tạo sự kiện theo quy tắc chống trùng của service.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: workspace, filter nhân viên/dự án/ngày, cursor, ID thông báo.
- Ra: nhóm việc, số lượng, lịch, KPI, CSV, hộp thư và deep link; không lấy giới hạn một trang DB làm tổng số.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- API gộp bỏ qua workspace không còn được phép xem; cursor sai hoặc limit ngoài 1–100 bị từ chối.
- Checklist: nhiều workspace có tên dự án giống nhau; link mở đúng workspace; qua nửa đêm Việt Nam; hơn 500 task và hơn 100 thông báo; thu hồi quyền sau khi nhận thông báo; đánh dấu đọc thông báo của người khác; counts và export nhất quán. Chưa chạy trong đợt sửa tài liệu này.

## 7. Luồng liên quan

FLOW-064 lời mời; FLOW-065 quyền; FLOW-067 trạng thái; FLOW-074 báo cáo theo kỳ. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/messages`, `/work-management/calendar`, `/work-management/dashboard`, `/work-management/my`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/notifications` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L377) |
| `POST /api/v1/work-management/notifications/:id/read` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L387) |
| `POST /api/v1/work-management/notifications/read-all` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L393) |
| `GET /api/v1/work-management/my-work` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L413) |
| `GET /api/v1/work-management/calendar` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L421) |
| `GET /api/v1/work-management/dashboard` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L429) |
| `GET /api/v1/work-management/employees/:employeeId/stats` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L436) |
| `GET /api/v1/work-management/export-report` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L444) |
| `GET /api/v1/work-management/reports/export` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L445) |
| `GET /api/v1/work-management/audit-logs` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L498) |
| `GET /api/v1/work-workspaces/projects` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L44) |
| `GET /api/v1/work-workspaces/my-work` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L67) |
| `GET /api/v1/work-workspaces/inbox` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L106) |
| `PATCH /api/v1/work-workspaces/inbox/:id/read` | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L118) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/events/events.gateway.ts](../../apps/api/src/events/events.gateway.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-066](../Test-Design/flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-065](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | [Mục lục Flow](./README.md) | [FLOW-067 →](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md)
