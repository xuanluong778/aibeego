# [FLOW-016] Cấu hình Tên miền Gửi Email (SPF/DKIM/DMARC) & Webhook Chuyển phát

> **Tầng nghiệp vụ**: TẦNG 3: CỔNG THANH TOÁN & TÍCH HỢP KÊNH NGOẠI VI  
> **Mã định danh**: FLOW-016; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Tổ chức sở hữu tên miền riêng).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Kỹ thuật viên / Email Marketer

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/email-marketing`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `EmailSenderDomain`, `EmailWebhookEvent`, `EmailSuppression`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Thêm tên miền gửi thư (`POST /email-marketing/domains` -> lưu `EmailSenderDomain`).
2. Hệ thống sinh các bản ghi DNS cần trỏ (SPF, DKIM, DMARC) tùy theo provider (Amazon SES / Brevo / SMTP từ `packages/shared/email-provider.ts`).
3. Người dùng cập nhật DNS -> bấm kiểm tra & xác minh (`domains/:id/check`, `domains/:id/verify`).
4. Đăng ký Webhook phản hồi (`webhooks/brevo` với kiểm tra chữ ký hoặc `email-marketing/public/ses-events` với SNS signature `sns-signature.ts`).
5. Khi email bị bounce cứng hoặc báo spam, hệ thống tự động đưa địa chỉ vào danh sách chặn `EmailSuppression` để bảo vệ uy tín domain.

Quản lý sender domain có sửa/xóa và verify/check khác nhau; phân biệt phản hồi webhook với việc chủ động gửi thư. Bounce/complaint/unsubscribe phải phản ánh suppression khi tạo tệp người nhận.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Tên miền gửi thư, cấu hình provider, bản ghi DNS.
* **Đầu ra (Output)**: `EmailSenderDomain` trạng thái `VERIFIED`, sẵn sàng gửi chiến dịch.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chặn gửi hàng loạt nếu domain chưa verified; tự động suppress email lỗi/unsubscribe.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-044 (Chiến dịch Email), FLOW-045 (Email Automation)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/email-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/email-marketing/public/ses-events` | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L57) |
| `GET /api/v1/email-marketing/domains` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L348) |
| `POST /api/v1/email-marketing/domains` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L354) |
| `PATCH /api/v1/email-marketing/domains/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L360) |
| `POST /api/v1/email-marketing/domains/:id/verify` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L370) |
| `POST /api/v1/email-marketing/domains/:id/check` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L376) |
| `DELETE /api/v1/email-marketing/domains/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L382) |
| `POST /api/v1/webhooks/brevo` | [apps/api/src/webhooks/brevo-webhook.controller.ts](../../apps/api/src/webhooks/brevo-webhook.controller.ts#L30) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-016](../Test-Design/flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [Mục lục Flow](./README.md) | [FLOW-017 →](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md)
