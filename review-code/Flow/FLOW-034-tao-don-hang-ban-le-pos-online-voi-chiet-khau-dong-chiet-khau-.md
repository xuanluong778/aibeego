# [FLOW-034] Tạo Đơn hàng Bán lẻ POS/Online với Chiết khấu Dòng & Chiết khấu Đơn

> **Tầng nghiệp vụ**: TẦNG 8: BÁN HÀNG, ĐƠN HÀNG, THANH TOÁN & ĐỔI TRẢ  
> **Mã định danh**: FLOW-034; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-017/021 (Sản phẩm `SalesProduct` & tồn kho), FLOW-028 (Khách hàng `Customer`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhân viên bán hàng / Thu ngân

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/orders`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesOrder`, `SalesOrderItem`, `SalesDocumentSequence`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Mở `/sales/orders` -> chọn Khách hàng (`customerId`, `customerName`, `phone`, `address`), Chi nhánh, Nguồn đơn (`source`).
2. Tra cứu và thêm từng sản phẩm (`SalesOrderItem`): nhập số lượng `qty`, đơn giá `unitPrice` và chiết khấu từng dòng `lineDiscount`. Hệ thống tính `line.totalPrice = Math.max(0, qty * unitPrice - lineDiscount)`.
3. Nhập chiết khấu toàn đơn (`discount`) và phí vận chuyển (`shippingFee`).
4. Backend tính tổng: `subtotal = sum(lines.totalPrice)`, `total = Math.max(0, subtotal - discount + shippingFee)`.
5. Sinh mã đơn tự động `SO-YYYYMMDD-XXXX` với `status = DRAFT` và `paymentStatus = UNPAID`.

Có đọc chi tiết/sửa đơn theo trạng thái và scope; tiền/chiết khấu được tính lại ở backend. Thay đổi thông tin đầu vào phải cập nhật preview/đối chiếu totals trước thanh toán/xuất hàng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Khách hàng, danh sách `SalesOrderItem` (`qty`, `unitPrice`, `lineDiscount`), `discount`, `shippingFee`.
* **Đầu ra (Output)**: Bản ghi `SalesOrder` kèm tổng tiền phải thu tính toán ở backend.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Tách biệt vòng đời thanh toán (`paymentStatus`: `UNPAID/PARTIAL/PAID/REFUNDED`) khỏi vòng đời vận hành đơn (`status`). Backend tính lại toàn bộ tiền chống sửa payload.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-035, FLOW-036

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales/orders`, `/sales`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/sales/orders` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L108) |
| `GET /api/v1/sales/orders/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L115) |
| `POST /api/v1/sales/orders` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L122) |
| `PATCH /api/v1/sales/orders/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L129) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-034](../Test-Design/flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [Mục lục Flow](./README.md) | [FLOW-035 →](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md)
