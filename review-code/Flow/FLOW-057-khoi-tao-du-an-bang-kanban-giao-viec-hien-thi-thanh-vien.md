# [FLOW-057] Khởi tạo Dự án, Bảng Kanban, Giao việc & Hiển thị Thành viên (`WorkProject` / `WorkTask`)

> **Tầng nghiệp vụ**: TẦNG 14: QUẢN TRỊ NHÂN SỰ (HRM), CA KÍP, CHẤM CÔNG & CÔNG VIỆC  
> **Mã định danh**: FLOW-057; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

- FLOW-004 đăng nhập; FLOW-010 workspace được phép dùng công việc; FLOW-064 nếu truy cập workspace được mời.
- Có Employee trong workspace cho các thao tác giao nhân viên; chủ có thể xem/tạo dự án theo quyền mà không coi hoàn tất toàn bộ HRM FLOW-054 là bắt buộc cho mọi thao tác.

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Trưởng dự án / Quản lý / Nhân viên

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

- **UI**: `/work-management`; lịch/Việc của tôi/dashboard tách sang FLOW-066.
- [WorkManagementService](../../apps/api/src/work-management/work-management.service.ts), [controller](../../apps/api/src/work-management/work-management.controller.ts), [modal task](../../apps/web/src/components/work-management/work-task-detail-modal.tsx), [cài đặt dự án](../../apps/web/src/components/work-management/work-project-settings-dialog.tsx).
- **Model**: WorkProject, WorkBoardColumn, WorkTask, WorkTaskAssignee, WorkTaskWatcher; WorkTaskAccess/WorkProjectAccess ở FLOW-065.
- **API đầy đủ**: mục 8, gồm task-pages và thao tác tài liệu dự án.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Chọn workspace/dự án; xem cả dự án được phép và bật includeArchived khi cần. Mở đúng task bằng link workspaceId/projectId/taskId.
2. Tạo dự án với tên/mô tả, cấu trúc cột; bổ sung tài liệu dạng dữ liệu được service chấp nhận. Cài đặt dự án cho phép sửa tên, mô tả, customFieldDefs và lưu trữ/khôi phục theo quyền chủ.
3. Tạo task: tiêu đề, mô tả, priority/labels, trường tùy chỉnh, ngày bắt đầu/hạn, assigneeIds/watcherIds, tiến độ/ước tính theo DTO. Kiểm tra nhân viên, cột và dữ liệu cùng workspace.
4. Xem bảng, lọc/tìm kiếm theo các điều kiện UI/API; đọc task-pages khi phân trang. Avatar/danh sách thành viên là hiển thị quan hệ thực, không thay kiểm tra quyền ở backend.
5. Sửa task kèm expectedVersion theo DTO; kéo thả thông qua FLOW-067, không ghi columnId trực tiếp để vượt điều kiện nhận việc/nghiệm thu.
6. Copy/archive/unarchive/delete là các thao tác riêng có quyền. Bản sao và task mới phát thông báo/sự kiện theo service; xóa là nhánh dữ liệu deletedAt, không mô tả như xóa vật lý toàn bộ lịch sử.
7. Trách nhiệm/chia sẻ: FLOW-065; checklist/comment/file/time: FLOW-058; mẫu/lặp: FLOW-068; các panel automation/AI/plan/assignment/integration/operations: FLOW-069–075.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thông tin dự án, cột Kanban, nội dung công việc và danh sách thành viên.
* **Đầu ra (Output)**: Bảng công việc trực quan, thông báo giao việc tự động gửi tới thành viên.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

Kiểm tra TenantGuard, WorkContextGuard, permissions và capability theo nội dung; MANUAL NONE không được vượt bằng quyền dự án. Xung đột version tải lại dữ liệu. Task/dự án lưu trữ chặn các thao tác thực thi tương ứng; kiểm tra service từng action thay vì suy mọi action đều giống nhau.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

FLOW-058, FLOW-065–075; mô hình phụ thuộc là nhiều nhánh dùng chung dự án/task, không phải chuỗi bắt buộc đi hết các panel.

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/projects` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L123) |
| `GET /api/v1/work-management/projects/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L133) |
| `POST /api/v1/work-management/projects` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L139) |
| `PATCH /api/v1/work-management/projects/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L145) |
| `GET /api/v1/work-management/projects/:id/documents` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L155) |
| `POST /api/v1/work-management/projects/:id/documents` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L161) |
| `GET /api/v1/work-management/tasks` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L172) |
| `GET /api/v1/work-management/tasks/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L178) |
| `GET /api/v1/work-management/task-pages` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L184) |
| `POST /api/v1/work-management/tasks` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L190) |
| `PATCH /api/v1/work-management/tasks/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L196) |
| `POST /api/v1/work-management/tasks/:id/copy` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L212) |
| `POST /api/v1/work-management/tasks/:id/archive` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L218) |
| `POST /api/v1/work-management/tasks/:id/unarchive` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L224) |
| `DELETE /api/v1/work-management/tasks/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L230) |
| `PATCH /api/v1/work-management/columns/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L401) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-057](../Test-Design/flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [Mục lục Flow](./README.md) | [FLOW-058 →](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md)
