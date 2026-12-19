# [FLOW-083] Content Auto Update: snapshot, sửa bài, xuất bản và khôi phục

> Rà soát source ngày 12/12/2026. Entry `/content-seo?tab=auto_update`.

## 1. Điều kiện tiên quyết

Đăng nhập; có URL bài hoặc WordPress đã kết nối để quét. Sinh đề xuất cần provider. Cập nhật/restore remote cần publishingSiteId và wpPostId đúng nguồn; crawl HTML từ website bất kỳ không tự cấp quyền ghi.

## 2. Tác nhân

Biên tập viên, AutoUpdatePanel/editor modal, ContentAiService và WordPress.

## 3. Thành phần hệ thống

[Panel](../../apps/web/src/components/content-seo/auto-update-panel.tsx), [editor snapshot](../../apps/web/src/components/content-seo/auto-update-editor-modal.tsx), [service](../../apps/api/src/content-ai/content-ai.service.ts). Model `ContentAiAutoUpdateSnapshot` lưu HTML gốc, HTML sửa, score và metadata.

## 4. Quy trình

1. Quét bài từ site của mình hoặc nhập URL. Lấy nội dung qua REST khi đủ điều kiện; fallback HTML theo service, tính seoBefore.
2. Tạo snapshot gốc trên DB trước khi tối ưu; UI mở nội dung và thông tin nguồn. Snapshot là bản sao của lần đọc, không phải backup toàn bộ website.
3. Sửa tay/lưu snapshot hoặc generate AI dùng currentHtml/updatedHtml/originalHtml theo thứ tự service, tính seoAfter. Không ghi đè originalHtml khi sửa bản đề xuất.
4. Đọc diff/trước–sau; chủ động chọn lưu draft hoặc publish lên đúng wpPostId. Không suy ra mỗi lần sinh AI đã cập nhật website.
5. Restore yêu cầu snapshot thuộc user, có site và remote ID; ghi originalHtml lên bài WordPress và đánh dấu restored. Source hiện gọi publish khi restore, cần kiểm tra kỹ trạng thái bài đích.
6. History lấy tối đa 50 snapshot mới nhất theo user; kiểm thử phân trang/lưu giữ bổ sung nếu cần quy mô lớn.

```mermaid
flowchart LR
  U[URL / bài WP] --> S[Snapshot HTML gốc]
  S --> E[Biên tập / AI]
  E --> D[So sánh / chấm lại]
  D --> P[Draft / publish có chủ đích]
  P --> R[Restore bản gốc theo remote ID]
```

## 5. Input / output

Input: URL/site, snapshotId, keyword, currentHtml và chế độ publish. Output: snapshot/score/diff, remote outcome, lịch sử hoặc lỗi thiếu liên kết nguồn.

## 6. Ngoại lệ và giới hạn

Owner isolation phải áp dụng cả snapshot lẫn site. Cần test fetch lỗi, snapshot không tồn tại, thiếu wpPostId, provider lỗi và remote timeout. Restore không hoàn tác được chỉnh sửa đồng thời của người khác nếu không có cơ chế đối chiếu revision; không gọi nó là rollback DB website. Metadata/ảnh/remote status phải được kiểm tra theo payload thực tế, không mặc định phục hồi đủ mọi trường.

## 7. Liên quan

FLOW-079 (kết nối/ghi remote), FLOW-081 (scorer), FLOW-078 (provider).

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content-seo`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `POST /api/v1/content-ai/auto-update/scan-posts` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L373) |
| `POST /api/v1/content-ai/auto-update/fetch-url` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L379) |
| `POST /api/v1/content-ai/auto-update/generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L385) |
| `PATCH /api/v1/content-ai/auto-update/snapshots/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L391) |
| `POST /api/v1/content-ai/auto-update/publish` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L401) |
| `POST /api/v1/content-ai/auto-update/restore` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L407) |
| `GET /api/v1/content-ai/auto-update/history` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L413) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai.service.ts](../../apps/api/src/content-ai/content-ai.service.ts)
- [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-083](../Test-Design/flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md). Restore trong test chỉ được tác động WordPress fixture của chính lượt chạy.
