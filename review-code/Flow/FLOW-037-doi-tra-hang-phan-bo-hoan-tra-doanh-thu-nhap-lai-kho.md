# [FLOW-037] Đổi Trả Hàng, Phân bổ Hoàn trả Doanh thu (`AllocationSnapshot`) & Nhập lại Kho

> **Tầng nghiệp vụ**: TẦNG 8: BÁN HÀNG, ĐƠN HÀNG, THANH TOÁN & ĐỔI TRẢ  
> **Mã định danh**: FLOW-037; cập nhật theo source ngày 10/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-036 (Đơn hàng đã xuất kho / hoàn tất).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhân viên CSKH / Thủ kho / Kế toán

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/sales/orders`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `SalesReturn`, `SalesReturnItem`, `SalesStockMovement`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Nhân viên chọn đơn hàng phát sinh trả hàng và danh sách sản phẩm/số lượng trả -> gọi `POST /sales/returns/preview`.
2. Hệ thống tính toán `allocationSnapshot` (tách riêng phần doanh thu đảo, phân bổ chiết khấu đơn/dòng, phí ship và số tiền đề xuất hoàn `refundAmount`).
3. Xác nhận tạo phiếu trả (`POST /sales/returns`): sinh `SalesReturn` & `SalesReturnItem`, cộng lại số lượng tồn kho (nếu hàng đạt chuẩn nhập lại kho) qua `SalesStockMovement` (loại `RETURN`).
4. Cập nhật trạng thái đơn gốc (`RETURNED` nếu trả toàn bộ) và chốt số liệu hoàn tiền.

Preview trả phân bổ chứ chưa đổi kho/tiền; confirm cần kiểm tra lại số lượng đã trả và khóa/idempotency. Trả một phần có PARTIALLY_RETURNED; không tự coi mọi phiếu trả là hủy toàn bộ đơn.

[Utility allocation](../../apps/api/src/sales/sales-return-allocation.util.ts) làm tròn hai chữ số, phân phối cent theo phần lẻ lớn nhất; tie giữ thứ tự dòng. Không lấy comment lịch sử “remainder về dòng cuối” làm expected. Tổng merchandise/discount/shipping/revenue reversal phải đối chiếu bằng bảng dữ kiện độc lập.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Đơn hàng gốc, sản phẩm trả, số lượng, lý do trả.
* **Đầu ra (Output)**: Phiếu `SalesReturn` kèm `allocationSnapshot` minh bạch và phiếu nhập lại kho.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Không cho trả vượt quá số lượng đã mua trừ số lượng đã trả các lần trước; tách rõ hoàn tiền vs điều chỉnh doanh thu.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Báo cáo doanh thu thuần & tồn kho chuẩn xác (FLOW-061)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/sales/orders`, `/sales`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/sales/returns/preview` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L187) |
| `POST /api/v1/sales/returns` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L194) |
| `GET /api/v1/sales/returns` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L201) |
| `GET /api/v1/sales/returns/:id` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L208) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-037](../Test-Design/flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | [Mục lục Flow](./README.md) | [FLOW-038 →](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md)
