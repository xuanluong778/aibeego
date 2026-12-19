# [FLOW-010] Kích hoạt Dùng thử, Đăng ký Gói cước & Kiểm soát Hạn ngạch (Subscription)

> **Tầng nghiệp vụ**: TẦNG 2: TỔ CHỨC, CHI NHÁNH, RBAC & GÓI CƯỚC / CREDIT  
> **Mã định danh**: FLOW-010; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Chủ doanh nghiệp / Billing Engine

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/pricing`, `/finance-billing`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Interceptors & Models**: `SubscriptionEntitlementInterceptor`, `SubscriptionPlan`, `Subscription`, `TrialSetting`, `TrialClaim`, `PaymentOrder`, `PlanUsage`.

- [BillingService](../../apps/api/src/billing/billing.service.ts), [PricingPlanOverview](../../apps/web/src/components/billing/pricing-plan-overview.tsx), [trang pricing](../../apps/web/src/app/%28app%29/pricing/page.tsx).

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Vào `/pricing`, tải plans/subscription/entitlements/trial status. Giao diện `PricingPlanOverview` trình bày các hạng và chu kỳ 1/6/12 tháng từ dữ liệu gói, bảng so sánh khác biệt và số tháng tặng theo chính sách shared.
2. Nếu đủ điều kiện, kích hoạt trial theo kiểm tra service/fingerprint. Không suy quyền dùng thử từ việc nhìn thấy nút trên UI.
3. Chọn planId tạo PaymentOrder; hiển thị QR, nội dung chuyển khoản, số tiền và hạn thanh toán. Người dùng có thể hủy đơn còn được phép, xem lại lịch sử đơn qua `/finance-billing`.
4. Poll đơn; khi PAID, hiển thị xác nhận thành công và invalidate subscription/orders/entitlements/credits. Quyền sử dụng thực tế do backend tính, không lấy modal thành công làm nguồn quyền.
5. Gia hạn/đổi hạng tuân theo thuật toán subscription hiện hành: gói mua có thể được xếp lịch sau thời hạn đã mua. UI thể hiện gói hiện tại và scheduled; không khẳng định đổi hạng nào cũng có hiệu lực tức thì.
6. Kiểm tra feature, quota tài nguyên, storage và thành viên cộng tác tại interceptor/PlanPolicy/service tương ứng. Credit tháng được cấp theo kỳ thực tế, không cấp trước toàn bộ năm (FLOW-011).

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Lựa chọn `planId` hoặc kích hoạt Trial.
* **Đầu ra (Output)**: `Subscription` trạng thái `ACTIVE`/`TRIALING`, cập nhật `entitlements` và `PlanUsage`.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Mỗi tổ chức/chủ thể chỉ claim dùng thử theo quy định `TrialSetting`; tự động hết hạn `PaymentOrder` quá hạn.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-011, FLOW-023, FLOW-038, FLOW-047

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/finance-billing`, `/pricing`, `/payment-policy`, `/refund-policy`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/billing/plans` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L41) |
| `GET /api/v1/billing/subscription` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L46) |
| `GET /api/v1/billing/entitlements` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L63) |
| `GET /api/v1/billing/trial/status` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L71) |
| `POST /api/v1/billing/trial/activate` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L89) |
| `POST /api/v1/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L100) |
| `GET /api/v1/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L112) |

**Xử lý nền / điểm vào dùng chung**:

- [packages/database/src/gift-entitlements.ts](../../packages/database/src/gift-entitlements.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-010](../Test-Design/flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-009](./FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) | [Mục lục Flow](./README.md) | [FLOW-011 →](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md)
