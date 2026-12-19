# [FLOW-062] Quản trị Siêu cấp Toàn sàn (`Platform Admin`): Tenant, Billing, Credit Costs & Jobs

> **Tầng nghiệp vụ**: TẦNG 15: TÀI CHÍNH, MỤC TIÊU KINH DOANH & QUẢN TRỊ TOÀN SÀN  
> **Mã định danh**: FLOW-062; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-002 & FLOW-004 (Tài khoản sở hữu quyền `SUPER_ADMIN` toàn hệ thống).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Platform Super Admin (Quản trị viên hệ thống AiBeego)

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/admin`, `/admin/organizations`, `/admin/users`, `/admin/users/[id]`, `/admin/subscriptions`, `/admin/billing`, `/admin/credits`, `/admin/credit-costs`, `/admin/usage`, `/admin/integrations`, `/admin/jobs`, `/admin/audit`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Controllers**: `platform-admin.controller.ts`, `credit-costs-admin.controller.ts`, `billing.controller.ts` (`/admin/billing/*`).

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Super Admin truy cập `/admin` giám sát sức khỏe toàn bộ nền tảng SaaS (`overview`, `usage`, `integrations/health`).
2. Quản lý các Tổ chức (`organizations`) và Người dùng (`users`): kích hoạt/khóa, cưỡng bức đăng xuất (`force-logout`), tặng thời gian sử dụng (`gift-time`), xóa mềm (`soft-delete`).
3. Quản lý Gói cước & Thanh toán toàn sàn: gia hạn (`extend`), nâng cấp gói 12 tháng (`upgrade-12m`), duyệt/xử lý lại giao dịch SePAY lỗi (`admin/billing/*`) và điều chỉnh bảng giá Credit AI (`admin/credit-costs`).
4. Giám sát và chạy lại các tác vụ nền bị lỗi (`GET /admin/jobs/failed` -> `POST /admin/jobs/:type/:id/retry`) và tra cứu nhật ký hệ thống (`admin/audit-logs`).

5. Work operations theo tenant tại FLOW-075 có danh sách job/outbox, công tắc và phục hồi chủ riêng; không đồng nhất với `/admin/jobs` quản trị queue toàn sàn. Trial settings trong billing admin và quản trị nội dung ngành hàng có API chuyên biệt theo mục 8 của Flow tương ứng.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Lệnh quản trị cấp nền tảng từ Super Admin.
* **Đầu ra (Output)**: Toàn bộ hệ thống SaaS vận hành ổn định, an toàn và hỗ trợ khách hàng kịp thời.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Yêu cầu quyền `SUPER_ADMIN` nghiêm ngặt; mọi hành động can thiệp tenant đều lưu dấu vết trong `AuditLog`.

Sau bản sửa bảo mật 5–9 ngày 10/12/2026, khóa tổ chức thu hồi mọi thế hệ phiên, chặn legacy và login challenge trong cùng transaction; mở lại không hồi sinh phiên cũ. Sau commit phát tín hiệu ngắt socket trong tổ chức qua realtime bridge. Xem [báo cáo và flow kiểm thử 5–9](../SECURITY-FIXES-5-9-2026-12-10.md).

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: Vận hành & mở rộng toàn nền tảng AiBeego SaaS

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/admin/affiliate`, `/admin/audit`, `/admin/billing`, `/admin/credit-costs`, `/admin/credits`, `/admin/integrations`, `/admin/jobs`, `/admin/organizations`, `/admin`, `/admin/subscriptions`, `/admin/usage`, `/admin/users/[id]`, `/admin/users`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/admin/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L142) |
| `GET /api/v1/admin/billing/transactions` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L148) |
| `POST /api/v1/admin/billing/transactions/:id/reprocess` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L154) |
| `GET /api/v1/admin/billing/subscriptions` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L165) |
| `POST /api/v1/admin/billing/orders/review` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L179) |
| `GET /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L195) |
| `POST /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L201) |
| `GET /api/v1/admin/organizations/:organizationId/gifts` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L12) |
| `POST /api/v1/admin/organizations/:organizationId/gifts/preview` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L15) |
| `POST /api/v1/admin/organizations/:organizationId/gifts/confirm` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L24) |
| `POST /api/v1/admin/organizations/:organizationId/gifts/:giftId/revoke` | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L33) |
| `GET /api/v1/admin/credit-costs` | [apps/api/src/platform-admin/credit-costs-admin.controller.ts](../../apps/api/src/platform-admin/credit-costs-admin.controller.ts#L15) |
| `PATCH /api/v1/admin/credit-costs/:featureCode` | [apps/api/src/platform-admin/credit-costs-admin.controller.ts](../../apps/api/src/platform-admin/credit-costs-admin.controller.ts#L20) |
| `GET /api/v1/admin/overview` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L39) |
| `GET /api/v1/admin/organizations` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L44) |
| `GET /api/v1/admin/organizations/:id` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L49) |
| `PATCH /api/v1/admin/organizations/:id/status` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L54) |
| `GET /api/v1/admin/users` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L64) |
| `GET /api/v1/admin/users/:id` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L69) |
| `PATCH /api/v1/admin/users/:id/status` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L74) |
| `POST /api/v1/admin/users/:id/force-logout` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L84) |
| `POST /api/v1/admin/users/:id/soft-delete` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L95) |
| `POST /api/v1/admin/users/:id/gift-time` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L107) |
| `GET /api/v1/admin/subscriptions` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L118) |
| `GET /api/v1/admin/subscriptions/:id` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L123) |
| `POST /api/v1/admin/subscriptions/:id/extend` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L128) |
| `POST /api/v1/admin/subscriptions/:id/upgrade-12m` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L138) |
| `GET /api/v1/admin/usage` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L148) |
| `GET /api/v1/admin/integrations/health` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L153) |
| `GET /api/v1/admin/jobs/failed` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L158) |
| `POST /api/v1/admin/jobs/:type/:id/retry` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L163) |
| `GET /api/v1/admin/audit-logs` | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L174) |

**Xử lý nền / điểm vào dùng chung**:

- [packages/database/src/gift-credit.ts](../../packages/database/src/gift-credit.ts)
- [packages/database/src/gift-entitlements.ts](../../packages/database/src/gift-entitlements.ts)
- [apps/api/src/platform-admin/admin-gifts.service.ts](../../apps/api/src/platform-admin/admin-gifts.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-062](../Test-Design/flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [Mục lục Flow](./README.md) | [FLOW-063 →](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md)
