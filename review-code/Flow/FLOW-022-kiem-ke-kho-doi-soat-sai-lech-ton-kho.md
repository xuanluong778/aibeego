# [FLOW-022] Kiểm kê Kho (Stocktake) & Đối soát Sai lệch Tồn kho (Reconcile)

> **Tầng nghiệp vụ**: TẦNG 4: DANH MỤC SẢN PHẨM, DỊCH VỤ SPA & QUẢN TRỊ KHO  
> **Mã định danh**: FLOW-022; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-021 (Kho đã có giao dịch và số dư tồn kho).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Thủ kho / Kế toán kiểm kê

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/stocktake`, `/sales/inventory`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesStocktake`, `SalesStocktakeLine`, `SalesStockReconciliation`, `SalesStockReconciliationLine`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo phiếu kiểm kê (`POST /sales/stocktakes`): hệ thống chụp số lượng tồn sổ sách tại thời điểm tạo làm mốc đối chiếu.
2. Nhân viên kiểm đếm thực tế tại kệ và cập nhật số lượng đếm được (`PATCH /sales/stocktakes/:id/lines`).
3. Xác nhận phiếu kiểm kê (`POST /sales/stocktakes/:id/confirm`): tự động tính chênh lệch thừa/thiếu và sinh `SalesStockMovement` điều chỉnh khớp thực tế.
4. Ngoài ra, công cụ đối soát hệ thống (`GET /sales/stock/reconcile` -> `POST /sales/stock/reconcile/fix`) kiểm tra và sửa sai lệch giữa tổng `SalesStockBatch` và số dư tổng hợp.

Phiếu có DRAFT/confirm/cancel theo state guard; confirm lặp hoặc sửa lines sau chốt phải bị kiểm soát. Đối soát/fix kho là thao tác riêng, có quyền và dấu vết kiểm tra.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Số lượng đếm thực tế từng sản phẩm/lô.
* **Đầu ra (Output)**: Phiếu `SalesStocktake` hoàn tất; sổ sách và kho thực tế khớp 100%.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Chỉ phiếu ở trạng thái nháp mới được sửa line; hỗ trợ hủy (`cancel`) trước khi confirm.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Báo cáo tồn kho chuẩn xác (FLOW-061)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales/inventory`, `/sales`, `/sales/stocktake`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/sales/stock/reconcile` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L337) |
| `POST /api/v1/sales/stock/reconcile/fix` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L344) |
| `GET /api/v1/sales/stocktakes` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L375) |
| `GET /api/v1/sales/stocktakes/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L382) |
| `POST /api/v1/sales/stocktakes` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L389) |
| `PATCH /api/v1/sales/stocktakes/:id/lines` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L396) |
| `POST /api/v1/sales/stocktakes/:id/confirm` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L407) |
| `POST /api/v1/sales/stocktakes/:id/cancel` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L414) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-022](../Test-Design/flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [Mục lục Flow](./README.md) | [FLOW-023 →](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md)
