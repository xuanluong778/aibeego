# [FLOW-075] Vận hành workspace, outbox bền vững, công tắc và phục hồi chủ

> Cập nhật theo source ngày 01/12/2026. Công cụ này dành cho chủ workspace, khác Platform Admin FLOW-062.

## 1. Điều kiện tiên quyết

Workspace đang hoạt động; người quản trị `FULL` là `OWNER`/`SUPER_ADMIN` đúng tổ chức theo `requireWorkAdmin`. Đã có schema các bảng work mới và API khởi động scheduler.

## 2. Tác nhân tham gia

Chủ workspace, scheduler trong API, handler công việc và người nhận bàn giao nội dung mất chủ.

## 3. Thành phần hệ thống liên quan

- [WorkOperationsService](../../apps/api/src/work-management/work-operations.service.ts), [WorkOutboxService](../../apps/api/src/work-management/work-outbox.service.ts), [WorkSchedulerService](../../apps/api/src/work-management/work-scheduler.service.ts), [feature flags](../../apps/api/src/work-management/work-feature-flags.ts).
- [Panel vận hành](../../apps/web/src/components/work-management/work-operations-panel.tsx).
- Model: `WorkWorkspaceSettings`, `WorkOutbox`, `WorkScheduleLease`, `WorkAuditLog`, `WorkTask`, `WorkProject`.

## 4. Quy trình thực hiện

1. Mở cài đặt dự án → vận hành workspace: xem trạng thái job, sử dụng AI, nội dung mất chủ và công tắc.
2. Bật/tắt `ai`, `automation`, `recurring`, `integrations`, `autoAssignment`, `reports` bằng expectedVersion và lý do. Đây là cờ workspace; policy AI và policy phân công vẫn là điều kiện riêng.
3. Sự kiện nghiệp vụ ghi vào outbox trong giao dịch thay đổi dữ liệu. Handler được đăng ký theo kind; scheduler nằm **trong tiến trình API**, không phải chỉ trong BullMQ worker chung.
4. Scheduler tick mỗi 30 giây, chạy outbox và các bucket quét: insights 15 phút, assignment 5 phút, integrations 2 phút, reports 15 phút. Lease/lock bảo vệ nhiều instance và retry.
5. Claim dùng `FOR UPDATE SKIP LOCKED`, lock token, hạn khóa và tối đa 5 attempts. Lỗi tạm thời backoff; lỗi quyền/trạng thái vĩnh viễn có nhánh CANCELLED; hết lượt FAILED. Job đã ghi không mất chỉ vì tiến trình khởi động lại.
6. Chủ xem job theo trạng thái/cursor, chỉ retry FAILED/CANCELLED trong workspace, phải có lý do; lần retry đưa về PENDING, reset attempts và vẫn kiểm tra quyền khi handler chạy.
7. Xem task/dự án mất chủ; chọn chủ mới có quyền ghi, cung cấp lý do và version task hoặc expectedUpdatedAt dự án. Service chỉ phục hồi nếu chủ cũ không còn khả dụng, thu hồi lời mời cũ và ghi audit.
8. Xuất CSV task phục vụ vận hành theo phạm vi được phép. Không xuất payload nhạy cảm của job như nội dung tự do không kiểm soát.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: cờ, phiên bản, lý do 10–1000 ký tự, job ID, chủ mới, token phiên bản dữ liệu.
- Ra: settings/job, bàn giao chủ, CSV và dấu vết audit.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Không dùng trang vận hành để chiếm nội dung còn chủ hoạt động; không retry job của tenant khác hoặc PROCESSING. Khôi phục chủ khác với khôi phục membership ở FLOW-064.
- Công tắc là chốt kiểm soát tại các điểm code sử dụng; không cam kết bật/tắt sẽ hoàn tác tác vụ đã hoàn tất hoặc hủy cuộc gọi ngoài đang diễn ra.
- Checklist: hai scheduler; crash sau claim/trước ack; khóa hết hạn; đủ 5 lượt; retry lặp; flag đổi trong lúc chạy; owner còn hoạt động; phục hồi version cũ; dữ liệu export bị giới hạn ACL. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-002 migrations; FLOW-068–074 handlers; FLOW-062 quản trị toàn sàn; FLOW-066 inbox. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/operations` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L48) |
| `PATCH /api/v1/work-management/operations/flags` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L51) |
| `GET /api/v1/work-management/operations/jobs` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L54) |
| `POST /api/v1/work-management/operations/jobs/:id/retry` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L57) |
| `GET /api/v1/work-management/operations/orphans` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L64) |
| `POST /api/v1/work-management/operations/tasks/:id/recover-owner` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L67) |
| `POST /api/v1/work-management/operations/projects/:id/recover-owner` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L74) |
| `GET /api/v1/work-management/operations/export` | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L81) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/work-management/work-scheduler.service.ts](../../apps/api/src/work-management/work-scheduler.service.ts)
- [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-075](../Test-Design/flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [Mục lục Flow](./README.md) | [FLOW-076 →](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md)
