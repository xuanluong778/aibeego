# [FLOW-043] Đo lường Nguồn gốc Chuyển đổi (`Attribution`) & Bắn ngược `Offline Conversion CAPI`

> **Tầng nghiệp vụ**: TẦNG 10: QUẢNG CÁO AI, MARKETING AUTOPILOT & PHÂN BỔ (ATTRIBUTION)  
> **Mã định danh**: FLOW-043; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-027/028 (Lead có UTM/`fbclid`/`gclid`), FLOW-033/035 (Đơn hàng đã thanh toán), FLOW-041 (Ad Account).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Attribution Engine / Offline Conversion Worker

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/attribution`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `LeadAttribution`, `MarketingFunnelEvent`, `OfflineConversionJob`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tổng hợp điểm chạm từ lúc khách nhấp quảng cáo -> xem Landing Page -> gửi Lead -> đặt lịch -> thanh toán đơn hàng (`Order` / `SalesOrder`).
2. Gắn doanh thu thực thu từ đơn hàng ngược về đúng chiến dịch, ad set, mẫu quảng cáo trong `LeadAttribution`.
3. Hệ thống sinh `OfflineConversionJob` gửi tín hiệu chuyển đổi `Purchase` (kèm giá trị thực và dữ liệu hash SĐT/Email) về Meta Conversion API (CAPI) và Google Offline Conversions.
4. Theo dõi trạng thái job và chạy lại (`offline-jobs/:id/retry`) nếu API đối tác gặp lỗi tạm thời.

Attribution manual upsert, dashboard và offline jobs là dữ liệu khác nhau; job gửi thành công phải dựa trạng thái provider. Retry không được tạo trùng conversion event hoặc gán nhầm lead khác tenant.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: UTM / Click IDs (`fbclid`, `gclid`) + Dữ liệu đơn hàng `PAID`.
* **Đầu ra (Output)**: Báo cáo ROAS chính xác và tín hiệu tối ưu thuật toán cho Meta/Google Ads.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Hash thông tin định danh khách hàng (SHA-256) trước khi gửi Offline Conversion đảm bảo quyền riêng tư.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-061 (Báo cáo hiệu quả Marketing & ROI)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/attribution`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/attribution/source-rules` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L38) |
| `PUT /api/v1/attribution/source-rules` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L43) |
| `POST /api/v1/attribution/link-source` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L48) |
| `GET /api/v1/attribution/source-summary` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L53) |
| `GET /api/v1/attribution/metrics-contract` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L61) |
| `GET /api/v1/attribution/dashboard` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L72) |
| `GET /api/v1/attribution/leads/:leadId` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L77) |
| `POST /api/v1/attribution/leads/:leadId` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L92) |
| `GET /api/v1/attribution/offline-jobs` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L101) |
| `POST /api/v1/attribution/offline-jobs/:id/retry` | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L110) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/offline-conversion.ts](../../apps/worker/src/processors/offline-conversion.ts)
- [apps/api/src/attribution/source-attribution.service.ts](../../apps/api/src/attribution/source-attribution.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-043](../Test-Design/flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [Mục lục Flow](./README.md) | [FLOW-044 →](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md)
