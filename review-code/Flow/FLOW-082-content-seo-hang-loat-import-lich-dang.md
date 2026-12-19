# [FLOW-082] Content SEO hàng loạt: nhập từ khóa, viết bài và lịch đăng

> Rà soát source ngày 12/12/2026. Entry `/content-seo?tab=bulk`.

## 1. Điều kiện tiên quyết

Đăng nhập, schema project/job/schedule và provider để viết. Đăng/lên lịch cần WordPress của mình từ FLOW-079; có đủ nội dung và điều kiện bài viết theo service.

## 2. Tác nhân

Người vận hành, BulkWriterPanel, ContentAiService và scheduler chạy trong API.

## 3. Thành phần hệ thống

[Bulk UI](../../apps/web/src/components/content-seo/bulk-writer-panel.tsx), [import parser](../../apps/api/src/content-ai/bulk-import.util.ts), [service](../../apps/api/src/content-ai/content-ai.service.ts). Models project, generation job và `ContentAiPublishSchedule`.

## 4. Quy trình

1. Thêm nhiều keyword hoặc import file qua multipart, giới hạn controller 10 MB. Parser xác định header/dòng và mode nhập; đọc kết quả/sai dòng trước khi chọn bài.
2. Chọn project, brand, provider, knowledge và writing skill; gửi bulk/write và poll job. Service viết lần lượt, ghi succeeded/failed theo project; lỗi một bài không mặc định hủy toàn bộ.
3. Có thể yêu cầu ảnh, biên tập, xóa các project trong phạm vi user; hủy job đưa các bài đang viết về trạng thái theo service.
4. Chọn bài ready và site WordPress; đăng hàng loạt hoặc đặt lịch từng project với postStatus/danh mục phù hợp. Website ngoài WordPress không tự có connector nhờ xuất hiện trong bộ chọn.
5. Scheduler API quét lịch đến hạn mỗi 30 giây, gọi publish, ghi published/failed và remote ID; UI đọc lịch. Hủy lịch scheduled đưa bài về ready theo service.

## 5. Input / output

Input: file/keyword, import mode, projectIds, provider/skill/knowledge, siteId và thời điểm lịch. Output: kết quả nhập, board, job counters, bài viết, schedule và publish outcome theo bài.

## 6. Ngoại lệ và giới hạn

Không gọi đây là cron/BullMQ ngoài API. Cờ runningScheduler chỉ trong process; cần kiểm thử atomic claim/dedup khi có nhiều instance, restart và timeout sau remote side effect. Thời gian lịch dùng clock/timezone rõ ràng trong test. Không xóa bài đã có từ website thật để cleanup; dùng WordPress fixture riêng.

## 7. Liên quan

FLOW-079, FLOW-080, FLOW-081, FLOW-084. Scheduler này khác worker Auto Post Meta FLOW-040.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content-seo`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/content-ai/jobs/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L247) |
| `POST /api/v1/content-ai/jobs/:id/cancel` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L253) |
| `GET /api/v1/content-ai/bulk/board` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L299) |
| `POST /api/v1/content-ai/bulk/add-keywords` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L305) |
| `POST /api/v1/content-ai/bulk/import-file` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L311) |
| `POST /api/v1/content-ai/bulk/write` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L327) |
| `POST /api/v1/content-ai/bulk/fetch-images` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L333) |
| `POST /api/v1/content-ai/bulk/delete` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L339) |
| `POST /api/v1/content-ai/bulk/publish` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L345) |
| `GET /api/v1/content-ai/bulk/schedules` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L351) |
| `POST /api/v1/content-ai/bulk/schedule` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L357) |
| `POST /api/v1/content-ai/bulk/cancel-schedule` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L363) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai.service.ts](../../apps/api/src/content-ai/content-ai.service.ts)
- [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts)
- [apps/api/src/content-ai/content-ai-knowledge.service.ts](../../apps/api/src/content-ai/content-ai-knowledge.service.ts)
- [apps/api/src/content-ai/content-ai-skills.service.ts](../../apps/api/src/content-ai/content-ai-skills.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-082](../Test-Design/flows/TD-082-content-seo-hang-loat-import-lich-dang.md). Chưa thực thi các case nghiệp vụ mới trong đợt này.
