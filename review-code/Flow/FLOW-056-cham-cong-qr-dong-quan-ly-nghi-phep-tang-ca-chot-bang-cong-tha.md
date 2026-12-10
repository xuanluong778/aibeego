# [FLOW-056] Chấm công QR Động, Quản lý Nghỉ phép/Tăng ca & Chốt Bảng công Tháng

> **Tầng nghiệp vụ**: TẦNG 14: QUẢN TRỊ NHÂN SỰ (HRM), CA KÍP, CHẤM CÔNG & CÔNG VIỆC  
> **Mã định danh**: FLOW-056; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-055 (Đã có lịch phân ca `ShiftAssignment`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Nhân viên + Quản lý duyệt đơn + Kế toán/HR

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/hrm/attendance`, `/hrm/leave`, `/hrm`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AttendanceQrToken`, `AttendancePunch`, `AttendanceDay`, `AttendanceAdjustment`, `LeaveRequest`, `OvertimeRequest`, `TimesheetPeriod`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. **Chấm công QR**: Quầy lễ tân hiển thị mã QR động (`POST /hrm/attendance/qr-tokens`, tự làm mới định kỳ). Nhân viên quét mã QR qua `/hrm/attendance` -> `POST /hrm/attendance/punch` (kiểm tra token hợp lệ, GPS chi nhánh và đối chiếu ca làm việc `ShiftAssignment` tạo `AttendanceDay`).
2. **Nghỉ phép & Tăng ca**: Nhân viên gửi đơn xin nghỉ (`LeaveRequest`, kiểm tra số phép tồn `leave-requests/balance`) hoặc đơn tăng ca (`OvertimeRequest`) -> Quản lý duyệt (`approve`/`reject`).
3. **Chốt công**: HR rà soát điều chỉnh ngày công (`days/:id/correct`, `adjustments`), xuất Excel (`days/export`) và khóa kỳ bảng công tháng (`POST /hrm/timesheet-periods/:id/lock`).

OT dùng `/hrm/overtime-requests`, nghỉ phép có attachment/balance/cancel; điều chỉnh công qua `/hrm/attendance/adjustments`, không phải `/days/:id/adjustments`. Khóa kỳ chặn sửa theo service, unlock cần quyền và audit.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Lượt quét mã QR (IN/OUT), đơn nghỉ phép/tăng ca, điều chỉnh công.
* **Đầu ra (Output)**: Bảng chấm công kỳ `TimesheetPeriod` đã khóa phục vụ tính lương.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* QR token ngắn hạn chống chụp ảnh chấm công hộ; khi `TimesheetPeriod` đã `lock` thì không cho sửa công trái phép.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-059 (Chi lương nhân viên vào sổ Tài chính)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/hrm/attendance`, `/hrm/leave`, `/hrm`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/hrm/attendance/days/export` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L25) |
| `GET /api/v1/hrm/attendance/days` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L38) |
| `GET /api/v1/hrm/attendance/today` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L44) |
| `POST /api/v1/hrm/attendance/punch` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L50) |
| `POST /api/v1/hrm/attendance/days/:id/correct` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L65) |
| `POST /api/v1/hrm/attendance/adjustments` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L81) |
| `GET /api/v1/hrm/attendance/qr-tokens` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L96) |
| `POST /api/v1/hrm/attendance/qr-tokens` | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L102) |
| `GET /api/v1/hrm/leave-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L40) |
| `GET /api/v1/hrm/leave-requests/balance` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L46) |
| `POST /api/v1/hrm/leave-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L52) |
| `GET /api/v1/hrm/leave-requests/:id/attachment` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L77) |
| `POST /api/v1/hrm/leave-requests/:id/approve` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L94) |
| `POST /api/v1/hrm/leave-requests/:id/reject` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L110) |
| `POST /api/v1/hrm/leave-requests/:id/cancel` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L126) |
| `GET /api/v1/hrm/overtime-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L148) |
| `POST /api/v1/hrm/overtime-requests` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L154) |
| `POST /api/v1/hrm/overtime-requests/:id/approve` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L169) |
| `POST /api/v1/hrm/overtime-requests/:id/reject` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L185) |
| `POST /api/v1/hrm/overtime-requests/:id/cancel` | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L201) |
| `GET /api/v1/hrm/timesheet-periods` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L21) |
| `POST /api/v1/hrm/timesheet-periods` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L27) |
| `POST /api/v1/hrm/timesheet-periods/:id/lock` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L40) |
| `POST /api/v1/hrm/timesheet-periods/:id/unlock` | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L49) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/hrm-attendance.ts](../../apps/worker/src/processors/hrm-attendance.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-056](../Test-Design/flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [Mục lục Flow](./README.md) | [FLOW-057 →](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md)
