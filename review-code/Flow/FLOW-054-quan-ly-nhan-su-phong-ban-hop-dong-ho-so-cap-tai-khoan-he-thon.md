# [FLOW-054] Quản lý Nhân sự, Phòng ban, Hợp đồng, Hồ sơ & Cấp tài khoản Hệ thống

> **Tầng nghiệp vụ**: TẦNG 14: QUẢN TRỊ NHÂN SỰ (HRM), CA KÍP, CHẤM CÔNG & CÔNG VIỆC  
> **Mã định danh**: FLOW-054; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-008 (Chi nhánh `Branch`) & FLOW-009 (Vai trò RBAC `Role`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Quản trị Nhân sự (HR) / Quản lý tổ chức

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/hrm/employees`, `/hrm/employees/[id]`, `/employees`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `Department`, `Employee`, `EmploymentContract`, `EmployeeDocument`, `EmployeeAccountInvite`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khởi tạo cơ cấu phòng ban (`POST /hrm/departments`).
2. Tạo hồ sơ nhân viên (`POST /hrm/employees`): thông tin cá nhân, mã nhân viên, chi nhánh, phòng ban, chức danh.
3. Khai báo hợp đồng lao động qua API có quyền riêng `hrm.contract.read/write`. Tải tài liệu lên qua `documents/upload`; tải file nội bộ qua `GET /hrm/documents/:id/download` có JWT, kiểm tra tổ chức, quyền hiện tại và trạng thái tài liệu. Các URL trực tiếp `/uploads/hrm/*`, kể cả chữ ký cũ, bị chặn.
4. Cấp tài khoản đăng nhập hệ thống cho nhân viên (`POST /hrm/employees/:id/account`), đặt lại mật khẩu (`account/reset-password`) hoặc ngừng kích hoạt khi nghỉ việc (`deactivate`).

Nhân sự có list/detail/update/deactivate, hợp đồng, document upload/download theo API, account/reset password và department. Thu hồi tài khoản/nhân viên cần xem ảnh hưởng membership/task trong FLOW-064/075; không tự chuyển chủ mọi task.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Hồ sơ nhân sự, hợp đồng, phòng ban, vai trò tài khoản.
* **Đầu ra (Output)**: Hồ sơ `Employee` hoàn chỉnh và tài khoản truy cập hệ thống.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* API nhân viên dùng danh sách trường User được phép trả về; không trả passwordHash hoặc hợp đồng/lương kèm hồ sơ cơ bản. Hợp đồng dùng API đọc riêng.
* Tài liệu nội bộ yêu cầu `hrm.document.read` (hoặc OWNER/SUPER_ADMIN trong cùng tổ chức); chính chủ không tự có quyền đọc nếu thiếu quyền này. Tải xuống đọc lại quyền từ DB, từ chối tài liệu đã lưu trữ và đường dẫn ngoài thư mục tổ chức. Route hợp đồng đọc và tài liệu vẫn kiểm tra quyền khi HRM chạy chế độ shadow.
* Liên kết ngoài chỉ nhận HTTPS hợp lệ và không được ký như upload nội bộ. Đường dẫn upload đã có phải thuộc tài liệu của đúng tổ chức/nhân viên. Xem [báo cáo sửa mục 1–4](../SECURITY-FIXES-1-4-2026-12-10.md).

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, reset mật khẩu/ngừng nhân sự thu hồi session, legacy token, login challenge và link PASSWORD_RESET trong cùng transaction. Áp dụng cả PATCH inactive/TERMINATED và API employees cũ. Tác động tài khoản liên kết cần hrm.account.manage và không vượt cấp bậc; không tự vô hiệu hóa tài khoản đang dùng. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-029 (Nhân viên nhận Lead), FLOW-031 (KTV nhận lịch hẹn), FLOW-055, FLOW-057

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/employees`, `/hrm/employees/[id]`, `/hrm/employees`, `/hrm`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/employees` | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L31) |
| `GET /api/v1/employees/:id/performance` | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L37) |
| `GET /api/v1/employees/:id` | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L47) |
| `POST /api/v1/employees` | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L53) |
| `PATCH /api/v1/employees/:id` | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L66) |
| `DELETE /api/v1/employees/:id` | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L81) |
| `PATCH /api/v1/hrm/contracts/:id` | [apps/api/src/hrm/hrm-contracts.controller.ts](../../apps/api/src/hrm/hrm-contracts.controller.ts#L17) |
| `GET /api/v1/hrm/departments` | [apps/api/src/hrm/hrm-departments.controller.ts](../../apps/api/src/hrm/hrm-departments.controller.ts#L17) |
| `POST /api/v1/hrm/departments` | [apps/api/src/hrm/hrm-departments.controller.ts](../../apps/api/src/hrm/hrm-departments.controller.ts#L23) |
| `GET /api/v1/hrm/documents/:id/download` | [apps/api/src/hrm/hrm-documents.controller.ts](../../apps/api/src/hrm/hrm-documents.controller.ts#L17) |
| `DELETE /api/v1/hrm/documents/:id` | [apps/api/src/hrm/hrm-documents.controller.ts](../../apps/api/src/hrm/hrm-documents.controller.ts#L34) |
| `GET /api/v1/hrm/employees` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L46) |
| `POST /api/v1/hrm/employees` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L52) |
| `POST /api/v1/hrm/employees/:id/deactivate` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L65) |
| `POST /api/v1/hrm/employees/:id/account` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L79) |
| `POST /api/v1/hrm/employees/:id/account/reset-password` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L94) |
| `GET /api/v1/hrm/employees/:id/contracts` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L109) |
| `POST /api/v1/hrm/employees/:id/contracts` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L115) |
| `GET /api/v1/hrm/employees/:id/documents` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L129) |
| `POST /api/v1/hrm/employees/:id/documents/upload` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L135) |
| `POST /api/v1/hrm/employees/:id/documents` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L159) |
| `PATCH /api/v1/hrm/employees/:id` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L174) |
| `GET /api/v1/hrm/employees/:id` | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L189) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-054](../Test-Design/flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [Mục lục Flow](./README.md) | [FLOW-055 →](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md)
