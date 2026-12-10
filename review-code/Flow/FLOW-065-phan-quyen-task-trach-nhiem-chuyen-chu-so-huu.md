# [FLOW-065] Quyền task/dự án, người phụ trách chính, người duyệt và chuyển chủ

> Cập nhật theo source ngày 01/12/2026. Quyền được tính theo từng thao tác và nội dung.

## 1. Điều kiện tiên quyết

FLOW-057 có nội dung; FLOW-064 có ngữ cảnh workspace hợp lệ. Người được cấp trách nhiệm phải còn hoạt động trong workspace.

## 2. Tác nhân tham gia

Chủ task/dự án, người thực hiện, người theo dõi, người duyệt và người được chia sẻ.

## 3. Thành phần hệ thống liên quan

- [work-access.ts](../../apps/api/src/work-management/work-access.ts), [phạm vi truy cập](../../apps/api/src/work-management/work-management.scope.ts), [WorkResponsibilityService](../../apps/api/src/work-management/work-responsibility.service.ts).
- [Điều khiển quyền trên task](../../apps/web/src/components/work-management/work-task-access-controls.tsx).
- Model: `WorkTaskAccess`, `WorkProjectAccess`, `WorkTask` (`ownerUserId`, `primaryAssigneeId`, `reviewerUserId`, `version`), `WorkAuditLog`.

## 4. Quy trình thực hiện

1. Tải nội dung, backend trả `capabilities` cho đọc, sửa, tick checklist, quản lý thành viên/checklist, xóa file, lưu trữ/xóa task, duyệt và quản lý ACL.
2. Chủ task cấp hoặc hạ quyền thủ công `NONE`/`VIEW`/`EDIT`; quyền xóa file là khả năng riêng, không suy ra chỉ từ `EDIT`.
3. Mức `MANUAL: NONE` chặn người không phải chủ dù có quan hệ assignee/watcher hoặc quyền dự án. Người theo dõi và VIEW không tự có quyền sửa/duyệt.
4. Chủ task cập nhật trách nhiệm kèm `expectedVersion`: phụ trách chính dùng **Employee ID**, người duyệt và chủ dùng **User ID**. Phụ trách chính được thêm vào assignees nếu cần và nhận thông báo.
5. Thay phụ trách chính khi có yêu cầu nhận việc sẽ đưa tiếp nhận về `PENDING`. Chuyển chủ cập nhật audit, thu hồi lời mời đang chờ do chủ cũ gửi theo điều kiện trong service và làm mới inbox.
6. API đọc có nhánh scope HRM cho người quản lý; nhánh ghi vẫn phải kiểm tra đúng capability. Vai trò quản lý không đồng nghĩa có mọi quyền chủ sở hữu.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: ACL theo User ID; trách nhiệm; phiên bản task.
- Ra: quyền thực tế của actor, chủ/phụ trách/người duyệt mới, audit và thông báo.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Sai `expectedVersion` trả conflict; tài khoản/nhân viên khác workspace hoặc bị thu hồi bị từ chối.
- Chỉ chủ task quản lý thành viên/checklist/ACL, lưu trữ/xóa; chủ hoặc reviewer được chỉ định mới duyệt khi có quyền đọc.
- Checklist: VIEW không sửa; EDIT không tự xóa file; watcher không sửa; NONE chặn quyền kế thừa; reviewer duyệt được nhưng không quản trị ACL; chuyển chủ và lời mời cũ; trách nhiệm ID sai loại/khác workspace. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-058 thực thi; FLOW-067 tiếp nhận và duyệt; FLOW-072 phân công; FLOW-075 phục hồi nội dung mất chủ. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `PATCH /api/v1/work-management/tasks/:id/responsibility` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L96) |
| `PATCH /api/v1/work-management/tasks/:id/access` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L238) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-065](../Test-Design/flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [Mục lục Flow](./README.md) | [FLOW-066 →](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md)
