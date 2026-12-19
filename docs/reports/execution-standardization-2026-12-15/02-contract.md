# Prompt 1.2 — Contract chốt trước khi chạy test

Gate 1.1: `0e9b08131c8f`, 6/6 PASS, cleanup PASS. Đây là kiểm kê + baseline, không phải nghiệm thu tích hợp thật.

Không thêm enum DB/client. Trạng thái chi tiết được bổ sung trong metadata/kết quả; trường status/result cũ dùng các giá trị đã có.

| Trạng thái chi tiết | Ý nghĩa / bằng chứng | result cũ | status asset cũ |
|---|---|---|---|
| DRAFT | Chỉ có bản nháp | SKIPPED | DRAFT |
| AWAITING_APPROVAL | Chưa được duyệt | BLOCKED_APPROVAL | BLOCKED_APPROVAL |
| QUEUED | Lịch/queue đã ghi nhận; chưa gửi | PASSED | QUEUED |
| PROCESSING | Đã nhận xử lý; chưa có kết quả | PASSED | RUNNING |
| ACCEPTED | Provider nhận yêu cầu, chưa xác minh hoàn tất | PASSED | RUNNING |
| COMPLETED | Đúng entity và trạng thái thực thi được xác nhận | EXECUTED | EXECUTED |
| FAILED | Lỗi đã xác định | FAILED | FAILED |
| BLOCKED | Thiếu điều kiện/tài nguyên | BLOCKED_INTEGRATION | BLOCKED_INTEGRATION |
| DEFERRED | Hoãn, không gọi provider | SKIPPED | APPROVED |
| UNSUPPORTED | Chưa có tích hợp thực thi | SKIPPED | SKIPPED |
| UNKNOWN | Chưa biết kết quả, bắt buộc đối soát | FAILED | FAILED |

`executed` chỉ đếm COMPLETED. QUEUED/PROCESSING/ACCEPTED có counter `queued` riêng; UNKNOWN có counter riêng và thuộc failed; deferred/unsupported vẫn thuộc skipped để giữ contract cũ.

Approval: thiếu result/lỗi/bị chặn/unsupported/unknown → FAILED; đang queue/processing/accepted → QUEUED; chỉ draft/deferred/skipped hoặc không có hành động → APPROVED; chỉ tất cả hành động đã xác nhận hoàn tất → COMPLETED. `completedAt` chỉ dùng cho FAILED/COMPLETED. Không khởi động vòng đo outcome nếu chưa có hành động hoàn tất hoặc thực sự xếp lịch.

Oracle riêng: direct Ads publish chưa có provider → HTTP lỗi hiện có, không cập nhật PUBLISHED. Email report chưa có queue/provider → HTTP lỗi hiện có, không ghi lastSentAt. Messaging dry-run → SKIPPED, DRY_RUN, không sentAt/providerMessageId/lastOutboundAt; trả dryRun=true và mã mô phỏng riêng. Đường gửi live có provider receipt vẫn SENT, không tự coi là delivered/read.

Phạm vi kiểm thử: source thực + DB/provider trong bộ nhớ bị chặn mạng; không kết luận PostgreSQL/provider production PASS. Expected được khai báo trước trong các adapter contract/evidence; sửa implementation khi sai, giữ lượt FAILED.
