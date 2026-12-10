# [FLOW-053] Cấu hình Tài khoản Nhận tiền, Yêu cầu Rút & Chi trả Hoa hồng

> **Tầng nghiệp vụ**: TẦNG 13: TIẾP THỊ LIÊN KẾT (AFFILIATE MARKETING)  
> **Mã định danh**: FLOW-053; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-052 (Đối tác có hoa hồng đã được duyệt đạt mức tối thiểu).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Đối tác Affiliate + Kế toán / Admin Affiliate

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/affiliate`, `/admin/affiliate`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AffiliatePayoutMethod`, `AffiliatePayoutRequest`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Đối tác khai báo thông tin ngân hàng nhận tiền (`POST /affiliate/payout-method`).
2. Đối tác tạo lệnh rút tiền (`POST /affiliate/payouts`) từ số dư hoa hồng khả dụng.
3. Admin xem danh sách lệnh rút (`admin/affiliate/payouts`), đối chiếu cảnh báo gian lận -> bấm **Duyệt** (`approve`) hoặc **Từ chối** (`reject`).
4. Sau khi kế toán chuyển khoản xong -> bấm **Đánh dấu đã chi** (`mark-paid`) kèm chứng từ tham chiếu.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Thông tin ngân hàng, số tiền yêu cầu rút.
* **Đầu ra (Output)**: Lệnh `AffiliatePayoutRequest` hoàn tất, số dư đối tác được quyết toán.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra số dư khả dụng trong transaction tránh rút vượt hạn mức hoặc gửi trùng lệnh.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

Khi đã chi, lưu trạng thái chi trả và dấu vết affiliate; đối chiếu kế toán qua quy trình vận hành. Không tìm thấy căn cứ để khẳng định mark-paid tự tạo Expense của FLOW-059.

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/affiliate`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/admin/affiliate/payouts` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L83) |
| `POST /api/v1/admin/affiliate/payouts/:id/approve` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L88) |
| `POST /api/v1/admin/affiliate/payouts/:id/reject` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L98) |
| `POST /api/v1/admin/affiliate/payouts/:id/mark-paid` | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L108) |
| `POST /api/v1/affiliate/payout-method` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L60) |
| `POST /api/v1/affiliate/payouts` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L66) |
| `GET /api/v1/affiliate/payouts` | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L72) |

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-053](../Test-Design/flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [Mục lục Flow](./README.md) | [FLOW-054 →](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md)
