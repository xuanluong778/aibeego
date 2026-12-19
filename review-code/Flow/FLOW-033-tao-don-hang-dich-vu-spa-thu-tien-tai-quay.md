# [FLOW-033] Tạo Đơn hàng Dịch vụ Spa & Thu tiền tại Quầy (Service Orders)

> **Tầng nghiệp vụ**: TẦNG 8: BÁN HÀNG, ĐƠN HÀNG, THANH TOÁN & ĐỔI TRẢ  
> **Mã định danh**: FLOW-033; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-019 (Dịch vụ `Service`), FLOW-028 (Khách hàng `Customer`), FLOW-032 (Lịch hẹn nếu gắn dịch vụ).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Thu ngân / Lễ tân / Kế toán

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/finance`, `/appointments`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Order`, `OrderItem`, `Payment`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo đơn dịch vụ (`POST /finance/orders`) chọn Khách hàng, Chi nhánh, `leadId` (nếu có) và danh sách các dịch vụ (`OrderItem` gắn `serviceId`, đơn giá, số lượng).
2. Áp dụng chiết khấu trực tiếp trên đơn (`discount`) -> tính `subtotal` và `total = subtotal - discount`.
3. Thu ngân ghi nhận thanh toán (`POST /finance/payments`) theo phương thức (`CASH`, chuyển khoản, thẻ...) -> cập nhật trạng thái thanh toán.
4. Nếu khách hủy hoặc hoàn trả tiền dịch vụ: dùng `POST /finance/orders/:id/cancel` hoặc `POST /finance/payments/:id/refund`.

Trạng thái Order tài chính là DRAFT/PENDING/PAID/PARTIALLY_PAID/CANCELLED/REFUNDED, tách SalesOrder. Hủy đơn có tiền đã thu phải theo quy tắc refund/cancel service; không tạo hai lần payment bằng cách bỏ qua reference kiểm tra.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Khách hàng, danh sách `OrderItem` dịch vụ, chiết khấu, số tiền & phương thức thanh toán.
* **Đầu ra (Output)**: Hóa đơn dịch vụ `Order` và giao dịch `Payment` hạch toán vào sổ thu.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra quyền `finance.rbac.ts`, không cho hoàn tiền vượt quá số đã thanh toán.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-059 (Thu chi dòng tiền), FLOW-043 (Attribution)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/finance`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/finance/orders` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L57) |
| `POST /api/v1/finance/orders` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L64) |
| `POST /api/v1/finance/orders/:id/cancel` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L71) |
| `GET /api/v1/finance/payments` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L78) |
| `POST /api/v1/finance/payments` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L85) |
| `POST /api/v1/finance/payments/:id/refund` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L92) |
| `GET /api/v1/finance/transaction-events/contract` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L132) |
| `GET /api/v1/finance/transaction-events` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L140) |
| `POST /api/v1/finance/transaction-events/normalize` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L148) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/finance/transaction-events.service.ts](../../apps/api/src/finance/transaction-events.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-033](../Test-Design/flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [Mục lục Flow](./README.md) | [FLOW-034 →](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md)
