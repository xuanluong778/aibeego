# [FLOW-021] Nhập Kho Theo Lô/HSD (FEFO), Xuất/Điều chỉnh & Cảnh báo Tồn kho

> **Tầng nghiệp vụ**: TẦNG 4: DANH MỤC SẢN PHẨM, DỊCH VỤ SPA & QUẢN TRỊ KHO  
> **Mã định danh**: FLOW-021; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-020 (Có đơn PO cần nhận) hoặc FLOW-017 (Có sản phẩm nhập/xuất trực tiếp).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Thủ kho / Quản lý chi nhánh

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/inventory`, `/sales/stock-movements`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesStockBatch`, `SalesStockMovement`, `SalesStockMovementLine`, `SalesOperationIdempotency`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Nhận hàng từ đơn PO (`POST /sales/purchase-orders/:id/receive`) hoặc nhập kho trực tiếp (`POST /sales/stock/inbound`): ghi nhận số lượng thực nhận, số lô (`batchCode`), ngày sản xuất và hạn sử dụng vào `SalesStockBatch`.
2. Sinh chứng từ nhập kho (`SalesStockMovement` + `SalesStockMovementLine`) và cập nhật số lượng tồn khả dụng.
3. Khi xuất kho thủ công (`outbound`) hoặc điều chỉnh (`adjust`), hệ thống ghi nhận biến động chi tiết từng dòng lô hàng.
4. Màn hình `/sales/inventory` & API `GET /sales/stock/alerts` tự động cảnh báo mặt hàng dưới mức tồn tối thiểu hoặc lô sắp hết hạn.

5. Thuật toán xuất lô trong `InventoryService`: hạn dùng tăng dần, lô không có hạn dùng sau cùng, rồi ngày nhập tăng dần; loại lô hết hạn khỏi khả dụng. Đây là FEFO; tên file lịch sử có thể vẫn chứa `fifo`.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Dữ liệu nhận hàng PO / lệnh nhập-xuất-điều chỉnh kho kèm thông tin lô.
* **Đầu ra (Output)**: Lô hàng `SalesStockBatch` tồn kho thực tế, lịch sử `SalesStockMovement`.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Dùng `SalesOperationIdempotency` chống nhấn đúp gây nhập/xuất kho 2 lần; bảo toàn thứ tự FEFO.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-022 (Kiểm kê), FLOW-034 & FLOW-036 (Bán hàng & Xuất hàng FEFO)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales/inventory`, `/sales`, `/sales/stock-movements`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/sales/purchase-orders/:id/receive` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L302) |
| `GET /api/v1/sales/stock/batches` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L313) |
| `GET /api/v1/sales/stock/movements` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L320) |
| `GET /api/v1/sales/stock/alerts` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L330) |
| `POST /api/v1/sales/stock/inbound` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L354) |
| `POST /api/v1/sales/stock/outbound` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L361) |
| `POST /api/v1/sales/stock/adjust` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L368) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-021](../Test-Design/flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [Mục lục Flow](./README.md) | [FLOW-022 →](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md)
