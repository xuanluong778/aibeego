# [FLOW-020] Quản lý Nhà cung cấp & Đơn Đặt Mua Hàng (Suppliers & Purchase Orders)

> **Tầng nghiệp vụ**: TẦNG 4: DANH MỤC SẢN PHẨM, DỊCH VỤ SPA & QUẢN TRỊ KHO  
> **Mã định danh**: FLOW-020; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-017 (Đã có danh mục `SalesProduct`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhân viên thu mua / Kế toán kho

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/purchases`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesSupplier`, `SalesPurchaseOrder`, `SalesPurchaseOrderItem`, `SalesDocumentSequence`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo hồ sơ Nhà cung cấp (`POST /sales/suppliers`): tên, mã, SĐT, email, địa chỉ, điều khoản thanh toán.
2. Lập Đơn mua hàng PO (`POST /sales/purchase-orders`): chọn nhà cung cấp, chi nhánh nhận, danh sách sản phẩm (`SalesPurchaseOrderItem`), số lượng đặt và giá nhập dự kiến.
3. Hệ thống tự động cấp mã chứng từ tuần tự (`SalesDocumentSequence`).

PO có chi tiết/nhận hàng; thao tác receive sinh lô và movement theo service, kiểm tra số lượng nhận/nhận lặp trước khi tăng tồn. Nhà cung cấp, sản phẩm và chi nhánh phải cùng tổ chức.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Nhà cung cấp, danh sách mặt hàng, số lượng đặt và đơn giá nhập.
* **Đầu ra (Output)**: Đơn đặt mua hàng `SalesPurchaseOrder` sẵn sàng chờ nhận hàng.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Định danh mã chứng từ duy nhất, không trùng lặp.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-021 (Nhận hàng & Nhập kho theo lô)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales`, `/sales/purchases`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/sales/suppliers` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L267) |
| `POST /api/v1/sales/suppliers` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L274) |
| `GET /api/v1/sales/purchase-orders` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L281) |
| `GET /api/v1/sales/purchase-orders/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L288) |
| `POST /api/v1/sales/purchase-orders` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L295) |
| `POST /api/v1/sales/purchase-orders/:id/receive` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L302) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-020](../Test-Design/flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-019](./FLOW-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md) | [Mục lục Flow](./README.md) | [FLOW-021 →](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md)
