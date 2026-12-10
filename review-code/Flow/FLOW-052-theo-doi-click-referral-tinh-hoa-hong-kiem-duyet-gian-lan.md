# [FLOW-052] Theo dõi Click/Referral, Tính Hoa hồng & Kiểm duyệt Gian lận

> **Tầng nghiệp vụ**: TẦNG 13: TIẾP THỊ LIÊN KẾT (AFFILIATE MARKETING)  
> **Mã định danh**: FLOW-052; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

FLOW-051 có mã giới thiệu; FLOW-003/004 gắn referral đăng ký; FLOW-012 có PaymentOrder thanh toán thuộc các loại được AffiliateService chấp nhận.

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người mua qua link + Hệ thống Tracking + Admin duyệt hoa hồng

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/affiliate`, `/admin/affiliate`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AffiliateClick`, `AffiliateReferral`, `AffiliateCommission`, `AffiliateFraudSignal`.

- [AffiliateService](../../apps/api/src/affiliate/affiliate.service.ts), [BillingService](../../apps/api/src/billing/billing.service.ts), [hold worker](../../apps/worker/src/processors/affiliate-hold.ts).

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Ghi nhận click theo ref với dữ liệu chống gian lận; gắn referral khi đăng ký/Google/OTP theo helper auth và quy tắc khóa referral.
2. Billing thông báo PaymentOrder PAID tới AffiliateService.onOrderPaid; tính hoa hồng theo cấu hình loại đơn, tỷ lệ, renewal/upgrade và idempotency orderId. Không coi đơn SalesOrder hoặc Payment dịch vụ là nguồn hoa hồng tự động.
3. Tín hiệu IP/fingerprint/quan hệ tài khoản có thể dẫn đến MANUAL_REVIEW hoặc nhánh chống tự giới thiệu theo service; không kết luận mọi trùng IP đều bị từ chối ngay.
4. Admin duyệt/thu hồi theo trạng thái; hold job chuyển hoa hồng đủ điều kiện sang khả dụng. Admin gift/force reprocess có nhánh skipCommission; tránh phát sinh hoa hồng lần hai.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Click ref link, đơn hàng quy đổi hợp lệ.
* **Đầu ra (Output)**: Số dư hoa hồng được duyệt khả dụng cho đối tác.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Phát hiện self-referral / trùng IP qua `AffiliateFraudSignal`; hỗ trợ `reverse` hoa hồng khi đơn hàng hoàn trả.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-053

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/affiliate`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/admin/affiliate/referrals` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L53) |
| `GET /api/v1/admin/affiliate/commissions` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L58) |
| `POST /api/v1/admin/affiliate/commissions/:id/approve` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L63) |
| `POST /api/v1/admin/affiliate/commissions/:id/reverse` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L73) |
| `GET /api/v1/admin/affiliate/fraud` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L118) |
| `POST /api/v1/affiliate/track` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L16) |
| `GET /api/v1/affiliate/referrals` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L30) |
| `GET /api/v1/affiliate/commissions` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L44) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/affiliate-hold.ts](../../apps/worker/src/processors/affiliate-hold.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-052](../Test-Design/flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [Mục lục Flow](./README.md) | [FLOW-053 →](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md)
