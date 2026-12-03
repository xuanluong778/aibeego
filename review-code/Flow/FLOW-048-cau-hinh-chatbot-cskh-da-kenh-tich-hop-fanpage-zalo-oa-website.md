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
| `POST /api/v1/chatbot-cskh/zalo-oa/attach` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L171) |
| `GET /api/v1/chatbot-cskh/settings` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L251) |
| `GET /api/v1/chatbot-cskh/openai/status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L256) |
| `PATCH /api/v1/chatbot-cskh/settings` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L261) |
| `GET /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L266) |
| `GET /api/v1/chatbot-cskh/facebook/webhook-status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L273) |
| `POST /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L284) |
| `POST /api/v1/chatbot-cskh/facebook/pages/sync-messaging` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L291) |
| `DELETE /api/v1/chatbot-cskh/facebook/pages/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L298) |
| `GET /api/v1/chatbot-cskh/facebook/webhook/info` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L37) |
| `GET /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L56) |
| `POST /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L66) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [Mục lục Flow](./README.md) | [FLOW-049 →](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md)
