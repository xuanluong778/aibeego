# [FLOW-006] Quản lý Hồ sơ Cá nhân, Ngôn ngữ UI & Kiểm soát Phiên Đăng nhập

> **Tầng nghiệp vụ**: TẦNG 1: ĐỊNH DANH, XÁC THỰC & BẢO MẬT PHIÊN (IAM)  
> **Mã định danh**: FLOW-006; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-004 (Người dùng đã đăng nhập có `accessToken` hợp lệ).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người dùng đã đăng nhập

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `User`, `AuthSession`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Khi tải app, Frontend gọi `GET /auth/me` lấy thông tin hồ sơ, vai trò, danh sách quyền và `uiLocale` (`vi` / `en`).
2. Người dùng đổi ngôn ngữ giao diện (`PATCH /auth/locale`) -> cập nhật `user.uiLocale` và xóa auth cache.
3. Đổi mật khẩu chủ động (`POST /auth/change-password`): xác thực mật khẩu cũ trước khi cập nhật mật khẩu mới.
4. Đăng xuất phiên hiện tại (`POST /auth/logout`) hoặc thu hồi mọi phiên trên mọi thiết bị (`POST /auth/logout-all`).

5. Quản lý riêng từng thiết bị bằng `GET /auth/sessions` và `DELETE /auth/sessions/:id` theo FLOW-063. Chuyển ngữ cảnh workspace cộng tác thuộc FLOW-064, không đổi tổ chức chính trong hồ sơ.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Cài đặt `locale`, mật khẩu hiện tại/mới, yêu cầu thu hồi session.
* **Đầu ra (Output)**: Hồ sơ và trạng thái bảo mật phiên được đồng bộ tức thì.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Invalidating Redis auth cache ngay khi đổi mật khẩu, đổi locale hoặc logout-all.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Trải nghiệm cá nhân hóa đa ngôn ngữ trên toàn hệ thống

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/settings`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/auth/logout` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L206) |
| `POST /api/v1/auth/logout-all` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L220) |
| `POST /api/v1/auth/change-password` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L253) |
| `GET /api/v1/auth/me` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L269) |
| `PATCH /api/v1/auth/locale` | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L275) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | [Mục lục Flow](./README.md) | [FLOW-007 →](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md)
