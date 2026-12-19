# [FLOW-084] Knowledge, topical map và thư viện Writing Skills cho Content SEO

> Rà soát source ngày 12/12/2026. Writing Skills tại `/content-seo?tab=skills`; knowledge/topical map dùng trong các bước viết bài.

## 1. Điều kiện tiên quyết

Đăng nhập; schema SEO/skill/map. Có tài liệu của mình hoặc KB RAG thuộc phạm vi được phép. Chỉ các nhánh sinh AI cần provider; CRUD/import/export không mặc định đều tốn AI.

## 2. Tác nhân

Người viết/biên tập skill, ContentAiKnowledgeService, ContentAiSkillsService, SEO KB và RAG doanh nghiệp.

## 3. Thành phần hệ thống

[Knowledge service](../../apps/api/src/content-ai/content-ai-knowledge.service.ts), [skills service](../../apps/api/src/content-ai/content-ai-skills.service.ts), [skill UI](../../apps/web/src/components/content-seo/writing-skills-panel.tsx), [SEO KB UI](../../apps/web/src/components/seo-settings/knowledge-base-section.tsx). Models `SeoAiKnowledgeBase`, `SeoAiKnowledgeDocument`, `ContentAiWritingSkill` và nguồn RAG liên quan. Topical map được lưu dưới dạng JSON trong knowledge document có `sourceType: topical_map`, không có bảng ContentAiTopicalMap riêng.

## 4. Quy trình

1. Tạo/clone/chọn SEO KB; thêm text hoặc import URL/file, kiểm tra nội dung đã trích xuất và trạng thái. RAG doanh nghiệp FLOW-047 vẫn là một nguồn khác.
2. Đọc knowledge/options và preview theo keyword, knowledgeMode, seoKbId/ragKbId; chỉ đưa nguồn truy cập được vào context. Có fallback phải phân biệt context thật và nội dung tạo theo mẫu.
3. Tạo/sửa/lưu/xóa topical map; chọn node và liên kết project khi viết. Map không phải cam kết đã tạo hoặc xuất bản đủ mọi bài.
4. Duyệt skill/preset, cài preset, clone skill của mình, tạo/sửa/bật tắt/xóa; import/export Markdown. Mặc định skill và lựa chọn `none` có ý nghĩa khác nhau.
5. AI tạo draft skill trả đề xuất để người dùng xem và lưu; không tự áp dụng mọi phần do AI trả về. Resolve skill/context khi chạy bài đơn/hàng loạt.

## 5. Input / output

Input: tài liệu, URL/file, keyword và source IDs; skill prompt/rules/slug/Markdown/default setting. Output: KB/context preview, map/node, skill/preset và block ngữ cảnh dùng khi sinh bài.

## 6. Ngoại lệ và giới hạn

Phân biệt quyền user sở hữu SEO KB/skill/map và quyền tổ chức trên RAG. Không cho ID nguồn khác lọt vào context hoặc export. Markdown/tài liệu là dữ liệu không tin cậy, không được thay system policy. Token/context bị giới hạn; có cấu hình KB không chứng minh retrieval đưa đúng bằng chứng hoặc mọi tài liệu đã indexed.

## 7. Liên quan

FLOW-047, FLOW-078, FLOW-080, FLOW-082. Không thay thế cấu hình giọng văn social FLOW-038.

<!-- BEGIN CODE COVERAGE -->
## 8. Đối chiếu màn hình và API trong source

Danh sách dưới đây được trích từ khai báo route; quy tắc nghiệp vụ và ngoại lệ nằm ở các mục trên. URL API đầy đủ có tiền tố `/api/v1`.

**Màn hình / route web**: `/content-seo`, `/settings`.

| Method / URL | Khai báo trong source |
| --- | --- |
| `GET /api/v1/content-ai/knowledge/options` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L76) |
| `POST /api/v1/content-ai/knowledge/preview` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L82) |
| `GET /api/v1/content-ai/topical-maps/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L88) |
| `POST /api/v1/content-ai/topical-maps/generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L94) |
| `POST /api/v1/content-ai/topical-maps` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L100) |
| `DELETE /api/v1/content-ai/topical-maps/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L106) |
| `GET /api/v1/content-ai/skills` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L116) |
| `POST /api/v1/content-ai/skills` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L122) |
| `POST /api/v1/content-ai/skills/ai-generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L128) |
| `POST /api/v1/content-ai/skills/import-markdown` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L134) |
| `POST /api/v1/content-ai/skills/default` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L140) |
| `POST /api/v1/content-ai/skills/presets/:presetSlug/install` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L146) |
| `GET /api/v1/content-ai/skills/:id/export` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L152) |
| `POST /api/v1/content-ai/skills/:id/clone` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L158) |
| `GET /api/v1/content-ai/skills/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L164) |
| `PATCH /api/v1/content-ai/skills/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L170) |
| `DELETE /api/v1/content-ai/skills/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L180) |
| `POST /api/v1/seo-settings/knowledge-bases` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L78) |
| `PATCH /api/v1/seo-settings/knowledge-bases/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L84) |
| `DELETE /api/v1/seo-settings/knowledge-bases/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L94) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/clone` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L100) |
| `GET /api/v1/seo-settings/knowledge-bases/:id/documents` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L110) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/import-text` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L116) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/import-url` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L126) |
| `DELETE /api/v1/seo-settings/knowledge-bases/:id/documents/:docId` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L132) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/search` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L142) |

**Xử lý nền / điểm vào dùng chung**:

- [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts)
- [apps/api/src/content-ai/content-ai-knowledge.service.ts](../../apps/api/src/content-ai/content-ai-knowledge.service.ts)
- [apps/api/src/content-ai/content-ai-skills.service.ts](../../apps/api/src/content-ai/content-ai-skills.service.ts)

[Bảng đối chiếu toàn ứng dụng](./MATRIX-CODE.md).
<!-- END CODE COVERAGE -->

## 9. Test design

[TD-084](../Test-Design/flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md). Chưa tự động hóa các case mới; fixture phải có ground truth retrieval riêng.
