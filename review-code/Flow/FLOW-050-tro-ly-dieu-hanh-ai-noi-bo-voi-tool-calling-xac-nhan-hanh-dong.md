# [FLOW-050] Trợ lý Điều hành AI Nội bộ với Tool-Calling & Xác nhận Hành động

> **Tầng nghiệp vụ**: TẦNG 12: CƠ SỞ TRI THỨC RAG, CHATBOT CSKH & TRỢ LÝ AI NỘI BỘ  
> **Mã định danh**: FLOW-050; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-004 (Nhân viên/Quản lý đã đăng nhập) & FLOW-011 (Ví Credit AI).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản lý / Nhân viên nội bộ + AI Assistant Orchestrator

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/ai`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AssistantSession`, `AssistantMessage`, `AssistantPendingAction`, `AssistantAuditLog`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng mở `/ai`, tạo phiên trò chuyện (`POST /assistant/sessions`) và xem danh sách công cụ trợ lý được phép dùng (`GET /assistant/tools`).
2. Gửi yêu cầu bằng ngôn ngữ tự nhiên (`POST /assistant/chat`): ví dụ *"Kiểm tra doanh thu tuần này"* hoặc *"Tạo công việc mới cho bạn A"*.
3. `assistant.orchestrator.service.ts` phân tích ý định và gọi tool đọc dữ liệu an toàn (`tool-runtime.ts`).
4. Nếu là hành động làm thay đổi dữ liệu (ghi/sửa/xóa): hệ thống tạo `AssistantPendingAction` hiển thị tóm tắt để con người kiểm tra -> Bấm **Xác nhận** (`actions/confirm`) để thực thi hoặc **Hủy** (`actions/cancel`), mọi thao tác lưu `AssistantAuditLog`.

5. Với tạo công việc đã xác nhận, WriteExecuteService gọi WorkManagementService.createTask và truyền operationKey; kiểm tra quyền/đầu vào/binding và trạng thái pending action ở thời điểm confirm. Cùng giao dịch confirm còn ghi job ASSISTANT_WORK_EXECUTE vào durable outbox để phục hồi khi cần; handler kiểm tra lại ngữ cảnh và quyền actor. Tạo task dùng cùng cơ chế ownership, thông báo/sự kiện work và operationKey chống trùng khi retry. Xác nhận không tự chứng minh đã thực thi xong nếu chưa có executedAt/kết quả.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Câu lệnh ngôn ngữ tự nhiên, xác nhận hành động từ người dùng.
* **Đầu ra (Output)**: Kết quả phân tích hoặc thao tác nghiệp vụ được thực thi an toàn.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Áp dụng quyền hạn RBAC của chính người dùng đang chat; hành động ghi dữ liệu bắt buộc qua `AssistantPendingAction` confirm.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Tăng tốc độ tra cứu và điều hành tác vụ đa module

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/ai`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/assistant/status` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L60) |
| `GET /api/v1/assistant/tools` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L74) |
| `GET /api/v1/assistant/sessions` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L87) |
| `POST /api/v1/assistant/sessions` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L95) |
| `GET /api/v1/assistant/sessions/:id` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L117) |
| `DELETE /api/v1/assistant/sessions/:id` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L131) |
| `POST /api/v1/assistant/chat` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L139) |
| `POST /api/v1/assistant/actions/confirm` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L174) |
| `POST /api/v1/assistant/actions/cancel` | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L198) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-050](../Test-Design/flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [Mục lục Flow](./README.md) | [FLOW-051 →](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md)
