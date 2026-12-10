# [FLOW-070] AI hỗ trợ task, chính sách người dùng và ngân sách credit

> Cập nhật theo source ngày 01/12/2026. Kết quả hỗ trợ task là bản nháp để người dùng xem xét.

## 1. Điều kiện tiên quyết

FLOW-011 có credit; provider AI được cấu hình; chủ workspace bật chính sách và duyệt người sử dụng; công tắc `ai` bật. Với assist, actor có quyền sửa task trong FLOW-065.

## 2. Tác nhân tham gia

Chủ workspace, thành viên được cho phép, dịch vụ AI/credit.

## 3. Thành phần hệ thống liên quan

- [WorkAiService](../../apps/api/src/work-management/work-ai.service.ts), [panel AI và cài đặt](../../apps/web/src/components/work-management/work-ai-panel.tsx).
- Model: `WorkAiPolicy`, `WorkAiRequest`, `CreditWallet`, `CreditTransaction`.

## 4. Quy trình thực hiện

1. Chủ workspace cấu hình `enabled`, người được duyệt, ngân sách tháng của tổ chức và mỗi người; sửa có `expectedVersion`.
2. Thành viên gửi task, prompt và `requestId`. Service xác thực phạm vi task/dự án và giới hạn đầu vào trước khi gọi provider.
3. Khóa ngân sách theo workspace, kiểm tra tổng credit đã tính cộng phần đang giữ. Cùng request key/nội dung đã thành công được trả lại; key dùng cho nội dung khác hoặc còn chạy trả conflict.
4. Tạo `WorkAiRequest`, kiểm tra lại ACL/chính sách ngay trước gọi ngoài; chạy paid feature với reserve/commit/release trên ví của workspace.
5. Với assist, AI chỉ nhận dữ kiện task/checklist liên quan và trả JSON `summary`, checklist gợi ý, rủi ro; dữ liệu được validate. Không có tool thực thi hay tự thay đổi task/ACL từ lời nhắc.
6. Lưu kết quả và credit thực tính, kiểm tra lại quyền trước khi trả dữ liệu. Nếu lỗi, trạng thái request FAILED ghi số đã charge dựa trên ledger; không khẳng định mọi lỗi đều hoàn credit khi đã commit thành công.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: taskId, prompt, requestId; policy và phiên bản khi cấu hình.
- Ra: bản nháp có cấu trúc, requestId, credits, số liệu sử dụng; chưa tạo checklist/task tự động.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- Giới hạn code hiện tại: 3 yêu cầu RUNNING trong workspace, 5 yêu cầu/người/phút; vượt tần suất trả 429. Không bỏ qua ACL vì được duyệt ngân sách AI.
- Nội dung là dữ liệu không tin cậy; prompt không được ghi đè system, gọi link/tool hoặc tự phát minh trạng thái/người/hạn chót.
- Checklist: thiếu credit/provider; người chưa duyệt; vượt ngân sách; request lặp/key đổi nội dung; provider trả JSON sai; thu hồi quyền trong lúc gọi; giả lệnh trong mô tả task. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-011 ví; FLOW-071 kế hoạch AI có xác nhận; FLOW-074 nhận xét báo cáo AI; FLOW-075 giám sát. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/work-management`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/work-management/ai/policy` | [apps/api/src/work-management/work-ai.controller.ts](../../apps/api/src/work-management/work-ai.controller.ts#L35) |
| `PATCH /api/v1/work-management/ai/policy` | [apps/api/src/work-management/work-ai.controller.ts](../../apps/api/src/work-management/work-ai.controller.ts#L38) |
| `POST /api/v1/work-management/ai/assist` | [apps/api/src/work-management/work-ai.controller.ts](../../apps/api/src/work-management/work-ai.controller.ts#L41) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-070](../Test-Design/flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | [Mục lục Flow](./README.md) | [FLOW-071 →](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md)
