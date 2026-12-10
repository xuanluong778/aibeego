# [FLOW-017] Quản lý Danh mục & Sản phẩm Bán lẻ (SKU, Barcode, Giá vốn & Giá bán)

> **Tầng nghiệp vụ**: TẦNG 4: DANH MỤC SẢN PHẨM, DỊCH VỤ SPA & QUẢN TRỊ KHO  
> **Mã định danh**: FLOW-017; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản lý sản phẩm / Thủ kho

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/products`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesProductCategory`, `SalesProduct`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo cấu trúc danh mục sản phẩm (`POST /sales/categories`).
2. Tạo/cập nhật sản phẩm (`POST/PATCH /sales/products`): mã SKU, Barcode, tên sản phẩm, đơn vị tính, giá vốn, giá bán lẻ, ngưỡng cảnh báo tồn tối thiểu, ảnh sản phẩm.
3. Hỗ trợ tra cứu nhanh sản phẩm bằng mã vạch / SKU / từ khóa (`GET /sales/products/lookup`) khi bán hàng POS hoặc kiểm kho.

Đọc chi tiết/tìm lookup, cập nhật SKU/barcode/trạng thái/giá và lọc danh mục; quyền xem giá vốn khác quyền xem sản phẩm. Import hàng loạt đi qua FLOW-018.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thông tin danh mục và sản phẩm (`sku`, `barcode`, `price`, `costPrice`, `minStock`...).
* **Đầu ra (Output)**: Danh mục `SalesProduct` chuẩn hóa trong hệ thống.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Ràng buộc duy nhất mã SKU/Barcode trong cùng tổ chức (`organizationId`).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-018, FLOW-020, FLOW-021, FLOW-023, FLOW-034

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales`, `/sales/products`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/sales/products/lookup` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L215) |
| `GET /api/v1/sales/products` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L222) |
| `POST /api/v1/sales/products` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L229) |
| `GET /api/v1/sales/products/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L235) |
| `PATCH /api/v1/sales/products/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L242) |
| `GET /api/v1/sales/categories` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L253) |
| `POST /api/v1/sales/categories` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L260) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-017](../Test-Design/flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [Mục lục Flow](./README.md) | [FLOW-018 →](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md)
