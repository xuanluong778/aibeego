# [FLOW-041] Quản lý Quảng cáo AI (AI Ads Manager, Google Campaign Builder & Ads Actions)

> **Tầng nghiệp vụ**: TẦNG 10: QUẢNG CÁO AI, MARKETING AUTOPILOT & PHÂN BỔ (ATTRIBUTION)  
> **Mã định danh**: FLOW-041; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-014 khi thao tác tài khoản/provider quảng cáo. FLOW-026 chỉ khi loại chiến dịch dùng Landing Page; mở và biên tập bản nháp không mặc định cần xuất bản LP trước.
* Bổ sung 12/12/2026: nhận bản nháp qua [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) bằng query `contentAdsDraft`. Đọc nháp không tự tạo/chạy campaign; các bước chọn tài khoản, ngân sách, tệp và xác nhận vẫn ở Ads Manager.

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Media Buyer / AI Ads Manager

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/ads`, `/advertising`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `AdManagerCampaign`, `AdInsight`, `AdAutomationRule`, `AdAutomationLog`, `AdDraft`, `GoogleAdsCampaignDraft`, `GoogleAdsCampaignDeployment`, `GoogleAdsAutopilotConfig`, `GoogleAdsAutopilotProposal`, `AdsActionRequest`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Xem tổng quan chỉ số Meta & Google Ads tại `/ads` (`GET /ai-ads-manager/dashboard`).
2. Dùng AI sinh nháp quảng cáo (`drafts/generate` -> `drafts/publish`) hoặc trình dựng chiến dịch Google Ads theo quy trình 4 bước: `create draft` -> `preview` -> `preflight` -> `approve` -> `deploy`.
3. Cấu hình Quy tắc Tự động (`AdAutomationRule`) hoặc Google Autopilot (`proposals`, `scan`, `optimization/analyze`).
4. Mọi thao tác nhạy cảm lên ngân sách/bật-tắt đều có thể đi qua luồng phê duyệt `AdsActionRequest` (`propose` -> `submit` -> `approve`/`reject`) hoặc bật cầu dao ngắt khẩn cấp (`emergency-stop`).

Theo dõi trạng thái draft/deployment/action proposal, sửa/xóa rule, settings và log automation; preflight/approve/deploy là các bước riêng. Emergency stop/guardrails và quyền actor phải được kiểm tra khi thực thi, không chỉ khi tạo đề xuất.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Mục tiêu, ngân sách, từ khóa/creative, quy tắc tối ưu.
* **Đầu ra (Output)**: Chiến dịch chạy trên Meta/Google kèm nhật ký tối ưu tự động.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Nút dừng khẩn cấp (`emergency-stop`), bước `preflight` kiểm tra trước khi deploy Google Ads, cơ chế duyệt người dùng cho action rủi ro.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-042, FLOW-043

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/ads`, `/advertising`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/ads-actions` | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L16) |
| `GET /api/v1/ads-actions/:id` | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L26) |
| `POST /api/v1/ads-actions/propose` | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L32) |
| `POST /api/v1/ads-actions/:id/submit` | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L38) |
| `POST /api/v1/ads-actions/:id/approve` | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L44) |
| `POST /api/v1/ads-actions/:id/reject` | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L54) |
| `GET /api/v1/ai-ads-manager/dashboard` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L61) |
| `GET /api/v1/ai-ads-manager/connections` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L67) |
| `GET /api/v1/ai-ads-manager/meta/oauth/start` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L73) |
| `GET /api/v1/ai-ads-manager/google/oauth/start` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L79) |
| `GET /api/v1/ai-ads-manager/google/customers` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L85) |
| `POST /api/v1/ai-ads-manager/google/customer` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L91) |
| `GET /api/v1/ai-ads-manager/google/accounts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L101) |
| `POST /api/v1/ai-ads-manager/google/accounts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L107) |
| `POST /api/v1/ai-ads-manager/google/sync` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L113) |
| `POST /api/v1/ai-ads-manager/connections/google` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L120) |
| `POST /api/v1/ai-ads-manager/connections/gmail` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L126) |
| `DELETE /api/v1/ai-ads-manager/connections/:provider` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L132) |
| `POST /api/v1/ai-ads-manager/sync` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L138) |
| `GET /api/v1/ai-ads-manager/sync-jobs` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L144) |
| `GET /api/v1/ai-ads-manager/sync-jobs/:jobId` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L150) |
| `GET /api/v1/ai-ads-manager/campaigns` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L156) |
| `GET /api/v1/ai-ads-manager/settings` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L166) |
| `PATCH /api/v1/ai-ads-manager/settings/auto-mode` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L172) |
| `PATCH /api/v1/ai-ads-manager/settings/emergency-stop` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L178) |
| `GET /api/v1/ai-ads-manager/rules` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L184) |
| `POST /api/v1/ai-ads-manager/rules` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L190) |
| `PATCH /api/v1/ai-ads-manager/rules/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L196) |
| `DELETE /api/v1/ai-ads-manager/rules/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L206) |
| `POST /api/v1/ai-ads-manager/campaigns/pause` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L212) |
| `POST /api/v1/ai-ads-manager/campaigns/enable` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L218) |
| `POST /api/v1/ai-ads-manager/campaigns/optimize` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L224) |
| `GET /api/v1/ai-ads-manager/logs` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L230) |
| `GET /api/v1/ai-ads-manager/drafts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L236) |
| `POST /api/v1/ai-ads-manager/drafts/generate` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L243) |
| `POST /api/v1/ai-ads-manager/drafts/publish` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L249) |
| `GET /api/v1/ai-ads-manager/google/campaign-builder/drafts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L255) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L261) |
| `GET /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L270) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/preview` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L276) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/preflight` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L282) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/approve` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L288) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/deploy` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L298) |
| `GET /api/v1/ai-ads-manager/google/campaign-builder/deployments/:id` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L304) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/deployments/:id/retry` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L310) |
| `GET /api/v1/ai-ads-manager/google/autopilot/config` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L316) |
| `POST /api/v1/ai-ads-manager/google/autopilot/config` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L325) |
| `GET /api/v1/ai-ads-manager/google/autopilot/proposals` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L334) |
| `GET /api/v1/ai-ads-manager/google/autopilot/actions` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L344) |
| `POST /api/v1/ai-ads-manager/google/autopilot/proposals/:id/approve` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L350) |
| `POST /api/v1/ai-ads-manager/google/autopilot/proposals/:id/reject` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L360) |
| `POST /api/v1/ai-ads-manager/google/autopilot/scan` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L370) |
| `POST /api/v1/ai-ads-manager/google/optimization/analyze` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L377) |
| `POST /api/v1/ai-ads-manager/google/optimization/explain` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L384) |
| `GET /api/v1/ai-ads-manager/email-reports` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L395) |
| `POST /api/v1/ai-ads-manager/email-reports` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L401) |
| `POST /api/v1/ai-ads-manager/email-reports/send` | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L407) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/ads-action.ts](../../apps/worker/src/processors/ads-action.ts)
- [apps/worker/src/processors/ads-autopilot.ts](../../apps/worker/src/processors/ads-autopilot.ts)
- [apps/worker/src/processors/ads-campaign-deploy.ts](../../apps/worker/src/processors/ads-campaign-deploy.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## 9. Flow test case và test design

- [Test design TD-041](../Test-Design/flows/TD-041-quan-ly-quang-cao-ai.md): given, bước chạy, expected, fixture và dependency của từng case.
- [Flow thực hiện test và scenario liên quan](./TEST-CASE-FLOWS.md); [bảng quyết định/dữ liệu biên](../Test-Design/DESIGN-MATRICES.md).
- [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md). Thiết kế chưa phải bằng chứng đã chạy đạt; case độc lập tự dựng fixture, chỉ requiresPass trong scenario mới tạo phụ thuộc thực thi.

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [Mục lục Flow](./README.md) | [FLOW-042 →](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md)
