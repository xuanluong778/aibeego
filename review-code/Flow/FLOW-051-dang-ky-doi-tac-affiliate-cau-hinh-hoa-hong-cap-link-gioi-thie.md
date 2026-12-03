# [FLOW-051] Đăng ký Đối tác Affiliate, Cấu hình Hoa hồng & Cấp Link Giới thiệu

> **Tầng nghiệp vụ**: TẦNG 13: TIẾP THỊ LIÊN KẾT (AFFILIATE MARKETING)  
> **Mã định danh**: FLOW-051; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

FLOW-004/007: tài khoản kinh doanh FULL và tổ chức hợp lệ; cấu hình affiliate toàn sàn. Không bắt buộc có đơn bán lẻ FLOW-035 trước khi tạo hồ sơ đối tác.

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Đối tác/CTV Affiliate + Admin quản trị Affiliate

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/affiliate`, `/admin/affiliate`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AffiliateProfile`, `AffiliateSetting`, `AffiliateAuditLog`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Admin cấu hình tỷ lệ hoa hồng mặc định, thời gian lưu cookie và ngưỡng rút tối thiểu (`GET/PATCH /admin/affiliate/settings`).
2. Người dùng truy cập `/affiliate` (`GET /affiliate/me`) để lấy hồ sơ đối tác và mã/link giới thiệu cá nhân.
3. Admin quản lý danh sách đối tác (`admin/affiliate/partners`): kích hoạt/tạm khóa (`status`) hoặc thiết lập mức chiết khấu riêng cho KOL/đối tác lớn (`rate`).

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thông tin hồ sơ đối tác, cấu hình tỷ lệ hoa hồng.
* **Đầu ra (Output)**: `AffiliateProfile` trạng thái hoạt động kèm mã giới thiệu độc quyền.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Ghi nhật ký mọi thay đổi tỷ lệ/trạng thái vào `AffiliateAuditLog`.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-052

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/affiliate`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/admin/affiliate/overview` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L32) |
| `GET /api/v1/admin/affiliate/partners` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L37) |
| `PATCH /api/v1/admin/affiliate/partners/:id/status` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L42) |
| `PATCH /api/v1/admin/affiliate/partners/:id/rate` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L52) |
| `GET /api/v1/admin/affiliate/settings` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L132) |
| `PATCH /api/v1/admin/affiliate/settings` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L137) |
| `GET /api/v1/admin/affiliate/audit-logs` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L146) |
| `GET /api/v1/affiliate/me` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L28) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [Mục lục Flow](./README.md) | [FLOW-052 →](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md)
