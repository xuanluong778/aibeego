# [FLOW-049] Vận hành Hộp thư Hợp nhất, Tự động Trả lời RAG & Bàn giao Tư vấn viên (Human Handoff)

> **Tầng nghiệp vụ**: TẦNG 12: CƠ SỞ TRI THỨC RAG, CHATBOT CSKH & TRỢ LÝ AI NỘI BỘ  
> **Mã định danh**: FLOW-049; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-048 (Chatbot đã gắn kênh và kích hoạt).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Khách hàng nhắn tin + Chatbot AI + Nhân viên trực Inbox

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/chatbot-cskh`, `/messages`, `/messaging`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `ChatbotConversation`, `ChatbotMessage`, `ChatbotLead`, `ChatbotUsage`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khách nhắn tin từ Messenger, Zalo OA, hoặc Widget Chat Website -> Webhook đưa hội thoại vào `ChatbotConversation` và `ChatbotMessage`.
2. Nếu đang ở chế độ AI: hệ thống truy xuất `RagKbChunk` liên quan nhất (grounding), gọi LLM trả lời tự nhiên và ghi nhận chi phí vào `ChatbotUsage`.
3. Khi khách cung cấp SĐT/tên trong hội thoại: Bot trích xuất tạo `ChatbotLead` và đẩy sang CRM (FLOW-028).
4. Nhân viên CSKH theo dõi tại Hộp thư tập trung (`inbox`, `unread-summary` qua Socket.IO). Khi cần can thiệp trực tiếp: bấm **Tiếp quản** (`POST /chatbot-cskh/inbox/:id/takeover`) -> Bot tạm dừng, nhân viên chat trực tiếp qua `POST /chatbot-cskh/inbox/:id/reply`.

5. Hộp thư header còn chứa thông báo/lời mời công việc FLOW-066; WORK_ONLY sử dụng nhánh công việc. Tin CSKH, broadcast campaign và Work inbox có dữ liệu/quyền riêng, không gộp đồng nhất.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Tin nhắn khách hàng / Phản hồi trực tiếp từ nhân viên.
* **Đầu ra (Output)**: Hội thoại giải đáp 24/7, Lead tự động thu về CRM, chuyển giao mượt mà cho người thật.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Tách rõ trạng thái Bot vs Takeover để AI không trả lời đè lên nhân viên đang chat.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-028 (Lead mới vào CRM)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/chatbot-cskh`, `/messages`, `/messaging`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `OPTIONS /api/v1/chatbot-cskh/public/config` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L26) |
| `OPTIONS /api/v1/chatbot-cskh/public/message` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L27) |
| `OPTIONS /api/v1/chatbot-cskh/public/lead` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L28) |
| `GET /api/v1/chatbot-cskh/public/config` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L35) |
| `POST /api/v1/chatbot-cskh/public/message` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L47) |
| `POST /api/v1/chatbot-cskh/public/lead` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L60) |
| `GET /api/v1/chatbot-cskh/inbox/channel-options` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L162) |
| `GET /api/v1/chatbot-cskh/inbox` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L173) |
| `GET /api/v1/chatbot-cskh/inbox/unread-summary` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L196) |
| `GET /api/v1/chatbot-cskh/inbox/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L211) |
| `POST /api/v1/chatbot-cskh/inbox/:id/read` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L216) |
| `POST /api/v1/chatbot-cskh/inbox/:id/takeover` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L221) |
| `POST /api/v1/chatbot-cskh/inbox/:id/reply` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L230) |
| `GET /api/v1/chatbot-cskh/leads` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L239) |
| `GET /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L25) |
| `POST /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L35) |
| `POST /api/v1/messaging/webhooks/zalo` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L51) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/messaging-webhook.ts](../../apps/worker/src/processors/messaging-webhook.ts)
- [apps/api/src/events/events.gateway.ts](../../apps/api/src/events/events.gateway.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-049](../Test-Design/flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [Mục lục Flow](./README.md) | [FLOW-050 →](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md)
