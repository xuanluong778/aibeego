# [FLOW-060] Thiết lập Mục tiêu Kinh doanh & Mô phỏng Kịch bản Tăng trưởng

> **Tầng nghiệp vụ**: TẦNG 15: TÀI CHÍNH, MỤC TIÊU KINH DOANH & QUẢN TRỊ TOÀN SÀN  
> **Mã định danh**: FLOW-060; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

FLOW-004 có tài khoản/quyền truy cập. Có thể tính và lưu kịch bản từ các giả định đầu vào; dữ liệu doanh thu thực tế FLOW-059 là tham khảo, không bắt buộc để gọi calculate.

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Ban giám đốc / Chủ doanh nghiệp

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/business-goals`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `BusinessGoalScenario`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng nhập mục tiêu doanh thu, giá trị đơn trung bình (AOV), tỷ lệ chuyển đổi mong muốn và ngân sách dự kiến.
2. Gọi `POST /business-goals/calculate` để mô phỏng toán học số lượng Lead, số lịch hẹn/đơn hàng và chi phí Ads cần thiết để đạt mục tiêu.
3. Lưu các kịch bản (`BusinessGoalScenario`) để đối chiếu với kết quả thực tế từ phễu Marketing và Bán hàng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Chỉ tiêu doanh thu, AOV, tỷ lệ chuyển đổi, ngân sách.
* **Đầu ra (Output)**: Kịch bản mục tiêu định lượng (`BusinessGoalScenario`).

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Đảm bảo các tham số đầu vào nằm trong khoảng hợp lý (chống chia cho 0 khi tỷ lệ chuyển đổi = 0).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-042 (Làm mục tiêu đầu vào cho Marketing Autopilot), FLOW-061

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/business-goals`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/business-goals` | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L18) |
| `POST /api/v1/business-goals/calculate` | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L23) |
| `POST /api/v1/business-goals` | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L28) |
| `GET /api/v1/business-goals/:id` | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L33) |
| `DELETE /api/v1/business-goals/:id` | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L38) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-060](../Test-Design/flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [Mục lục Flow](./README.md) | [FLOW-061 →](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md)
