# [FLOW-012] Thanh toán VietQR Động & Tự động Đối soát Webhook SePAY

> **Tầng nghiệp vụ**: TẦNG 3: CỔNG THANH TOÁN & TÍCH HỢP KÊNH NGOẠI VI  
> **Mã định danh**: FLOW-012; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 & FLOW-010/011 (Đã có `PaymentOrder` chờ thanh toán).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người mua gói/credit + Ngân hàng + SePAY Webhook

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `PaymentOrder`, `PaymentTransaction`, `Subscription`, `CreditWallet`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khi `PaymentOrder` được tạo, hệ thống hiển thị mã `qrUrl` (VietQR) kèm `bankCode`, `accountNumber`, `accountName`, `amountVnd` và `transferContent` (chứa mã đơn duy nhất).
2. Người dùng quét QR chuyển khoản. Ngân hàng ghi nhận biến động số dư và SePAY bắn webhook `POST /payments/sepay/webhook`.
3. Backend xác thực chữ ký/token SePAY, lưu `PaymentTransaction` (kiểm tra trùng lặp giao dịch), khớp `transferContent` và số tiền với `PaymentOrder`.
4. Nếu khớp hợp lệ: cập nhật `PaymentOrder.status = PAID`, kích hoạt `Subscription` hoặc cộng `CreditWallet`.
5. Nếu chuyển sai nội dung/thiếu tiền: ghi nhận trạng thái chờ Admin kiểm duyệt (`POST /admin/billing/orders/review`) hoặc xử lý lại (`reprocess`).

Phân biệt đơn PENDING/PAID/EXPIRED/CANCELLED/REVIEW_REQUIRED, chuyển khoản thiếu/thừa/sai tài khoản/nội dung, webhook lặp và admin reprocess. Đơn PAID hoặc giao dịch đã xử lý không được kích hoạt/cộng ví lần hai.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Payload Webhook SePAY (`transferAmount`, `content`, `referenceCode`...).
* **Đầu ra (Output)**: Đơn thanh toán hoàn tất tự động sau vài giây; gói cước/credit được kích hoạt.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chống xử lý trùng lặp webhook (idempotency theo mã giao dịch ngân hàng), xác thực API Key SePAY.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-010, FLOW-011

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/finance-billing`, `/pricing`, `/payment-policy`, `/refund-policy`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/billing/credit-orders` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L106) |
| `GET /api/v1/billing/orders/:idOrCode` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L118) |
| `POST /api/v1/billing/orders/:id/cancel` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L124) |
| `POST /api/v1/payments/sepay/webhook` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L131) |
| `GET /api/v1/admin/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L142) |
| `GET /api/v1/admin/billing/transactions` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L148) |
| `POST /api/v1/admin/billing/transactions/:id/reprocess` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L154) |
| `GET /api/v1/admin/billing/subscriptions` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L165) |
| `POST /api/v1/admin/billing/orders/review` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L179) |
| `GET /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L195) |
| `POST /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L201) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-012](../Test-Design/flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [Mục lục Flow](./README.md) | [FLOW-013 →](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md)
