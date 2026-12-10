# [FLOW-055] Chính sách Ca làm việc (`WorkShiftPolicy`) & Lịch Phân ca (`ShiftAssignment`)

> **Tầng nghiệp vụ**: TẦNG 14: QUẢN TRỊ NHÂN SỰ (HRM), CA KÍP, CHẤM CÔNG & CÔNG VIỆC  
> **Mã định danh**: FLOW-055; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-054 (Đã có danh sách Nhân viên `Employee`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Trưởng ca / Quản lý chi nhánh / HR

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/hrm/shifts`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `WorkShiftPolicy`, `WorkShiftPolicyVersion`, `ShiftAssignment`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Cấu hình chính sách ca (`WorkShiftPolicy`): giờ bắt đầu, giờ kết thúc, thời gian nghỉ giữa ca, số phút ân hạn đi muộn/về sớm (mỗi lần sửa tạo `WorkShiftPolicyVersion` giữ lịch sử cho bảng công cũ).
2. Lập lịch phân ca cho nhân viên trên giao diện lịch (`/hrm/shifts`, API `shift-assignments/calendar`) theo từng ngày hoặc xếp hàng loạt (`POST /hrm/shift-assignments/bulk`).
3. Kích hoạt hoặc tạm ngưng chính sách ca không còn sử dụng.

Có lịch phân ca, bulk, sửa/xóa và activate/deactivate policy; bản ghi policy version giữ quy tắc tính công cũ. Kiểm tra ngày/chi nhánh/nhân viên và xung đột phân ca trước ghi hàng loạt.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Khung giờ ca làm việc, danh sách nhân viên và ngày trực.
* **Đầu ra (Output)**: Lịch phân ca `ShiftAssignment` rõ ràng làm chuẩn đối chiếu chấm công.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Phiên bản hóa `WorkShiftPolicyVersion` để sửa giờ ca hôm nay không làm sai lệch công của tháng trước.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-056 (Chấm công QR đối chiếu đúng ca)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/hrm/shifts`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/hrm/shift-assignments/calendar` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L33) |
| `GET /api/v1/hrm/shift-assignments` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L39) |
| `POST /api/v1/hrm/shift-assignments` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L45) |
| `POST /api/v1/hrm/shift-assignments/bulk` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L60) |
| `PATCH /api/v1/hrm/shift-assignments/:id` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L75) |
| `DELETE /api/v1/hrm/shift-assignments/:id` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L91) |
| `GET /api/v1/hrm/shift-policies` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L27) |
| `POST /api/v1/hrm/shift-policies` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L40) |
| `GET /api/v1/hrm/shift-policies/:id` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L55) |
| `PATCH /api/v1/hrm/shift-policies/:id` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L61) |
| `POST /api/v1/hrm/shift-policies/:id/deactivate` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L77) |
| `POST /api/v1/hrm/shift-policies/:id/activate` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L92) |
| `DELETE /api/v1/hrm/shift-policies/:id` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L103) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-055](../Test-Design/flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [Mục lục Flow](./README.md) | [FLOW-056 →](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md)
