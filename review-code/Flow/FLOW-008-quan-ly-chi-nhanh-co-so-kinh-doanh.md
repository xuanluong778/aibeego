# [FLOW-008] Quản lý Chi nhánh & Cơ sở Kinh doanh (Branches)

> **Tầng nghiệp vụ**: TẦNG 2: TỔ CHỨC, CHI NHÁNH, RBAC & GÓI CƯỚC / CREDIT  
> **Mã định danh**: FLOW-008; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Chủ doanh nghiệp / Quản lý vận hành

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/settings`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Branch`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khai báo các chi nhánh / cơ sở (`Branch`): tên cơ sở, địa chỉ, số điện thoại, tọa độ GPS / bán kính chấm công.
2. Chỉnh sửa hoặc ngừng hoạt động chi nhánh khi thay đổi quy mô.
3. Các module Lịch hẹn (`Appointment`), Kho hàng (`SalesStockMovement`), Đơn hàng (`SalesOrder`), Nhân sự (`Employee`) đều hỗ trợ lọc và phân tách theo `branchId`.

API xóa/ngừng dùng chi nhánh phải theo hành vi service và ràng buộc dữ liệu; không mặc định xóa cascade mọi lịch hẹn/kho/nhân viên.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Tên chi nhánh, địa chỉ, thông tin định vị.
* **Đầu ra (Output)**: Danh sách `Branch` thuộc `Organization`.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Không cho xóa chi nhánh đang ràng buộc dữ liệu lịch sử quan trọng mà chuyển sang trạng thái ngưng hoạt động.

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, tạo/sửa/ngừng chi nhánh bắt buộc settings.manage bằng RequirePermissionsEnforced, cả khi HRM chạy shadow mode. ID chi nhánh vẫn bị ràng buộc tổ chức ở service. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-019 (Phòng/Giường Spa), FLOW-021 (Kho chi nhánh), FLOW-054 (Nhân sự chi nhánh)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/settings`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/organizations/branches` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L32) |
| `POST /api/v1/organizations/branches` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L37) |
| `PATCH /api/v1/organizations/branches/:id` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L44) |
| `DELETE /api/v1/organizations/branches/:id` | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L55) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-008](../Test-Design/flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | [Mục lục Flow](./README.md) | [FLOW-009 →](./FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md)
