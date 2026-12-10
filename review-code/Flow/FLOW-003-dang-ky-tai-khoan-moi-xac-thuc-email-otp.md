# [FLOW-003] Đăng ký Tài khoản Mới & Xác thực Email OTP

> **Tầng nghiệp vụ**: TẦNG 1: ĐỊNH DANH, XÁC THỰC & BẢO MẬT PHIÊN (IAM)  
> **Mã định danh**: FLOW-003; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-002 (Đã có bảng `User`, `RegistrationOtp`, `Role`, `Organization`).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người dùng vãng lai / Chủ doanh nghiệp mới

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/register` (`apps/web/src/app/(auth)/register`).
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `User`, `RegistrationOtp`, `Organization`, `AuthSession`, `CreditWallet`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng nhập thông tin đăng ký trên `/register`: email, mật khẩu, tên và thông tin tổ chức cho tài khoản kinh doanh; nhánh cộng tác mang `invitationId` theo FLOW-064.
2. `POST /auth/register/send-otp` kiểm tra dữ liệu, hash mật khẩu, lưu phiên `RegistrationOtp` với thông tin đăng ký, code hash và thời hạn, rồi gửi OTP. Trả registrationId cho bước xác minh.
3. `POST /auth/register/resend-otp` xử lý gửi lại với cooldown/giới hạn. OTP sai/hết hạn/quá số lần thử có nhánh vô hiệu hóa phiên.
4. `POST /auth/register/verify-otp` nhận registrationId và OTP, đánh dấu dùng một lần, **tạo tài khoản và cấp token ngay ở bước xác minh thành công**. Không cần gọi thêm `/auth/register` sau verify.
5. Với tài khoản kinh doanh tạo tổ chức/User role OWNER và dữ liệu khởi tạo theo service; ghi audit, referral và hồ sơ affiliate khi áp dụng. Với invitation tạo WORK_ONLY theo helper cộng tác, không khởi tạo quyền chủ doanh nghiệp đầy đủ.
6. `POST /auth/register` là endpoint cũ đã bị đóng: trả 403 với mã `REGISTRATION_OTP_REQUIRED`, không tạo User/Organization hoặc cấp phiên. Cả đăng ký kinh doanh và cộng tác phải đi qua OTP; đăng nhập Google xác minh danh tính qua nhánh riêng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Email, mã OTP, mật khẩu, họ tên, thông tin doanh nghiệp ban đầu.
* **Đầu ra (Output)**: Bản ghi `User` đã xác thực email, `Organization` mới, cặp token đăng nhập.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra trùng email, giới hạn số lần nhập sai OTP, OTP hết hạn tự vô hiệu, dùng thử KHÔNG tự tính từ lúc đăng ký (chờ bấm kích hoạt ở FLOW-010).

Kiểm thử phân biệt OTP kinh doanh/cộng tác, gửi lại, verify lặp, email/slug đã tồn tại; rollback tạo user lỗi và quyền WORK_ONLY. Danh sách này là kịch bản đề xuất, chưa chạy trong lần sửa tài liệu.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-004, FLOW-007

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/register`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/auth/register` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L94) |
| `POST /api/v1/auth/register/send-otp` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L104) |
| `POST /api/v1/auth/register/resend-otp` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L110) |
| `POST /api/v1/auth/register/verify-otp` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L120) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-003](../Test-Design/flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-002](./FLOW-002-migration-database-schema-seed-du-lieu-he-thong-goc.md) | [Mục lục Flow](./README.md) | [FLOW-004 →](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md)
