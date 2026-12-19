# [FLOW-080] Content SEO viết bài đơn, theo dõi job và lưu dự án

> Rà soát source ngày 12/12/2026. Entry `/content-seo?tab=single`.

## 1. Điều kiện tiên quyết

FLOW-004, schema Content SEO và provider phù hợp từ FLOW-078. Không bắt buộc có WordPress để soạn/lưu bài; cần FLOW-079 khi xuất bản.

## 2. Tác nhân

Người viết, ContentAiWorkspace, ContentAiService, LLM và tùy chọn knowledge/skill FLOW-084.

## 3. Thành phần hệ thống

[Workspace](../../apps/web/src/components/content-seo/content-ai-workspace.tsx), [controller](../../apps/api/src/content-ai/content-ai.controller.ts), [service](../../apps/api/src/content-ai/content-ai.service.ts). Models `ContentAiProject`, `ContentAiGenerationJob`.

## 4. Quy trình

1. Nhập từ khóa chính/phụ, tiêu đề, URL đích, giọng/skill, ngữ cảnh knowledge và ngân sách số từ.
2. Gợi ý trường, kiểm tra trùng trong phạm vi nguồn service hỗ trợ, lấy outline tham khảo từ URL khi cần. Đây không phải công cụ bảo đảm không đạo văn trên toàn Internet.
3. Gửi generate; lưu project trạng thái writing và job queued trước khi trả jobId/projectId. API chạy tác vụ bất đồng bộ trong process, không phải BullMQ worker riêng.
4. UI poll job, hiển thị tiến độ/kết quả/lỗi. Kết quả gồm nội dung HTML và các field SEO; project chuyển ready hoặc error theo service.
5. Người dùng sửa, lưu project và mở lại qua `?p=<projectId>` hoặc `?projectId=...`. LocalStorage giữ bản nháp/hydrate UI; project/job trên server có kiểm tra userId.
6. Hủy job từ ID của mình; chờ cập nhật trạng thái, không suy ra provider đang chạy đã được hoàn phí/hủy từ xa. Chuyển sang chấm SEO FLOW-081 hoặc xuất bản FLOW-079 khi chủ động chọn.

```mermaid
flowchart LR
  A[Nhập brief] --> B[Gợi ý và outline]
  B --> C[Project + job queued]
  C --> D[Poll running]
  D --> E[Ready / error / cancelled]
  E --> F[Sửa và lưu]
  F --> G[Tối ưu SEO]
  G --> H[Chủ động xuất bản]
```

## 5. Input / output

Input: brief, cấu hình từ khóa/số từ/provider/knowledge/skill và projectId tùy chọn. Output: job, HTML/metadata/project hoặc lỗi; bản nháp tự lưu khác bài đã xuất bản.

## 6. Ngoại lệ và giới hạn

Job persist trong DB nhưng runner và tập ID hủy nằm trong process; cần kiểm thử restart/recovery, không giả định auto-resume. LocalStorage không phải kiểm soát phân quyền hay phiên bản server; cần kiểm tra đổi tài khoản và xung đột bản nháp. AI và số từ thực tế cần người dùng rà soát.

## 7. Liên quan

FLOW-078, FLOW-079, FLOW-081, FLOW-084. Tách khỏi content social cũ FLOW-038 và Ads Studio FLOW-085/086.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content-seo`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/content-ai/health` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L65) |
| `GET /api/v1/content-ai/bootstrap` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L70) |
| `GET /api/v1/content-ai/projects` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L186) |
| `GET /api/v1/content-ai/projects/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L205) |
| `POST /api/v1/content-ai/projects` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L211) |
| `DELETE /api/v1/content-ai/projects/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L217) |
| `POST /api/v1/content-ai/duplicate-check` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L223) |
| `POST /api/v1/content-ai/suggest` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L229) |
| `POST /api/v1/content-ai/outline-reference` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L235) |
| `POST /api/v1/content-ai/generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L241) |
| `GET /api/v1/content-ai/jobs/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L247) |
| `POST /api/v1/content-ai/jobs/:id/cancel` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L253) |
| `POST /api/v1/content-ai/publish-wordpress` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L289) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai.service.ts](../../apps/api/src/content-ai/content-ai.service.ts)
- [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts)
- [apps/api/src/content-ai/content-ai-knowledge.service.ts](../../apps/api/src/content-ai/content-ai-knowledge.service.ts)
- [apps/api/src/content-ai/content-ai-skills.service.ts](../../apps/api/src/content-ai/content-ai-skills.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-080](../Test-Design/flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md). Thiết kế chưa phải bằng chứng job/provider đã chạy đúng.
