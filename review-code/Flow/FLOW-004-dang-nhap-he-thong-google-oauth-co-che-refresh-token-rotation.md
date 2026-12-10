# [FLOW-004] Đăng nhập Hệ thống, Google OAuth & Cơ chế Refresh Token Rotation

> **Tầng nghiệp vụ**: TẦNG 1: ĐỊNH DANH, XÁC THỰC & BẢO MẬT PHIÊN (IAM)  
> **Mã định danh**: FLOW-004; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-003 (Đã có tài khoản `User` hợp lệ).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người dùng / Quản trị viên / Nhân viên

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/login` (`apps/web/src/app/(auth)/login`).
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `User`, `AuthSession` (kèm `rotation_root_id`), `LoginAttempt`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng đăng nhập qua Email/Mật khẩu (`POST /auth/login`) hoặc nút Google Sign-In (`POST /auth/google` xác thực ID Token qua `google-auth-library`).
2. Hệ thống ghi nhận IP (`client-ip.decorator.ts`), kiểm tra bảng `LoginAttempt` chống tấn công Brute-Force.
3. Xác thực mật khẩu `bcrypt.compare` và kiểm tra trạng thái `User`/`Organization` không bị khóa.
4. `AuthService.issueTokens()` tạo `accessToken` (JWT 15m) và `refreshToken` (JWT 7d), lưu `AuthSession` kèm `rotation_root_id` bằng `$executeRaw` để theo dõi chuỗi xoay vòng token.
5. Trả `accessToken` + thiết lập HttpOnly Cookie `refreshToken`. Khi `accessToken` hết hạn, Frontend gọi `POST /auth/refresh` để đổi cặp token mới cùng `rotationRootId`.

6. Nếu đăng nhập gặp `SESSION_LIMIT_REACHED`, xử lý challenge và chọn thiết bị cần thu hồi theo FLOW-063 rồi mới hoàn tất cấp phiên mới. Giới hạn lấy từ chính sách gói/workspace tài trợ, không áp cố định cho tất cả tài khoản.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Email + Password hoặc Google OAuth Token.
* **Đầu ra (Output)**: `accessToken`, HttpOnly `refreshToken`, context `user` + `organizationId` + `permissions`.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Phát hiện tái sử dụng refresh token cũ (token reuse detection) -> thu hồi toàn bộ chuỗi phiên có cùng `rotation_root_id`.

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, access/refresh/cấp phiên kiểm danh tính User, tổ chức và Employee liên kết còn hoạt động từ DB. Khóa/mở lại tổ chức thu hồi phiên cũ; dữ liệu cache User không bỏ qua kiểm tra này. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Toàn bộ phân hệ nghiệp vụ từ Tầng 2 đến Tầng 15

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/login`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/auth/login` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L135) |
| `POST /api/v1/auth/google` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L146) |
| `POST /api/v1/auth/refresh` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L181) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-004](../Test-Design/flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) | [Mục lục Flow](./README.md) | [FLOW-005 →](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md)
