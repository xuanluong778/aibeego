# [FLOW-014] Kết nối Tài khoản Quảng cáo Meta Ads & Google Ads

> **Tầng nghiệp vụ**: TẦNG 3: CỔNG THANH TOÁN & TÍCH HỢP KÊNH NGOẠI VI  
> **Mã định danh**: FLOW-014; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-007 (Đã có Tổ chức và tài khoản Ad Manager).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Performance Marketer / Ads Manager

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/ads`, `/advertising`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `FacebookAdsConnection`, `AdAccount`, `AdGoogleAdsAccount`, `AdConnection`, `AdPlatformAccount`, `AdsSyncJob`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Người dùng chọn kết nối Facebook Ads (`ad-performance/facebook/oauth/start`) hoặc Google Ads (`ad-performance/google/oauth/start`) qua OAuth2.
2. Lấy danh sách Ad Account / Google Ads Customer & Sub-accounts -> Người dùng chọn tài khoản cần theo dõi (`POST .../ad-account`, `POST .../accounts`).
3. Kích hoạt đồng bộ dữ liệu (`POST .../sync`) tạo `AdsSyncJob` để kéo chiến dịch (`AdManagerCampaign`, `AdCampaign`), AdSet, Creative và thống kê hàng ngày (`AdDailyStat`, `AdInsight`).
4. Kiểm tra tình trạng kết nối (`test` / `status`) hoặc ngắt kết nối (`DELETE disconnect`) bất cứ lúc nào.

Phân biệt dữ liệu quảng cáo đồng bộ từ provider với thống kê nhập tay FLOW-076. Sync là tác vụ có trạng thái/queue; chọn tài khoản không có nghĩa mọi chiến dịch đã tải xong.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: OAuth Token quảng cáo & ID tài khoản Ads.
* **Đầu ra (Output)**: Dữ liệu chiến dịch, từ khóa (`AdKeyword`), search terms và chi phí quảng cáo đồng bộ về hệ thống.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Lưu trữ token bảo mật, theo dõi job đồng bộ qua `sync-jobs/:jobId` tránh rate limit của Meta/Google.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-041 (AI Ads Manager & Autopilot), FLOW-043 (Attribution)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/ads`, `/advertising`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/ad-performance/facebook/oauth/start` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L18) |
| `GET /api/v1/ad-performance/facebook/oauth/callback` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L24) |
| `GET /api/v1/ad-performance/facebook/status` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L35) |
| `GET /api/v1/ad-performance/facebook/ad-accounts` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L41) |
| `POST /api/v1/ad-performance/facebook/ad-account` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L47) |
| `POST /api/v1/ad-performance/facebook/sync` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L53) |
| `GET /api/v1/ad-performance/facebook/campaigns` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L59) |
| `GET /api/v1/ad-performance/facebook/sync-logs` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L65) |
| `DELETE /api/v1/ad-performance/facebook/disconnect` | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L71) |
| `GET /api/v1/ad-performance/google/oauth/start` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L20) |
| `GET /api/v1/ad-performance/google/oauth/callback` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L27) |
| `GET /api/v1/ad-performance/google/status` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L38) |
| `GET /api/v1/ad-performance/google/customers` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L45) |
| `GET /api/v1/ad-performance/google/accounts` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L52) |
| `POST /api/v1/ad-performance/google/customer` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L59) |
| `POST /api/v1/ad-performance/google/accounts` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L66) |
| `POST /api/v1/ad-performance/google/sync` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L73) |
| `GET /api/v1/ad-performance/google/sync-jobs/:jobId` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L80) |
| `DELETE /api/v1/ad-performance/google/disconnect` | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L87) |
| `GET /api/v1/integrations` | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L17) |
| `POST /api/v1/integrations/:provider/connect` | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L23) |
| `POST /api/v1/integrations/:provider/test` | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L33) |
| `DELETE /api/v1/integrations/:provider` | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L39) |
| `GET /api/v1/integrations/:provider/campaigns` | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L45) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/ads-auto-sync-scan.ts](../../apps/worker/src/processors/ads-auto-sync-scan.ts)
- [apps/worker/src/processors/ads-sync.ts](../../apps/worker/src/processors/ads-sync.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-014](../Test-Design/flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [Mục lục Flow](./README.md) | [FLOW-015 →](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md)
