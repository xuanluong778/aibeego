# [FLOW-058] Thực thi Checklist Giao riêng Theo Hạng mục, Log Thời gian & Duyệt Hoàn thành Task

> **Tầng nghiệp vụ**: TẦNG 14: QUẢN TRỊ NHÂN SỰ (HRM), CA KÍP, CHẤM CÔNG & CÔNG VIỆC  
> **Mã định danh**: FLOW-058; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-057 (Đã có Thẻ công việc `WorkTask`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người thực hiện hạng mục + Người giao việc / Người duyệt

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

- [WorkManagementService](../../apps/api/src/work-management/work-management.service.ts), [WorkCollabService](../../apps/api/src/work-management/work-collab.service.ts).
- [Checklist row](../../apps/web/src/components/work-management/work-checklist-item-row.tsx), [modal task](../../apps/web/src/components/work-management/work-task-detail-modal.tsx), [helper chi tiết](../../apps/web/src/lib/work-task-detail.ts).
- Model: WorkChecklistItem, WorkTimeLog, WorkTaskComment, WorkAttachment. Trạng thái/review nằm trong FLOW-067.
- API mục 8: phân biệt `/comments/:id`, `/files/:id` với các route tạo/list dưới `/tasks/:id/...`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Chủ task quản lý cấu trúc checklist: thêm nhiều dòng, sửa tên/ngày/người nhận hoặc xóa/chuyển thành thẻ mới theo UI. Ngày dueDate không trước startDate; nhân viên nhận hạng mục phải thuộc workspace.
2. Người nhận checklist có quan hệ liên quan để task hiển thị, service bổ sung watcher/thông báo theo điều kiện. Chia sẻ/giao việc cho tài khoản ngoài hoặc chưa nhận lời mời còn qua FLOW-064; không coi thông báo là quyền truy cập vô điều kiện.
3. Tick hạng mục dùng endpoint PATCH riêng và expectedVersion theo DTO, kiểm tra toggleChecklist; thay đổi cấu trúc cần manageChecklist của chủ. VIEW/watcher không tự có quyền tick.
4. Người có quyền phù hợp thêm/sửa/xóa comment theo service; comment có thể cập nhật nội dung/phản hồi theo DTO. Tải file qua upload policy, liệt kê và tải xuống qua endpoint có ACL; xóa file yêu cầu capability riêng.
5. Ghi thời gian qua start/pause/stop hoặc manual, xem time-logs. Backend kiểm tra trạng thái log/thời gian/quyền; không cộng hai lần khi thao tác đồng thời hoặc retry.
6. Gửi duyệt/phê duyệt/yêu cầu sửa, kiểm tra phụ thuộc/vướng/nhận việc và history/review events theo FLOW-067. Xem inbox/dashboard/export ở FLOW-066.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Cập nhật checklist (title, `isDone`, `assigneeId`, `startDate`, `dueDate`), log thời gian, tệp, lệnh review.
* **Đầu ra (Output)**: Hạng mục & thẻ công việc được hoàn thành, dữ liệu hiệu suất nhân viên (`employees/:employeeId/stats`, `reports/export`) được tính chính xác.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

- Không dùng endpoint PATCH task tổng quát hoặc kéo thả để vượt quyền checklist/review; kiểm tra lại ACL, expectedVersion và trạng thái task.
- Download/xóa file phải có quyền thực tế, không chỉ biết URL/ID. Kiểm tra comment của người khác, upload bị từ chối, thời gian chồng lấn và membership bị thu hồi.
- Các kịch bản trên là checklist đọc code; chưa chạy API/E2E trong lần cập nhật tài liệu.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

FLOW-067 nghiệm thu; FLOW-066 thống kê/time export; FLOW-074 báo cáo công việc; FLOW-061 tổng quan.

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Điểm vào**: API, hạ tầng hoặc kiểm soát dùng chung; không có trang độc lập được ánh xạ.

| Method / URL | Khai báo trong source |
| --- | --- |
| `PATCH /api/v1/work-management/tasks/:id/checklist/:itemId` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L248) |
| `GET /api/v1/work-management/tasks/:id/comments` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L299) |
| `POST /api/v1/work-management/tasks/:id/comments` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L305) |
| `PATCH /api/v1/work-management/comments/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L315) |
| `DELETE /api/v1/work-management/comments/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L325) |
| `GET /api/v1/work-management/tasks/:id/files` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L333) |
| `POST /api/v1/work-management/tasks/:id/files` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L339) |
| `GET /api/v1/work-management/files/:id/download` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L354) |
| `DELETE /api/v1/work-management/files/:id` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L369) |
| `GET /api/v1/work-management/tasks/:id/time-logs` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L463) |
| `POST /api/v1/work-management/tasks/:id/time/start` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L469) |
| `POST /api/v1/work-management/tasks/:id/time/pause` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L475) |
| `POST /api/v1/work-management/tasks/:id/time/stop` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L481) |
| `POST /api/v1/work-management/tasks/:id/time/manual` | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L487) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-058](../Test-Design/flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [Mục lục Flow](./README.md) | [FLOW-059 →](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md)
