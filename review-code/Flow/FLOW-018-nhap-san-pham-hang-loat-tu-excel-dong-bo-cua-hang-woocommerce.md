# [FLOW-018] Nhập Sản phẩm Hàng loạt từ Excel & Đồng bộ Cửa hàng WooCommerce

> **Tầng nghiệp vụ**: TẦNG 4: DANH MỤC SẢN PHẨM, DỊCH VỤ SPA & QUẢN TRỊ KHO  
> **Mã định danh**: FLOW-018; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-017 (Đã có hệ thống danh mục/sản phẩm).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản trị bán hàng / Vận hành E-commerce

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/products`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesProductImport`, `SalesProductImportRow`, `WooCommerceConnection`, `WooCommerceProduct`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. **Luồng Import Excel**: Tải file mẫu (`product-imports/template`) -> Upload file Excel/CSV -> Chạy xem trước (`preview`) kiểm tra lỗi từng dòng (`SalesProductImportRow`) -> Xác nhận (`confirm`) & xử lý nền (`process`). Xuất báo cáo dòng lỗi (`report.csv`).
2. **Luồng Đồng bộ WooCommerce**: Thêm kết nối WooCommerce (`POST /sales/woocommerce` với Site URL & Consumer Key/Secret, bảo vệ SSRF) -> Lấy danh mục/sản phẩm từ WooCommerce (`:id/products`) -> Bấm đồng bộ (`:id/import`) để tạo hoặc cập nhật `SalesProduct`.

3. Import sản phẩm là quy trình có trạng thái: tải mẫu CSV/XLSX, upload, xem rows/report lỗi, preview ánh xạ, confirm/process và retry khi hợp lệ; không coi tải file lên là đã ghi toàn bộ sản phẩm.
4. Với WooCommerce: quản lý kết nối, xem category/category URL và sản phẩm trước khi import; kiểm tra tenant, quyền giá vốn và quyền ghi kho theo controller/service.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: File Excel/CSV sản phẩm hoặc WooCommerce REST Credentials.
* **Đầu ra (Output)**: Hàng loạt sản phẩm được chuẩn hóa và cập nhật vào kho danh mục.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Tách rõ nguồn sản phẩm (`sales-product-source.ts`), chống SSRF khi kết nối URL WooCommerce, hỗ trợ retry dòng lỗi.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-020, FLOW-034

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales`, `/sales/products`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/sales/product-imports/template` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L42) |
| `GET /api/v1/sales/product-imports` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L64) |
| `POST /api/v1/sales/product-imports` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L69) |
| `GET /api/v1/sales/product-imports/:id` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L90) |
| `GET /api/v1/sales/product-imports/:id/rows` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L95) |
| `GET /api/v1/sales/product-imports/:id/report.csv` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L104) |
| `POST /api/v1/sales/product-imports/:id/preview` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L115) |
| `POST /api/v1/sales/product-imports/:id/confirm` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L124) |
| `POST /api/v1/sales/product-imports/:id/process` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L133) |
| `POST /api/v1/sales/product-imports/:id/retry` | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L138) |
| `GET /api/v1/sales/woocommerce` | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L34) |
| `POST /api/v1/sales/woocommerce` | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L38) |
| `GET /api/v1/sales/woocommerce/:id/categories` | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L42) |
| `POST /api/v1/sales/woocommerce/:id/category-url` | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L49) |
| `GET /api/v1/sales/woocommerce/:id/products` | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L57) |
| `POST /api/v1/sales/woocommerce/:id/import` | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L65) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-018](../Test-Design/flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [Mục lục Flow](./README.md) | [FLOW-019 →](./FLOW-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md)
