# [FLOW-031] Đặt Lịch Hẹn Dịch vụ Spa & Kiểm tra Xung đột Phòng/Giường/Kỹ thuật viên

> **Tầng nghiệp vụ**: TẦNG 7: ĐẶT LỊCH HẸN & VẬN HÀNH DỊCH VỤ SPA  
> **Mã định danh**: FLOW-031; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-019 (Dịch vụ, Phòng, Giường), FLOW-028/030 (Khách hàng/Lead), FLOW-054 (Kỹ thuật viên).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Lễ tân / Nhân viên CSKH / Khách hàng

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/appointments`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Appointment`, `Service`, `SpaRoom`, `SpaBed`, `Employee`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Mở lịch `/appointments` theo ngày/tuần/tháng, lọc chi nhánh, nhân viên và trạng thái.
2. Tạo lịch với branchId, customerId hoặc leadId khi có, employeeId/serviceId, `scheduledAt`, `durationMinutes`, roomId/bedId/equipmentId, ghi chú và thông tin đặt cọc khi cần. Không dùng trường bắt buộc start/end tự đặt ngoài DTO.
3. Backend kiểm tra ownership và xung đột các tài nguyên qua AppointmentConflictService; sửa lịch và reschedule cũng phải kiểm tra lại.
4. Lưu lịch SCHEDULED và cập nhật sự kiện/audit/attribution/automation theo service. Một số liên kết dịch vụ/nhân viên/tài nguyên là optional trong DTO, không coi tất cả là bắt buộc.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Khách hàng, dịch vụ, chi nhánh, nhân viên, phòng/giường, khung giờ.
* **Đầu ra (Output)**: Lịch hẹn `Appointment` hợp lệ trên lịch vận hành.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Ràng buộc chống đặt trùng lịch KTV và giường dịch vụ.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-032

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/appointments`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/appointments` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L31) |
| `GET /api/v1/appointments/calendar` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L36) |
| `GET /api/v1/appointments/:id` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L46) |
| `POST /api/v1/appointments` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L51) |
| `PATCH /api/v1/appointments/:id` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L56) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-031](../Test-Design/flows/TD-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [Mục lục Flow](./README.md) | [FLOW-032 →](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md)
