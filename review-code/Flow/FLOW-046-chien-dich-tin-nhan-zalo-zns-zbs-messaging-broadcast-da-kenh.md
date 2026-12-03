# [FLOW-046] Chiến dịch Tin nhắn Zalo ZNS/ZBS & Messaging Broadcast Đa kênh

> **Tầng nghiệp vụ**: TẦNG 11: TIẾP THỊ TỰ ĐỘNG EMAIL, ZALO ZNS & TIN NHẮN ĐA KÊNH  
> **Mã định danh**: FLOW-046; cập nhật theo source ngày 01/12/2026. Số thứ tự không phải điều kiện thực thi.
> **Nguyên tắc cốt lõi**: "CÓ A THÌ MỚI CÓ B" — Chỉ kích hoạt khi các điều kiện tiên quyết đã sẵn sàng.

---

## 1. ĐIỀU KIỆN TIÊN QUYẾT ("CÓ A")

* FLOW-015 (Đã kết nối Zalo OA/Messenger & có `MessageTemplate`), FLOW-028 (Tệp khách hàng).

## 2. TÁC NHÂN THAM GIA (ACTORS)

* Marketer / CSKH

## 3. THÀNH PHẦN HỆ THỐNG LIÊN QUAN (CODEBASE ARCHITECTURE)

* **UI Routes**: `/zalo-marketing`, `/messaging`, `/automation`.
* **API đầy đủ**: xem mục 8 (method, URL và liên kết tới khai báo trong controller). API NestJS dùng tiền tố `/api/v1`.
* **Models**: `MessagingCampaign`, `MessagingCampaignRecipient`, `MessagingSuppression`, `MessagingOrgPolicy`.

## 4. QUY TRÌNH THỰC HIỆN CHI TIẾT (STEP-BY-STEP)

1. Tạo chiến dịch nhắn tin qua Zalo ZNS/ZBS (`/zalo-marketing`) hoặc Messaging Campaign đa kênh (`/automation/messaging-campaigns`).
2. Lọc tệp người nhận (`preview-segment`) và chạy kiểm tra điều kiện gửi hợp lệ (`preview-eligibility` / `automation/eligibility/check`: kiểm tra SĐT hợp lệ, cửa sổ 24h/48h Messenger, opt-out, chính sách tần suất).
3. Gửi thử nghiệm (`test/zbs` hoặc `test-send`) để kiểm tra hiển thị biến mẫu.
4. Kích hoạt gửi (`start` / `schedule`): Worker xử lý queue `messaging-queue.ts`, tôn trọng khung giờ yên tĩnh (`messaging-quiet-hours.ts`) và cập nhật thống kê dashboard (`campaigns/:id/dashboard`).

Messaging campaign có test-send, schedule/start/pause/resume/cancel và thống kê người nhận theo API. Xử lý opt-out/suppression, quiet hours, khả dụng template/channel và retry theo từng người nhận; không gửi lại người đã thành công chỉ vì toàn chiến dịch chạy lại.

## 5. DỮ LIỆU ĐẦU VÀO & ĐẦU RA (INPUT / OUTPUT)

* **Đầu vào (Input)**: Mẫu tin ZNS/Messenger, tệp khách hàng mục tiêu, lịch gửi.
* **Đầu ra (Output)**: Tin nhắn gửi đúng tệp hợp lệ, báo cáo tỷ lệ thành công/lỗi.

## 6. KIỂM SOÁT NGOẠI LỆ, BẢO MẬT & TÍNH TOÀN VẸN

* Kiểm tra `messaging-eligibility` trước khi gửi tránh vi phạm spam policy của Meta/Zalo; hỗ trợ pause/resume/cancel.

## 7. MỞ KHÓA LUỒNG TIẾP THEO ("MỚI CÓ B")

* **Kích hoạt / Mở khóa**: FLOW-049 (Tương tác tiếp theo của khách đi vào Inbox)

---

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/automation`, `/messaging`, `/zalo-marketing`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/automation/channel-connections` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L31) |
| `POST /api/v1/automation/channel-connections/messenger` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L37) |
| `POST /api/v1/automation/channel-connections/zalo` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L43) |
| `POST /api/v1/automation/channel-connections/zbs` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L49) |
| `POST /api/v1/automation/channel-connections/:id/test` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L55) |
| `POST /api/v1/automation/channel-connections/:id/reconnect` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L61) |
| `PATCH /api/v1/automation/channel-connections/:id/pause` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L71) |
| `DELETE /api/v1/automation/channel-connections/:id` | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L81) |
| `POST /api/v1/automation/eligibility/check` | [apps/api/src/messaging/messaging-eligibility.controller.ts](../../apps/api/src/messaging/messaging-eligibility.controller.ts#L16) |
| `GET /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../apps/api/src/messaging/messaging-org-policy.controller.ts#L16) |
| `PATCH /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../apps/api/src/messaging/messaging-org-policy.controller.ts#L22) |
| `GET /api/v1/automation/messaging-campaigns` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L35) |
| `POST /api/v1/automation/messaging-campaigns` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L41) |
| `GET /api/v1/automation/messaging-campaigns/:id/dashboard` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L47) |
| `GET /api/v1/automation/messaging-campaigns/:id/export` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L53) |
| `GET /api/v1/automation/messaging-campaigns/:id` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L74) |
| `PATCH /api/v1/automation/messaging-campaigns/:id` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L80) |
| `POST /api/v1/automation/messaging-campaigns/:id/preview-segment` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L90) |
| `POST /api/v1/automation/messaging-campaigns/:id/preview-eligibility` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L96) |
| `POST /api/v1/automation/messaging-campaigns/:id/test-send` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L106) |
| `POST /api/v1/automation/messaging-campaigns/:id/schedule` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L116) |
| `POST /api/v1/automation/messaging-campaigns/:id/start` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L126) |
| `POST /api/v1/automation/messaging-campaigns/:id/pause` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L132) |
| `POST /api/v1/automation/messaging-campaigns/:id/resume` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L138) |
| `POST /api/v1/automation/messaging-campaigns/:id/cancel` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L144) |
| `POST /api/v1/automation/messaging-campaigns/:id/duplicate` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L150) |
| `DELETE /api/v1/automation/messaging-campaigns/:id` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L156) |
| `GET /api/v1/zalo-marketing/overview` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L44) |
| `GET /api/v1/zalo-marketing/reports` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L50) |
| `GET /api/v1/zalo-marketing/campaigns` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L124) |
| `POST /api/v1/zalo-marketing/campaigns` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L130) |
| `GET /api/v1/zalo-marketing/campaigns/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L136) |
| `PATCH /api/v1/zalo-marketing/campaigns/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L142) |
| `DELETE /api/v1/zalo-marketing/campaigns/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L152) |
| `POST /api/v1/zalo-marketing/campaigns/:id/preview-segment` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L158) |
| `POST /api/v1/zalo-marketing/campaigns/:id/preview-eligibility` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L164) |
| `POST /api/v1/zalo-marketing/campaigns/:id/preview` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L174) |
| `POST /api/v1/zalo-marketing/test/zbs` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L201) |
| `POST /api/v1/zalo-marketing/campaigns/:id/schedule` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L207) |
| `POST /api/v1/zalo-marketing/campaigns/:id/start` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L217) |
| `POST /api/v1/zalo-marketing/campaigns/:id/pause` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L223) |
| `GET /api/v1/zalo-marketing/campaigns/:id/dashboard` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L229) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/worker/src/processors/messaging-campaign-dispatch.ts](../../apps/worker/src/processors/messaging-campaign-dispatch.ts)
- [apps/worker/src/processors/messaging-campaign-plan.ts](../../apps/worker/src/processors/messaging-campaign-plan.ts)
- [apps/worker/src/processors/messaging-campaign-scheduled-scan.ts](../../apps/worker/src/processors/messaging-campaign-scheduled-scan.ts)
- [apps/worker/src/processors/messaging-send.ts](../../apps/worker/src/processors/messaging-send.ts)
- [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

---

## ĐIỀU HƯỚNG LIÊN KẾT LUỒNG

[← FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [Mục lục Flow](./README.md) | [FLOW-047 →](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md)
