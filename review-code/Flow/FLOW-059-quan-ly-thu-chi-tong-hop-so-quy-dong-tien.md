# [FLOW-059] Quản lý Thu - Chi & Tổng hợp Sổ quỹ Dòng tiền (`Finance`)

> **Tầng nghiệp vụ**: TẦNG 15: TÀI CHÍNH, MỤC TIÊU KINH DOANH & QUẢN TRỊ TOÀN SÀN  
> **Mã định danh**: FLOW-059; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-033/035 (Dòng tiền Thu từ Đơn dịch vụ & Bán lẻ), FLOW-020/053/056 (Chi nhập hàng, Hoa hồng Affiliate, Lương).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Kế toán / Giám đốc tài chính / Chủ doanh nghiệp

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/finance`, `/sales/reports`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Backend RBAC**: `finance.rbac.ts`.
* **Models**: `Expense`, `Payment`, `SalesPayment`, `SalesReturn`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Dashboard `/finance` tổng hợp Payment dịch vụ COMPLETED và Expense theo query/chi nhánh/thời gian trong FinanceService; không mặc định hợp nhất SalesPayment/SalesReturn vào cùng phép tính.
2. Ghi/sửa/xóa chi phí theo finance RBAC. Không suy chi phí lương HRM hoặc affiliate payout tự hạch toán nếu không có tích hợp tạo Expense.
3. Báo cáo bán lẻ tại `/sales/reports` dùng Sales service, có summary/export.csv và quyền riêng cho giá vốn/lợi nhuận/xuất báo cáo. Các số liệu gross/net/refund phải đọc đúng định nghĩa service thay vì cộng chéo finance.
4. Khi đối chiếu kinh doanh, dùng rõ nguồn dịch vụ hoặc bán lẻ, khoảng ngày và trạng thái thanh toán/hoàn trả; nếu cần báo cáo hợp nhất phải có phép tính được triển khai tương ứng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Chứng từ thanh toán thu, phiếu chi phí `Expense`.
* **Đầu ra (Output)**: Báo cáo dòng tiền và kết quả kinh doanh theo kỳ.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm soát chặt chẽ quyền truy cập qua `finance.rbac.ts`.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-060, FLOW-061

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/finance`, `/sales`, `/sales/reports`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/finance/dashboard` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L50) |
| `GET /api/v1/finance/expenses` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L99) |
| `POST /api/v1/finance/expenses` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L106) |
| `PATCH /api/v1/finance/expenses/:id` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L113) |
| `DELETE /api/v1/finance/expenses/:id` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L124) |
| `GET /api/v1/finance/transaction-events/contract` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L132) |
| `GET /api/v1/finance/transaction-events` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L140) |
| `POST /api/v1/finance/transaction-events/normalize` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L151) |
| `GET /api/v1/finance/metrics-contract` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L162) |
| `GET /api/v1/finance/metrics-contract/evaluate` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L170) |
| `GET /api/v1/sales/reports/summary` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L85) |
| `GET /api/v1/sales/reports/export.csv` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L92) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/finance/transaction-events.service.ts](../../apps/api/src/finance/transaction-events.service.ts)
- [apps/api/src/finance/reporting-contract.service.ts](../../apps/api/src/finance/reporting-contract.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-059](../Test-Design/flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [Mục lục Flow](./README.md) | [FLOW-060 →](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md)
