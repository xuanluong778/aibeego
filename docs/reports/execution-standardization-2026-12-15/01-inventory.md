# Prompt 1.1 — Kiểm kê thực thi, 15/12/2026

Phạm vi: source hiện có trong workspace; chưa kiểm chứng production, credential, quyền ứng dụng hay provider thật. Không deploy, không ghi DB website. Không thay giao diện.

| Luồng | Kích hoạt / dịch vụ / bằng chứng cần có | Kết quả kiểm kê trước sửa |
|---|---|---|
| Autopilot | `POST marketing-autopilot/missions/:missionId/approve` → `runApprovedMission` → `executeApprovedMission`; kết quả từng asset phải có chứng cứ đúng hành động | P0: nhánh không throw đều EXECUTED, kể cả missing entity, soft-skip, email DRAFT, Facebook deferred. Approval luôn COMPLETED kể cả engine lỗi. |
| Facebook | `AutoPostService.publishNow` → queue → worker `auto-post.ts`; `facebookPostId` từ Graph | Đường đăng trực tiếp có receipt. Autopilot không gọi Graph publish; cần ghi hoãn, không thành công. Chưa chạy provider thật. |
| Email | `EmailMarketingService.sendCampaign` → queue → `email-campaign-send.ts`; `providerMessageId` từng recipient | Đường email thực tồn tại riêng. Autopilot inject `compat/domain-stubs.ts`: chỉ lưu nháp; send không khả dụng. Không tự nối live trong hạng mục này. |
| Messenger / Zalo | `MessagingCampaignService.start/schedule` → worker; provider `messageId` | P0: chế độ dry-run đang ghi SENT, sentAt và lastOutboundAt dù không gửi. Đọc đủ file xác nhận `PlanPolicy` đã import ở cuối, không phải lỗi thiếu import. |
| Quảng cáo / email báo cáo | `AiAdsManagerService.publishDraft/sendReport` | P0: publish chỉ cập nhật DB PUBLISHED; sendReport ghi lastSentAt và ok:true nhưng không có queue/provider. Phải trả lỗi chưa hỗ trợ qua contract lỗi hiện có, không tự bật chi tiêu/gửi thật. |

Nguồn chi tiết có đường dẫn và symbol tại `inventory.json`; kiểm kê cần được đối chiếu lại khi source thay đổi.

## Tiêu chí chốt trước triển khai

1. Hành động giữ nháp, hoãn, không hỗ trợ hoặc thiếu entity không được tăng `executed`.
2. Kích hoạt nội bộ chỉ hoàn tất khi dịch vụ xác nhận đúng entity/trạng thái; xếp lịch và enqueue không đồng nghĩa gửi/đăng.
3. Không ghi PUBLISHED/SENT/lastSentAt cho thao tác không có hành động thực tương ứng. Dry-run dùng SKIPPED + lý do, không tính gửi thật/cooldown.
4. Approval không COMPLETED nếu có lỗi, bị chặn, chưa hỗ trợ hoặc trạng thái chưa xác định; chờ xử lý dùng trạng thái hiện có, không thêm enum client chưa hỗ trợ.
5. Có receipt/thời gian/kết quả được che bí mật. Timeout chưa rõ hoặc có hành động trước khi lưu kết quả lỗi phải đối soát; không tự thử lại outbound.
6. Giữ nguyên API shape, quyền, guardrail, schema DB và toàn bộ UI. Không sửa lịch sử production hoặc tự triển khai các tính năng live chưa có.

Gate 1.1 chỉ kiểm kê source, guardrail baseline và stub contract. Nó không nghiệm thu các lỗi đã ghi trên, không phải test tích hợp DB/provider hay 618 case thiết kế. Gate 1.2 và 1.3 kiểm implementation riêng sau khi Gate 1.1 PASS và cleanup được xác minh.
