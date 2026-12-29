# Kết quả nâng cấp Tạo nội dung cho mẫu bằng AI & Outline (Mockup Studio)

- **Ngày hoàn tất:** 2026-12-26
- **Hợp đồng kiểm thử:** [UPGRADE-TEST-CONTRACT.md](./UPGRADE-TEST-CONTRACT.md)
- **Báo cáo thiết kế tham chiếu:** [REPORT.md](./REPORT.md)
- **Test Lab:** `http://127.0.0.1:4386` (`blockedRunsCount: 0`)
- **Bản local đã triển khai:** `http://localhost:8080` (dùng local `marketingspa-postgres`, không chạm VPS `116.118.45.72:5433`)

## 1. Phạm vi file sản phẩm đã cập nhật (chỉ trong vùng Landing Page AI)

- `packages/shared/src/landing-page-ai-brief-suggest.ts` — Bổ sung gợi ý AI cho `field: 'description'`, mục tiêu `'booking'`, bộ lọc chống bịa cam kết Spa (`không đau 100%`, `đẹp vĩnh viễn`, `trị dứt điểm`, `chuẩn y khoa`, `ISO`, `FDA`), giữ `description` tùy chọn để tương thích ngược form brief cũ.
- `packages/shared/src/landing-page-template-content.ts` — Bổ sung `buildTemplateContentManifest`, `computeTemplateStructureFingerprint`, `validateOutlineDirection`, `validateApprovedOutline`, kiểu `TemplateContentBoxPlan`, `TemplateContentBoxCoverage`, `TemplateContentOutlineResult`, mục tiêu `'booking'`.
- `packages/shared/src/landing-page-template-content-plan.ts` — Gắn ID từng hộp (`boxId`, `itemId`, `titleSlotId`, `descriptionSlotId`) vào Outline, phân nhánh ngữ cảnh Spa (`Sương Spa` / `Điêu khắc chân mày`...), bộ đếm `summarizeTemplateBoxCoverage`, CTA mục tiêu đặt lịch `Gửi nhu cầu đặt lịch`.
- `apps/api/src/landing-pages/dto/landing-pages.dto.ts` — Bổ sung `GenerateTemplateOutlineDto`; mở rộng `SuggestLandingPageBriefDto` cho `'description'` và `'booking'`.
- `apps/api/src/landing-pages/landing-page-ai.service.ts` — Bổ sung `generateTemplateOutline`; nâng cấp `generateTemplateContent` (chia batch theo section, bám Outline từng hộp, 1 lượt repair có giới hạn khi thiếu slot, trả về `boxCoverage` + `structureFingerprint`); hỗ trợ `suggestBriefField` cho `description`.
- `apps/api/src/landing-pages/landing-pages.controller.ts` & `apps/api/src/landing-pages/landing-pages.service.ts` — Thêm `GET /api/v1/landing-pages/template-services` (theo đúng `organizationId` & `isActive: true`) và `POST /api/v1/landing-pages/:id/ai-template-content/outline` (read-only, tách riêng `templateOutlineIdem`, không ghi DB trang).
- `apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx` & `apps/web/src/components/landing-pages/landing-page-template-content.css` — Dựng lại giao diện Split-pane đúng mockup (xanh đậm `#062d24` / `#0a3d30`, cam `#ff7b1a`), thanh preview `Desktop`/`Mobile` có cân đối chiều cao các hộp cùng hàng, tự điền Hồ sơ Spa (`✓ Từ hồ sơ Spa`) + danh mục dịch vụ (`✓ Từ danh mục dịch vụ`), nút `Gợi ý AI` ngay trên `Mô tả dịch vụ` & `Khách hàng mục tiêu`, khung **Dàn ý nội dung (Outline)** riêng hiển thị sẵn với sửa từng hộp & `Dùng Outline này`, bước `1 Thông tin` → `2 Xem đề xuất` → `Nội dung đã vào bản nháp`, thu gọn `Thông tin bổ sung` (giá/ưu đãi, ảnh, đọc URL, chính sách, đánh giá).

## 2. Kết quả kiểm thử tự động tại Test Lab (`http://127.0.0.1:4386`)

Mọi lượt chạy tách riêng kết quả chức năng và kết quả cleanup; các lượt FAILED lịch sử được giữ nguyên để truy vết lỗi đã phát hiện và sửa.

| Mã / Suite | Lượt chạy cuối | Chức năng | Cleanup | Ghi chú |
|---|---|---|---|---|
| `spa-review-lp-ai-upgrade-api` (`LP-AI-UP01..04`) | `5601dc543ead` | **PASS (4/4)** | **PASS** | Manifest 2/3/4 hộp, khóa/ẩn, bỏ icon-only, fingerprint, Outline Sương Spa, chặn ý thừa/trùng/trống, chặn cam kết Spa, generate theo Outline + repair slot, `template-services` theo org. |
| `spa-review-lp-ai-upgrade-ui` (`LP-AI-UP05`) | `9be3fd9dde34` | **PASS (1/1 · 7/7 assertions)** | **PASS** | Chromium UI: màu `#062d24`/`#ff7b1a`, tự điền hồ sơ & dịch vụ, Gợi ý AI mô tả/khách hàng, chặn 4 ý trên 3 hộp, tạo/sửa/duyệt Outline, xem đề xuất 3/3 hộp, Desktop/Mobile, áp dụng atomic (0 conflict, chưa publish), responsive 768/390/320 không tràn ngang, 0 lỗi JS. |
| `spa-review-g0-baseline` (`LP-AI-UP06`) | `1cc6d86b48c8` | **PASS (2/2)** | **PASS** | Chụp baseline source/runtime sau build local; `appReviewDiffs: []` so với G0 `bb2ab3ed58f5` và baseline trước đó `197de6ebfb43`. |
| `spa-review-oauth-api` (`LP-AI-UP06`) | `c5d7fc4341f8` | **PASS (7/7)** | **PASS** | Hồi quy Facebook OAuth & Pages API trong PG16 tmpfs + Redis7 cô lập. |
| `spa-review-login-ui` (`LP-AI-UP06`) | `9f5ffbe397c9` | **PASS (1/1)** | **PASS** | Hồi quy Login → Sidebar Content → Kết nối kênh trong Chromium. |

### Lỗi thật do kiểm thử phát hiện & đã sửa trong code sản phẩm

1. **Đếm nhầm thẻ chỉ có icon/ảnh không có trường chữ (`LP-AI-UP01`, run `778af0ed95d7`):** `buildTemplateContentManifest` từng đếm item chỉ có `url`/`icon` là 1 hộp text (`iconOnlyBoxes: 1`). Đã sửa trong `packages/shared/src/landing-page-template-content.ts` để chỉ đếm item có ít nhất 1 trường chữ hợp lệ (`title`/`description`/`question`/`answer`/`name`/`price`), không tính `alt`.
2. **Nút áp dụng bị khóa nhầm sau khi AI trả về Outline (`LP-AI-UP05`, run `36cea83a86c2`):** `setOutlineData(data.outline)` sau khi sinh nội dung làm lệch `contextFingerprint` so với `generationContext` ban đầu khiến `briefDirty = true` và khóa nút `Dùng nội dung này`. Đã đồng bộ `syncedGenerationContext` với `nextOutlineState` trong `landing-page-template-content-dialog.tsx`.
3. **Lỗi TypeScript khi build monorepo:**
   - Tách riêng `templateOutlineIdem` trong `landing-pages.service.ts` thay vì dùng chung map `templateContentIdem`.
   - Giữ `description` là optional trên `LandingPageBriefSuggestInput` trong `landing-page-ai-brief-suggest.ts` để tương thích ngược với `landing-page-ai-brief-fields.tsx`.

## 3. Kiểm chứng trực tiếp trên môi trường local (`http://localhost:8080`)

- Rebuild & khởi động sạch bằng `docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d --build api worker web`.
- Xác nhận `marketingspa-api` kết nối đúng DB local (`postgres:5432/marketingspa`), không chạm VPS.
- `GET http://localhost:8080/api/v1/landing-pages/template-services` → `200 OK`.
- `POST http://localhost:8080/api/v1/landing-pages/ai-suggest-brief` (`field: 'description'`, Sương Spa – Điêu khắc chân mày) → `201 Created`, `source: "ai"`, trả về đủ 3 gợi ý AI.
- `GET http://localhost:8080/landing-pages` → `200 OK`; xác nhận chunk tĩnh mới `/app/apps/web/.next/static/chunks/7094-f572480ba1a891c1.js` chứa đầy đủ giao diện Studio & Outline mới.

## 4. Bảo vệ Facebook App Review (`marketingautoaz.com` · App ID `1045516051171576`)

- Không sửa bất kỳ file nào thuộc Auth, Sidebar dùng chung, Subscription, Meta OAuth/callback/Pages hay Policy công khai (`appReviewDiffs: []`).
- Chưa đụng vào cấu hình Meta hoặc dữ liệu production/VPS.
