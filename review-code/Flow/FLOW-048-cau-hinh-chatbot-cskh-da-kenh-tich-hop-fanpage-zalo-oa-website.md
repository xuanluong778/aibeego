# [FLOW-048] Cấu hình Chatbot CSKH Đa kênh & Tích hợp Fanpage / Zalo OA / Website

> **Tầng nghiệp vụ**: TẦNG 12: CƠ SỞ TRI THỨC RAG, CHATBOT CSKH & TRỢ LÝ AI NỘI BỘ  
> **Mã định danh**: FLOW-048; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-047 (Đã có Kho tri thức RAG) & FLOW-013/015 (Đã kết nối Fanpage/Zalo OA nếu bật kênh MXH).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản trị viên CSKH

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/chatbot-cskh`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `ChatbotBot`, `ChatbotKnowledgeSource`, `ChatbotChannel`, `ChatbotOrgSettings`, `ChatbotFacebookPage`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo/cấu hình Bot (`ChatbotBot`): tên bot, system prompt nhân cách, gợi ý prompt theo ngành (`POST /chatbot-cskh/suggest`), chọn Kho tri thức RAG liên kết (`ChatbotKnowledgeSource`).
2. Cấu hình chế độ thu lead tự động và chính sách trừ credit / giới hạn theo gói (`plan-billed-chat.ts`).
3. Gắn Bot vào các kênh thực tế: Trang Facebook Fanpage (`facebook/pages` + `sync-messaging`), Zalo OA (`zalo-oa/attach`), Website nhúng ngoài (lấy đoạn mã từ `GET /chatbot-cskh/bots/:id/embed`) hoặc nhúng trực tiếp vào Landing Page (FLOW-024).

4. Bot còn có kho knowledge riêng: nhập, sơ đồ, crawl và xóa theo API knowledge; cài đặt tổ chức và OpenAI status có endpoint riêng. Cấu hình bot không chứng minh kênh đã gửi/nhận hoạt động nếu chưa kiểm tra webhook và kết nối.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Prompt nhân cách bot, liên kết RAG KB, kênh hoạt động.
* **Đầu ra (Output)**: Bot CSKH kích hoạt và sẵn sàng tiếp nhận hội thoại khách hàng.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra trạng thái OpenAI (`GET /chatbot-cskh/openai/status`) và hạn mức credit/plan trước khi bật.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-049

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/chatbot-cskh`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/chatbot-cskh/options` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L51) |
| `POST /api/v1/chatbot-cskh/suggest` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L56) |
| `GET /api/v1/chatbot-cskh/overview` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L61) |
| `GET /api/v1/chatbot-cskh/bots` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L66) |
| `POST /api/v1/chatbot-cskh/bots` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L71) |
| `GET /api/v1/chatbot-cskh/bots/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L76) |
| `PATCH /api/v1/chatbot-cskh/bots/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L81) |
| `DELETE /api/v1/chatbot-cskh/bots/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L90) |
| `GET /api/v1/chatbot-cskh/bots/:id/embed` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L95) |
| `GET /api/v1/chatbot-cskh/knowledge` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L100) |
| `POST /api/v1/chatbot-cskh/knowledge` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L105) |
| `POST /api/v1/chatbot-cskh/knowledge/diagram` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L110) |
| `POST /api/v1/chatbot-cskh/knowledge/crawl` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L137) |
| `DELETE /api/v1/chatbot-cskh/knowledge/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L142) |
| `GET /api/v1/chatbot-cskh/channels` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L147) |
| `POST /api/v1/chatbot-cskh/channels` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L152) |
| `DELETE /api/v1/chatbot-cskh/channels/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L157) |
| `POST /api/v1/chatbot-cskh/zalo-oa/attach` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L168) |
| `GET /api/v1/chatbot-cskh/settings` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L244) |
| `GET /api/v1/chatbot-cskh/openai/status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L249) |
| `PATCH /api/v1/chatbot-cskh/settings` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L254) |
| `GET /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L259) |
| `GET /api/v1/chatbot-cskh/facebook/webhook-status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L266) |
| `POST /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L277) |
| `POST /api/v1/chatbot-cskh/facebook/pages/sync-messaging` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L284) |
| `DELETE /api/v1/chatbot-cskh/facebook/pages/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L291) |
| `GET /api/v1/chatbot-cskh/facebook/webhook/info` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L37) |
| `GET /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L51) |
| `POST /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L61) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-048](../Test-Design/flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [Mục lục Flow](./README.md) | [FLOW-049 →](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md)
