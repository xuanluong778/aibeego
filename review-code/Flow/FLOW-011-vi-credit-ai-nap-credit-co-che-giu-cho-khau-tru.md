# [FLOW-011] Ví Credit AI: Nạp Credit & Cơ chế Giữ chỗ / Khấu trừ (Reserve-Commit-Release)

> **Tầng nghiệp vụ**: TẦNG 2: TỔ CHỨC, CHI NHÁNH, RBAC & GÓI CƯỚC / CREDIT  
> **Mã định danh**: FLOW-011; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-010 (Tổ chức có ví `CreditWallet` và gói cước).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Người dùng tính năng AI / `CreditContextInterceptor`

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/credits`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Interceptors & Models**: `CreditContextInterceptor`, `OpenaiService`, `CreditWallet`, `CreditPackage`, `CreditFeaturePricing`, `CreditTransaction`.

- [CreditLedger](../../packages/database/src/credit-ledger.ts), [kiểu credit shared](../../packages/shared/src/credit.ts), [WorkAiService](../../apps/api/src/work-management/work-ai.service.ts).

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Xem `balance`, `reservedBalance`, `planBalance`, `purchasedBalance`, bảng giá và lịch sử. Không cộng lại planBalance vào balance như một ví thứ hai.
2. Mua thêm CreditPackage qua billing/SePAY (FLOW-012). Credit mua thêm được phân biệt với phần theo gói, không bị hết kỳ cùng credit tháng.
3. `CreditLedger` làm mới credit gói theo tháng một cách lazy dưới khóa ví: hết hạn phần dư gói cũ và cấp allowance kỳ mới, có idempotency. Mua gói năm không đồng nghĩa cấp toàn bộ credit năm một lần.
4. Trước cuộc gọi AI có tính phí, reserve chuyển phần khả dụng sang reserved và lưu dấu nguồn/kỳ của phần credit gói đã giữ. Thành công commit; lỗi trước commit release.
5. Khi release qua biên kỳ, chỉ hoàn phần credit gói đủ điều kiện của kỳ; không hồi sinh hạn mức tháng cũ. Ledger dùng idempotency/referenceId để tránh charge/hoàn trùng.
6. Work AI có thêm policy, ngân sách tổ chức/thành viên và request key của FLOW-070, vẫn dùng ví của workspace. Nếu ledger đã commit rồi lỗi ở bước sau, phải phản ánh số đã charge theo ledger.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: `creditPackageId` khi mua hoặc `featureCode` khi tiêu thụ AI.
* **Đầu ra (Output)**: Số dư `CreditWallet` chuẩn xác và nhật ký `CreditTransaction` minh bạch.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Cơ chế 2-phase Reserve/Commit/Release tránh mất tiền oan khi API AI lỗi hoặc timeout; chặn tác vụ ngay nếu `balance` không đủ.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-023 (AI Builder), FLOW-038 (Content AI), FLOW-039 (Video AI), FLOW-047 (RAG), FLOW-049 (AI Chat)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/credits`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/billing/credit-orders` | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L106) |
| `GET /api/v1/credits/balance` | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L16) |
| `GET /api/v1/credits/packages` | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L21) |
| `GET /api/v1/credits/pricing` | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L26) |
| `GET /api/v1/credits/history` | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L31) |

**Xử lý nền / điểm vào dùng chung**:

- [packages/database/src/gift-credit.ts](../../packages/database/src/gift-credit.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-011](../Test-Design/flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [Mục lục Flow](./README.md) | [FLOW-012 →](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md)
