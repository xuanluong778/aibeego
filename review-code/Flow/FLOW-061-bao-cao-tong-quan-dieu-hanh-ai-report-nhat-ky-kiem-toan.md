# [FLOW-061] Báo cáo Tổng quan Điều hành (BI Dashboard), AI Report & Nhật ký Kiểm toán

> **Tầng nghiệp vụ**: TẦNG 15: TÀI CHÍNH, MỤC TIÊU KINH DOANH & QUẢN TRỊ TOÀN SÀN  
> **Mã định danh**: FLOW-061; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

FLOW-004 và quyền đọc/báo cáo theo từng module. Các phân hệ có thể trả trạng thái trống; không yêu cầu đã chạy tất cả FLOW-001–060 mới xem báo cáo.

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Ban lãnh đạo / Kiểm soát nội bộ

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/overview`, `/reports`, `/sales/reports`, `/landing-pages/analytics`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AiReport`, `AuditLog`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Trang `/overview` và `/reports` hợp nhất KPI đa chiều: Doanh thu, Lợi nhuận, Funnel Lead -> Khách hàng, Hiệu quả Ads/ROAS, Lịch hẹn & Tồn kho.
2. Sinh báo cáo phân tích tự động (`AiReport`) tóm tắt tình hình và khuyến nghị điểm cần tối ưu.
3. Tra cứu Nhật ký Kiểm toán (`AuditLog`, `hrm/audit`, `work-management/audit-logs`) theo dõi chi tiết mọi thay đổi quan trọng kèm user thực hiện, thời gian và dữ liệu trước/sau.

4. Phân biệt dashboard/analytics theo từng nguồn và báo cáo công việc có snapshot, nhận xét AI, lịch gửi ở FLOW-074. Dữ liệu ví dụ/preview trên trang không được coi là số liệu thực khi API chưa có dữ liệu; xem code page để xác định nguồn từng widget.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Dữ liệu tổng hợp đa phân hệ theo khoảng thời gian & chi nhánh.
* **Đầu ra (Output)**: Dashboard điều hành trực quan và bằng chứng kiểm toán minh bạch.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Audit Log chỉ ghi thêm (append-only), không cho phép chỉnh sửa thủ công.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Vòng lặp tối ưu chiến lược kinh doanh liên tục

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/landing-pages/analytics`, `/overview`, `/reports`, `/sales/reports`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/attribution/metrics-contract` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L61) |
| `GET /api/v1/finance/metrics-contract` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L162) |
| `GET /api/v1/finance/metrics-contract/evaluate` | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L170) |
| `GET /api/v1/hrm/audit` | [apps/api/src/hrm/hrm-audit.controller.ts](../../apps/api/src/hrm/hrm-audit.controller.ts#L15) |
| `GET /api/v1/landing-pages/overview` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L76) |
| `GET /api/v1/landing-pages/analytics` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L94) |
| `GET /api/v1/sales/reports/summary` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L85) |
| `GET /api/v1/sales/reports/export.csv` | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L92) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/jobs.ts](../../apps/worker/src/processors/jobs.ts)
- [apps/api/src/finance/reporting-contract.service.ts](../../apps/api/src/finance/reporting-contract.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-061](../Test-Design/flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [Mục lục Flow](./README.md) | [FLOW-062 →](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md)
