# [FLOW-071] Kế hoạch AI: sửa bản nháp, xác nhận và tạo chuỗi task

> Cập nhật theo source ngày 01/12/2026. Sinh kế hoạch và áp dụng kế hoạch là hai bước riêng.

## 1. Điều kiện tiên quyết

FLOW-057 có dự án đang hoạt động và actor có quyền tạo việc; FLOW-070 cho phép dùng AI cho mục đích PLAN.

## 2. Tác nhân tham gia

Người lập kế hoạch, AI soạn nháp, người xác nhận chính bản nháp của mình, outbox.

## 3. Thành phần hệ thống liên quan

- [WorkPlanService](../../apps/api/src/work-management/work-plan.service.ts), [panel kế hoạch](../../apps/web/src/components/work-management/work-plan-panel.tsx).
- Model: `WorkPlan`, `WorkTask`, `WorkTaskDependency`, `WorkOutbox`, `WorkAuditLog`.

## 4. Quy trình thực hiện

1. Nhập mục tiêu và requestId tại cài đặt dự án; AI đề xuất bản nháp. Service chuẩn hóa kế hoạch 1–20 bước và lưu bản DRAFT có hạn.
2. Người dùng đọc/sửa các bước, tiêu đề, nội dung, phụ trách, hạn và liên kết phụ thuộc; gửi `expectedVersion`. Kiểm tra ID bước duy nhất, phụ thuộc tồn tại và không có chu trình.
3. Bấm xác nhận; backend kiểm tra đúng user/workspace, phiên bản, trạng thái, hạn nháp và nhân sự đủ điều kiện.
4. Khóa xác nhận, ghi hash nội dung được duyệt, chuyển APPROVED và ghi job `WORK_PLAN` cùng audit. Kế hoạch đã APPLIED trả kết quả đã có khi xác nhận lại.
5. Handler kiểm tra hash phê duyệt, quyền actor/dự án hiện tại, tạo từng task theo operation key ổn định, ghi lại các task đã tạo rồi gắn phụ thuộc.
6. Thành công chuyển APPLIED; lỗi lưu FAILED. Thử lại dựa trên phê duyệt/nội dung hợp lệ và operation key để tránh tạo lại task đã có. Có thể còn task đã tạo trước khi một bước sau thất bại: không mô tả toàn bộ kế hoạch như một giao dịch nguyên tử duy nhất.
7. Hủy bằng API khi trạng thái/phiên bản cho phép; kế hoạch đang tạo việc có thể trả conflict, không cam kết hủy là rollback các task đã sinh.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: projectId, mục tiêu, requestId, bản nháp các bước, expectedVersion.
- Ra: kế hoạch có trạng thái/version/hash, task đã tạo và quan hệ phụ thuộc.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Không xác nhận nháp người khác, nháp hết hạn, phiên bản cũ, dự án lưu trữ hoặc phụ trách mất quyền. AI không tự xác nhận bản nháp.
- Checklist: sửa rồi xác nhận; hai lần confirm; hash thay đổi; bước phụ thuộc vòng; nhân sự bị thu hồi sau duyệt; lỗi giữa các bước và retry; cancel đua với worker. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-057 tạo việc; FLOW-065 trách nhiệm; FLOW-067 phụ thuộc; FLOW-070 ngân sách; FLOW-075 job. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/plans` | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L24) |
| `POST /api/v1/work-management/plans` | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L27) |
| `GET /api/v1/work-management/plans/:id` | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L30) |
| `PATCH /api/v1/work-management/plans/:id` | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L33) |
| `POST /api/v1/work-management/plans/:id/confirm` | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L40) |
| `POST /api/v1/work-management/plans/:id/cancel` | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L47) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-071](../Test-Design/flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | [Mục lục Flow](./README.md) | [FLOW-072 →](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md)
