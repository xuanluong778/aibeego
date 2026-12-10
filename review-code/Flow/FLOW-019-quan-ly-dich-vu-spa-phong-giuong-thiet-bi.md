# [FLOW-019] Quản lý Dịch vụ Spa, Phòng, Giường & Thiết bị (Services & Facilities)

> **Tầng nghiệp vụ**: TẦNG 4: DANH MỤC SẢN PHẨM, DỊCH VỤ SPA & QUẢN TRỊ KHO  
> **Mã định danh**: FLOW-019; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-008 (Đã có Chi nhánh `Branch`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản lý chi nhánh Spa / Thẩm mỹ viện

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/appointments`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Service`, `SpaRoom`, `SpaBed`, `SpaEquipment`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. `GET /appointments/services` cung cấp dữ liệu lựa chọn dịch vụ; service trả thông tin danh mục dùng trong lịch hẹn.
2. Schema có Service, SpaRoom, SpaBed, SpaEquipment và API tạo/sửa lịch hẹn nhận các ID tài nguyên; tenant ownership và kiểm tra xung đột sử dụng dữ liệu này.
3. Chưa tìm thấy controller CRUD độc lập cho dịch vụ/phòng/giường/thiết bị trong source hiện tại. Vì vậy không mô tả người dùng đã có màn hình/API khai báo các danh mục này; dữ liệu phải có sẵn từ seed hoặc quy trình quản trị dữ liệu hiện hành trước khi chọn trong lịch hẹn.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Danh sách dịch vụ, thời lượng, giá, danh sách phòng & giường theo chi nhánh.
* **Đầu ra (Output)**: Cấu trúc `Service`, `SpaRoom`, `SpaBed` sẵn sàng đặt lịch.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

Kiểm tra tài nguyên cùng tổ chức trước khi dùng. Việc tồn tại model không chứng minh có CRUD trên web; đây là khoảng trống chức năng cần phân biệt với khoảng trống tài liệu.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-023 (Landing Page dịch vụ), FLOW-031 (Đặt lịch hẹn Spa), FLOW-033 (Đơn dịch vụ)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/appointments`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/appointments/services` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L41) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-019](../Test-Design/flows/TD-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [Mục lục Flow](./README.md) | [FLOW-020 →](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md)
