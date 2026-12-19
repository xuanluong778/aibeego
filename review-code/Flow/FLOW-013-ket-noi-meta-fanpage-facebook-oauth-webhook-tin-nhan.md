# [FLOW-013] Kết nối Meta Fanpage, Facebook OAuth & Webhook Tin nhắn

> **Tầng nghiệp vụ**: TẦNG 3: CỔNG THANH TOÁN & TÍCH HỢP KÊNH NGOẠI VI  
> **Mã định danh**: FLOW-013; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức và tài khoản Facebook Business/Fanpage).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Marketer / Admin tổ chức

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/auto-post`, `/chatbot-cskh`, `/settings`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AutoPostFacebookConnection`, `AutoPostFacebookPage`, `AutoPostFacebookOAuthState`, `ChatbotFacebookPage`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng bấm kết nối Facebook -> `GET /auto-post/facebook/oauth/start` tạo `OAuthState` chống CSRF và mở hộp thoại cấp quyền Meta.
2. Meta redirect về `oauth/callback` -> Backend đổi code lấy Token, kiểm tra quyền hạn (`permissions-diagnostics`).
3. Người dùng chọn các Fanpage muốn kết nối (`POST /auto-post/facebook/oauth/select` hoặc `/chatbot-cskh/facebook/pages`).
4. Hệ thống đăng ký Webhook Fanpage (`chatbot-cskh/facebook/webhook` và `messaging/webhooks/messenger`) để nhận tin nhắn Messenger/bình luận realtime.
5. Hỗ trợ đầy đủ endpoint tuân thủ chính sách Meta: `deauthorize` và `data-deletion` (`status/:code`).

Kết nối còn hỗ trợ refresh danh sách, chi tiết/sync/xóa Fanpage, ngắt kết nối và chẩn đoán quyền. OAuth state, token và webhook verification không dùng thay cho permission của người dùng; callback xóa dữ liệu ở FLOW-077.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Meta OAuth Authorization Code & danh sách Page IDs được chọn.
* **Đầu ra (Output)**: `AutoPostFacebookPage`, `ChatbotFacebookPage`, Webhook Messenger hoạt động.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra `state` OAuth chống CSRF, kiểm tra chữ ký `X-Hub-Signature-256` trên Webhook Meta.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-040 (Auto-post), FLOW-048 & FLOW-049 (Chatbot Fanpage)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/auto-post`, `/facebook-integration`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/auto-post/facebook/status` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L147) |
| `GET /api/v1/auto-post/facebook/permissions-diagnostics` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L166) |
| `GET /api/v1/auto-post/facebook/oauth/start` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L173) |
| `POST /api/v1/auto-post/facebook/connect/server-env` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L181) |
| `GET /api/v1/auto-post/facebook/oauth/callback` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L188) |
| `POST /api/v1/auto-post/facebook/disconnect` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L199) |
| `GET /api/v1/auto-post/facebook/pages/:fanpageId/details` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L210) |
| `POST /api/v1/auto-post/facebook/pages/:fanpageId/sync` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L228) |
| `DELETE /api/v1/auto-post/facebook/pages/:fanpageId` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L236) |
| `POST /api/v1/auto-post/facebook/pages/refresh` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L243) |
| `GET /api/v1/auto-post/facebook/oauth/pages` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L251) |
| `POST /api/v1/auto-post/facebook/oauth/select` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L258) |
| `POST /api/v1/auto-post/facebook/deauthorize` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L283) |
| `POST /api/v1/auto-post/facebook/data-deletion` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L299) |
| `GET /api/v1/auto-post/facebook/data-deletion/status/:code` | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L312) |
| `GET /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L260) |
| `GET /api/v1/chatbot-cskh/facebook/webhook-status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L267) |
| `POST /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L278) |
| `POST /api/v1/chatbot-cskh/facebook/pages/sync-messaging` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L285) |
| `PATCH /api/v1/chatbot-cskh/facebook/pages/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L292) |
| `DELETE /api/v1/chatbot-cskh/facebook/pages/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L303) |
| `GET /api/v1/chatbot-cskh/facebook/webhook/info` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L37) |
| `GET /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L51) |
| `POST /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L61) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-013](../Test-Design/flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [Mục lục Flow](./README.md) | [FLOW-014 →](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md)
