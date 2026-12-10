# [FLOW-005] Quên Mật khẩu, Xác minh Email & Đặt lại Mật khẩu

> **Tầng nghiệp vụ**: TẦNG 1: ĐỊNH DANH, XÁC THỰC & BẢO MẬT PHIÊN (IAM)  
> **Mã định danh**: FLOW-005; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-003 (Tài khoản `User` tồn tại trong hệ thống).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người dùng bị mất mật khẩu / Chưa xác minh email

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `User`, `AuthToken`, `AuthSession`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng nhập email tại màn hình Quên mật khẩu -> `POST /auth/forgot-password`.
2. Hệ thống sinh `AuthToken` một lần có thời hạn ngắn, lưu hash token vào DB và gửi email chứa link khôi phục.
3. Người dùng mở link, nhập mật khẩu mới -> `POST /auth/reset-password`.
4. API kiểm tra token hợp lệ/chưa dùng, cập nhật mật khẩu hash mới, đánh dấu token đã dùng và vô hiệu hóa toàn bộ `AuthSession` cũ + xóa auth cache.
5. Tương tự, luồng `resend-verification` & `verify-email` cho phép xác minh lại email nếu chưa kích hoạt.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Email yêu cầu khôi phục; Token đặt lại + Mật khẩu mới.
* **Đầu ra (Output)**: Mật khẩu mới được lưu, các phiên đăng nhập cũ bị đăng xuất cưỡng bức.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Trả thông báo chung chung khi email không tồn tại (tránh dò email người dùng); token dùng 1 lần duy nhất.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-004

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Điểm vào**: API, hạ tầng hoặc kiểm soát dùng chung; không có trang độc lập được ánh xạ.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/auth/forgot-password` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L229) |
| `POST /api/v1/auth/reset-password` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L234) |
| `POST /api/v1/auth/verify-email` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L239) |
| `POST /api/v1/auth/resend-verification` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L244) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-005](../Test-Design/flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | [Mục lục Flow](./README.md) | [FLOW-006 →](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md)
