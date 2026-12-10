# [FLOW-067] Tiếp nhận, vướng mắc, phụ thuộc và nghiệm thu công việc

> Cập nhật theo source ngày 01/12/2026. Kéo thả Kanban cũng đi qua kiểm tra vòng đời.

## 1. Điều kiện tiên quyết

FLOW-057 có task; FLOW-065 xác định chủ, phụ trách chính, reviewer và quyền. Dự án/task không bị lưu trữ.

## 2. Tác nhân tham gia

Chủ task, người phụ trách chính, người thực hiện, người duyệt.

## 3. Thành phần hệ thống liên quan

- [WorkLifecycleService](../../apps/api/src/work-management/work-lifecycle.service.ts), [DTO vòng đời](../../apps/api/src/work-management/dto/work-lifecycle.dto.ts).
- [Panel vòng đời](../../apps/web/src/components/work-management/work-task-lifecycle-panel.tsx).
- Model: `WorkTask`, `WorkTaskDependency`, `WorkTaskStatusHistory`, `WorkTaskReviewEvent`, `WorkAuditLog`.

## 4. Quy trình thực hiện

1. Chủ cấu hình tiêu chí hoàn thành, số phút ước tính, có bắt buộc hoàn thành checklist và có bắt buộc nhận việc. Bắt buộc nhận việc cần một phụ trách chính.
2. `ACCEPT` hoặc `DECLINE` do phụ trách chính thực hiện; từ chối phải có lý do. Trạng thái tiếp nhận là `NOT_REQUIRED`, `PENDING`, `ACCEPTED`, `DECLINED`.
3. Người có quyền sửa dùng `BLOCK`/`UNBLOCK`; đánh dấu vướng phải có nội dung. Vướng mắc không phải cột Kanban độc lập.
4. Chủ thiết lập `DEPENDENCIES`; kiểm tra quyền xem task phụ thuộc, cấm tự phụ thuộc và chu trình. Snapshot ẩn danh tính/nội dung task phụ thuộc không có quyền xem.
5. Khi chuyển sang `IN_PROGRESS`, `PENDING_REVIEW`, `DONE`: chặn nếu chưa nhận/bị từ chối, đang vướng hoặc task phụ thuộc chưa hoàn thành. Khi vào chờ duyệt/hoàn thành, kiểm tra checklist nếu bắt buộc.
6. `SUBMIT_REVIEW` chỉ từ `IN_PROGRESS`/`NEEDS_FIX`; `APPROVE` và `REQUEST_FIX` chỉ từ `PENDING_REVIEW`. Duyệt xong vào `DONE`, tiến độ 100%; yêu cầu sửa vào `NEEDS_FIX`, tăng số lần sửa và lưu ghi chú.
7. Kéo vào cột chờ duyệt/hoàn thành/cần sửa được chuyển thành thao tác vòng đời tương ứng theo trạng thái hiện tại. Mở lại task đã hoàn thành yêu cầu capability review; ghi history, review event, audit và thông báo trong giao dịch.

```mermaid
flowchart LR
  NEW[Mới] --> ACCEPT[Tiếp nhận nếu bắt buộc]
  ACCEPT --> CHECK[Kiểm tra vướng và phụ thuộc]
  CHECK --> DOING[Đang làm]
  DOING --> REVIEW[Chờ duyệt]
  REVIEW --> DONE[Hoàn thành]
  REVIEW --> FIX[Cần sửa]
  FIX --> REVIEW
```

## 5. Dữ liệu đầu vào và đầu ra

- Vào: action, `expectedVersion`, lý do, dependencies, tiêu chí; cột đích và ghi chú review.
- Ra: trạng thái/phiên bản mới, lịch sử chuyển trạng thái, review event và thông báo liên quan.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Advisory lock và kiểm tra phiên bản chống cập nhật chồng; conflict yêu cầu tải lại. Task/dự án lưu trữ hoặc cột ngoài dự án bị chặn.
- Checklist: từ chối không lý do; người không phải phụ trách nhận thay; vòng phụ thuộc; task phụ thuộc đã xóa; checklist chưa xong; kéo thả để vượt duyệt; hai người duyệt cùng lúc; DONE mở lại. Chưa chạy trong lần sửa tài liệu.

## 7. Luồng liên quan

FLOW-058 checklist/time; FLOW-069 automation; FLOW-074 báo cáo. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/tasks/:id/workflow` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L106) |
| `PATCH /api/v1/work-management/tasks/:id/workflow` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L111) |
| `POST /api/v1/work-management/tasks/:id/move` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L206) |
| `POST /api/v1/work-management/tasks/:id/submit-review` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L259) |
| `POST /api/v1/work-management/tasks/:id/approve` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L269) |
| `POST /api/v1/work-management/tasks/:id/request-fix` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L275) |
| `GET /api/v1/work-management/tasks/:id/status-history` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L285) |
| `GET /api/v1/work-management/tasks/:id/review-events` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L291) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-067](../Test-Design/flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [Mục lục Flow](./README.md) | [FLOW-068 →](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md)
