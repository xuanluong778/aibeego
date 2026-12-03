# [FLOW-035] Xử lý Thanh toán Đơn Bán lẻ & Hoàn tiền Trực tiếp

> **Tầng nghiệp vụ**: TẦNG 8: BÁN HÀNG, ĐƠN HÀNG, THANH TOÁN & ĐỔI TRẢ  
> **Mã định danh**: FLOW-035; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-034 (Đã có đơn `SalesOrder`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Thu ngân / Kế toán / Khách hàng

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/orders`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesOrder`, `SalesPayment`, `SalesOperationIdempotency`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khách thanh toán một phần (đặt cọc) hoặc toàn bộ đơn hàng qua `POST /sales/orders/:id/payments`.
2. Hệ thống ghi nhận `SalesPayment`, cộng dồn `amountPaid`, tính `amountDue = Math.max(0, total - amountPaid)`.
3. Tự động cập nhật `paymentStatus`: `UNPAID` -> `PARTIAL` (nếu 0 < `amountPaid` < `total`) -> `PAID` (nếu `amountPaid` >= `total`).
4. Trường hợp thanh toán thừa hoặc hủy/giảm đơn: thực hiện hoàn tiền (`POST /sales/orders/:id/refunds`) căn cứ trên `amountRefundable`.

Có PARTIALLY_REFUNDED/REFUNDED khi hoàn tiền; phân biệt payment, refund và return nghiệp vụ FLOW-037. Khóa/idempotency bảo vệ thao tác thu/hoàn lặp; kiểm tra số tiền vượt khả dụng và tenant.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Số tiền thu/hoàn, phương thức thanh toán, mã tham chiếu giao dịch.
* **Đầu ra (Output)**: Bản ghi `SalesPayment`, trạng thái `paymentStatus` chính xác.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Sử dụng khóa idempotency chống ghi nhận thanh toán trùng; cập nhật `amountPaid` trong DB transaction.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-036, FLOW-043 (Attribution), FLOW-052 (Hoa hồng Affiliate), FLOW-059 (Tài chính)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales/orders`, `/sales`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/sales/orders/:id/payments` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L158) |
| `POST /api/v1/sales/orders/:id/payments` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L165) |
| `POST /api/v1/sales/orders/:id/refunds` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L176) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | [Mục lục Flow](./README.md) | [FLOW-036 →](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md)
