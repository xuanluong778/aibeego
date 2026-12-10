# [FLOW-032] Xác nhận, Dời lịch, Nhắc lịch Tự động & Hoàn tất Dịch vụ

> **Tầng nghiệp vụ**: TẦNG 7: ĐẶT LỊCH HẸN & VẬN HÀNH DỊCH VỤ SPA  
> **Mã định danh**: FLOW-032; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-031 (Đã có lịch hẹn `Appointment`) & FLOW-015/016 (Kênh Zalo/Email nếu gửi nhắc tự động).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Lễ tân + Kỹ thuật viên + Hệ thống nhắc lịch

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/appointments`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Appointment`, `MessagingCampaign` / Reminder logs.

- [AppointmentsService](../../apps/api/src/appointments/appointments.service.ts), [worker jobs](../../apps/worker/src/processors/jobs.ts), `AppointmentStatus` trong schema.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Xác nhận lịch bằng status CONFIRMED; đổi thời gian qua reschedule và kiểm tra lại xung đột.
2. Các trạng thái schema hiện tại: SCHEDULED, CONFIRMED, ARRIVED, COMPLETED, CANCELLED, NO_SHOW. Không có CHECKED_IN/IN_PROGRESS trong AppointmentStatus.
3. Nút nhắc lịch thủ công hiện tạo AutomationLog với `result.simulated: true` và trả thông báo nhắc lịch giả lập. Scanner nhắc 24h/2h trong worker jobs cũng ghi log giả lập và phát realtime.
4. Muốn xác nhận đã gửi qua provider phải kiểm tra engine automation/messaging/email tương ứng và chứng cứ gửi; không suy ra đã gửi Zalo/email thật chỉ từ trạng thái SENT của log nhắc lịch giả lập.
5. Khi đổi status, đồng bộ lead pipeline/attribution và dispatch trigger cancellation/no-show theo service. Hoàn thành dịch vụ có thể tiếp tục tạo đơn FLOW-033; không khẳng định tự sinh đơn nếu không có thao tác/call tương ứng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thay đổi trạng thái / thời gian lịch hẹn hoặc lệnh gửi nhắc lịch.
* **Đầu ra (Output)**: Vòng đời lịch hẹn hoàn chỉnh, tỷ lệ đến đúng hẹn cao.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm soát state transition hợp lệ (`status-transitions.util.ts`); gửi nhắc lịch không vi phạm quiet hours.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-033 (Lập đơn thanh toán dịch vụ)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/appointments`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `PATCH /api/v1/appointments/:id/status` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L65) |
| `POST /api/v1/appointments/:id/reschedule` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L74) |
| `POST /api/v1/appointments/:id/remind` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L83) |
| `DELETE /api/v1/appointments/:id` | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L88) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/jobs.ts](../../apps/worker/src/processors/jobs.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-032](../Test-Design/flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [Mục lục Flow](./README.md) | [FLOW-033 →](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md)
