# [FLOW-015] Kết nối Zalo Official Account (OA / ZNS / ZBS) & Chính sách Nhắn tin

> **Tầng nghiệp vụ**: TẦNG 3: CỔNG THANH TOÁN & TÍCH HỢP KÊNH NGOẠI VI  
> **Mã định danh**: FLOW-015; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức và Zalo OA đã xác thực).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản trị viên / Marketer

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/zalo-marketing`, `/messaging`, `/automation`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `MessagingChannelConnection`, `MessagingOrgPolicy`, `MessageTemplate`, `MessagingWebhookEvent`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Ủy quyền Zalo OA qua `POST /zalo-marketing/oauth/start` -> Zalo chuyển hướng về `zalo-marketing/public/oauth/callback`.
2. Lưu `MessagingChannelConnection` kèm Access Token / Refresh Token (hỗ trợ làm mới tự động hoặc thủ công qua `oa/:id/refresh` và `zalo/connections/:id/test`).
3. Đồng bộ danh sách mẫu tin ZNS/ZBS đã được Zalo duyệt (`POST /zalo-marketing/templates/sync` -> lưu vào `MessageTemplate`).
4. Cấu hình Webhook Zalo (`webhooks/zalo` và `messaging/webhooks/zalo`) với xác thực chữ ký (`zalo-webhook-signature.ts`).
5. Thiết lập chính sách nhắn tin tổ chức (`MessagingOrgPolicy`: khung giờ yên tĩnh `messaging-quiet-hours`, giới hạn tần suất gửi để tránh khóa OA).

Quản lý kết nối kênh/policy/template và eligibility là các bước riêng; endpoint test không thay cho kết quả gửi tới toàn bộ tệp. Theo dõi token refresh và webhook job thất bại.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Zalo OA OAuth Code, ZBS/ZNS App credentials, quy tắc Quiet Hours.
* **Đầu ra (Output)**: Kênh Zalo OA/ZNS sẵn sàng gửi thông báo lịch hẹn, chăm sóc và nhận tin chat.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Xác thực chữ ký Webhook Zalo, auto-refresh token trước khi hết hạn 25h, tuân thủ `messaging-eligibility`.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-032 (Nhắc lịch hẹn), FLOW-046 (Zalo Marketing & Messaging Broadcast), FLOW-049 (Inbox hợp nhất)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/automation`, `/messaging`, `/zalo-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/automation/channel-connections` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L22) |
| `POST /api/v1/automation/channel-connections/messenger` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L28) |
| `POST /api/v1/automation/channel-connections/zalo` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L34) |
| `POST /api/v1/automation/channel-connections/zbs` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L40) |
| `POST /api/v1/automation/channel-connections/:id/test` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L46) |
| `POST /api/v1/automation/channel-connections/:id/reconnect` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L52) |
| `PATCH /api/v1/automation/channel-connections/:id/pause` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L62) |
| `DELETE /api/v1/automation/channel-connections/:id` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L68) |
| `POST /api/v1/automation/eligibility/check` | [apps/api/src/messaging/messaging-eligibility.controller.ts](../../apps/api/src/messaging/messaging-eligibility.controller.ts#L16) |
| `GET /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../apps/api/src/messaging/messaging-org-policy.controller.ts#L16) |
| `PATCH /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../apps/api/src/messaging/messaging-org-policy.controller.ts#L22) |
| `GET /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L26) |
| `POST /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L36) |
| `POST /api/v1/messaging/webhooks/zalo` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L51) |
| `GET /api/v1/messaging/facebook/oauth/start` | [apps/api/src/messaging/meta-messenger-oauth.controller.ts](../../apps/api/src/messaging/meta-messenger-oauth.controller.ts#L15) |
| `POST /api/v1/webhooks/zalo` | [apps/api/src/webhooks/zalo-webhook.controller.ts](../../apps/api/src/webhooks/zalo-webhook.controller.ts#L27) |
| `GET /api/v1/zalo/connections` | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L16) |
| `POST /api/v1/zalo/connections` | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L22) |
| `POST /api/v1/zalo/connections/:id/test` | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L28) |
| `POST /api/v1/zalo/connections/:id/refresh-token` | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L34) |
| `POST /api/v1/zalo/connections/:id/messages` | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L40) |
| `DELETE /api/v1/zalo/connections/:id` | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L50) |
| `GET /api/v1/zalo/health` | [apps/api/src/zalo/zalo-health.controller.ts](../../apps/api/src/zalo/zalo-health.controller.ts#L13) |
| `GET /api/v1/zalo/health/org` | [apps/api/src/zalo/zalo-health.controller.ts](../../apps/api/src/zalo/zalo-health.controller.ts#L19) |
| `GET /api/v1/zalo-marketing/public/oauth/callback` | [apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts#L15) |
| `GET /api/v1/zalo-marketing/public/oauth/config` | [apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts#L62) |
| `GET /api/v1/zalo-marketing/oa` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L56) |
| `GET /api/v1/zalo-marketing/oa/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L62) |
| `POST /api/v1/zalo-marketing/oa/:id/disconnect` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L68) |
| `POST /api/v1/zalo-marketing/oa/:id/refresh` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L74) |
| `POST /api/v1/zalo-marketing/oauth/start` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L80) |
| `POST /api/v1/zalo-marketing/oa/zbs` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L103) |
| `POST /api/v1/zalo-marketing/templates/sync` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L109) |
| `GET /api/v1/zalo-marketing/templates` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L115) |
| `POST /api/v1/zalo-marketing/audience/preview` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L181) |
| `POST /api/v1/zalo-marketing/audience/import` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L187) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/messaging-webhook.ts](../../apps/worker/src/processors/messaging-webhook.ts)
- [apps/worker/src/processors/zalo-oa-token-refresh.ts](../../apps/worker/src/processors/zalo-oa-token-refresh.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-015](../Test-Design/flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [Mục lục Flow](./README.md) | [FLOW-016 →](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md)
