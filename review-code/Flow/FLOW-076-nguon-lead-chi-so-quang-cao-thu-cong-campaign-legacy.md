# [FLOW-076] Nguồn lead, thống kê quảng cáo thủ công và Campaign legacy

> Cập nhật theo source ngày 01/12/2026. Phân biệt dữ liệu nhập tay, chiến dịch legacy và các engine gửi thật.

## 1. Điều kiện tiên quyết

FLOW-004/007 có tài khoản/tổ chức; có khách hàng cùng tenant khi tạo Campaign; có nguồn/tài khoản quảng cáo cho thống kê marketing.

## 2. Tác nhân tham gia

Nhân viên marketing, người quản lý dữ liệu nguồn và worker Campaign.

## 3. Thành phần hệ thống liên quan

- [MarketingController](../../apps/api/src/marketing/marketing.controller.ts), [MarketingService](../../apps/api/src/marketing/marketing.service.ts).
- [CampaignsService](../../apps/api/src/campaigns/campaigns.service.ts), [worker jobs](../../apps/worker/src/processors/jobs.ts), [MarketingModule](../../apps/api/src/marketing/marketing.module.ts) import `CampaignsModule`.
- Model: `LeadSource`, `AdAccount`, `AdCampaign`, `AdDailyStat`, `Campaign`, `CampaignCustomer`.

## 4. Quy trình thực hiện

1. Khai báo/xem/sửa nguồn lead qua `/marketing/lead-sources`; sử dụng nguồn cho thu thập lead và báo cáo.
2. Khai báo tài khoản/chiến dịch quảng cáo và nhập thống kê ngày qua `/marketing/ad-accounts`, `/marketing/ad-campaigns`, `/marketing/ad-daily-stats`; tổng hợp qua `/marketing/reports`.
3. Dữ liệu nhập tay không đồng nghĩa đã kết nối/sync Meta hoặc Google; kết nối thật và quản lý chiến dịch AI thuộc FLOW-014/041.
4. Nhánh Campaign legacy: tạo `/campaigns` gồm tên, channel, contactIds, scheduledAt nếu có; backend kiểm tra từng khách thuộc tổ chức.
5. Gọi `/campaigns/:id/send` khi DRAFT/SCHEDULED → RUNNING, enqueue `send-campaign` và phát cập nhật realtime.
6. `processCampaignSend` hiện lặp khách hàng để tăng sentCount/job progress rồi đặt COMPLETED; không gọi nhà cung cấp gửi trong hàm này. `scheduledAt` trên bản ghi không đủ để kết luận có lịch gửi thực tế độc lập.

## 5. Dữ liệu đầu vào và đầu ra

- Vào: nguồn lead, tài khoản/chiến dịch, thống kê ngày; danh sách khách cho Campaign.
- Ra: dữ liệu/báo cáo marketing nhập tay; Campaign, trạng thái và tiến trình queue mô phỏng.

## 6. Ngoại lệ, bảo mật và kịch bản nghiệm thu

- TenantGuard và kiểm tra ownership theo service; không nhận contactIds khác tổ chức. Campaign ngoài DRAFT/SCHEDULED không được enqueue như lần gửi mới.
- Checklist: nhập số liệu ngày; lọc báo cáo; nguồn đổi trạng thái; contact khác tenant; gửi lại Campaign đang chạy/xong; phân biệt progress COMPLETED với chứng cứ gửi từ provider. Chưa chạy trong lần cập nhật này.

## 7. Luồng liên quan

FLOW-028 nguồn lead; FLOW-014/041 quảng cáo thật; FLOW-044 email; FLOW-046 messaging; FLOW-061 báo cáo. [Mục lục](./README.md).

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/advertising`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/campaigns` | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L14) |
| `GET /api/v1/campaigns/:id` | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L19) |
| `POST /api/v1/campaigns` | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L24) |
| `POST /api/v1/campaigns/:id/send` | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L29) |
| `GET /api/v1/marketing/lead-sources` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L25) |
| `POST /api/v1/marketing/lead-sources` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L30) |
| `PATCH /api/v1/marketing/lead-sources/:id` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L35) |
| `GET /api/v1/marketing/ad-accounts` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L44) |
| `POST /api/v1/marketing/ad-accounts` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L49) |
| `GET /api/v1/marketing/ad-campaigns` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L54) |
| `POST /api/v1/marketing/ad-campaigns` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L59) |
| `POST /api/v1/marketing/ad-daily-stats` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L64) |
| `GET /api/v1/marketing/reports` | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L69) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/jobs.ts](../../apps/worker/src/processors/jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-076](../Test-Design/flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [Mục lục Flow](./README.md) | [FLOW-077 →](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md)
