# [FLOW-036] Xác nhận Trạng thái, Xuất kho Giao hàng & Trừ tồn FEFO (`Export`)

> **Tầng nghiệp vụ**: TẦNG 8: BÁN HÀNG, ĐƠN HÀNG, THANH TOÁN & ĐỔI TRẢ  
> **Mã định danh**: FLOW-036; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-034 (Có đơn `SalesOrder`) & FLOW-021 (Có tồn kho `SalesStockBatch`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhân viên xử lý đơn / Thủ kho

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/orders`, `/sales/stock-movements`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesOrder`, `SalesStockBatch`, `SalesStockMovement`, `SalesStockMovementLine`, `SalesOperationIdempotency`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Cập nhật trạng thái vận hành đơn theo quy tắc service: DRAFT, CONFIRMED, READY, SHIPPED, COMPLETED; các nhánh CANCELLED/RETURNED/PARTIALLY_RETURNED có quy tắc riêng.
2. Gọi export để kiểm tra đủ tồn từng mặt hàng, dùng lô khả dụng chưa hết hạn theo FEFO (hạn dùng tăng dần, không hạn dùng sau cùng, sau đó ngày nhập).
3. Ghi SalesStockMovement và lines, đánh dấu exportedAt/exportedById. Kiểm tra idempotency và các trạng thái cho phép trước khi xuất để tránh trừ kho hai lần.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Lệnh chuyển trạng thái / Xuất kho cho `SalesOrder`.
* **Đầu ra (Output)**: Đơn hàng đã xuất kho (`exportedAt`), tồn kho trừ chuẩn theo từng lô.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chỉ cho phép xuất kho 1 lần duy nhất (chặn xuất trùng bằng `exportedAt` + transaction + `SalesOperationIdempotency`); báo lỗi nếu thiếu tồn.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-037 (Nếu phát sinh đổi trả sau xuất hàng)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales/orders`, `/sales`, `/sales/stock-movements`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/sales/orders/:id/status` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L140) |
| `POST /api/v1/sales/orders/:id/export` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L151) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-036](../Test-Design/flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | [Mục lục Flow](./README.md) | [FLOW-037 →](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md)
