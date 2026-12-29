# Nâng cấp “Góc nhìn & Chính kiến” (Giải mã Video + Bình Luận Chuyển Hóa Chống Bản Quyền 100%) — Kết quả

Đã hoàn tất nâng cấp cơ chế **chỉ dựa vào ý tứ của video / content gốc để viết ra góc nhìn cá nhân độc bản (không lấy nguyên nội dung hay kể lại kịch bản video gốc, chống đánh bản quyền / reup 100%)** cho cả **Bài viết chuyên sâu** và **Kịch bản Video**, triển khai thành công trên `http://localhost:8080`.
**20/20 ID case phân biệt PASS + 4/4 cleanup PASS** trên Test Lab (`http://127.0.0.1:4407`), kèm kiểm chứng thực tế trên Reel `https://www.facebook.com/reel/4547555095495842` đạt **100% độ độc bản (`score: 100`, trùng lặp 7-gram `0.3%`, `copiedPhrases: []`, `isCopyrightSafe: true`)**. Không quy đổi thành 618/688 case trong Test Design tổng.

## 1. Phạm vi thay đổi mã nguồn (15 file sản phẩm — cách ly hoàn toàn)

### Backend (`apps/api`)
- `apps/api/src/content-marketing/opinion-originality.util.ts` *(mới)*: Bộ kiểm soát độc bản & chống bản quyền 3 lớp:
  1. **Tách biệt kịch bản gốc khỏi khâu chấp bút (`buildTransformativeContextForPrompt`):** Khi nguồn là bản phiên âm video hoặc bài viết dài (>= 75 âm tiết), không đưa nguyên văn lời thoại vào prompt viết bài mà chỉ truyền bản tóm lược ý tứ đã chuyển hóa + danh sách `forbiddenSnippets` (các cụm câu đặc trưng trong nguồn bị cấm sao chép/nhại lại).
  2. **Đo lường độ độc bản toán học (`evaluateOriginalityAgainstSource` / `evaluatePairOriginality`):** So khớp N-gram (7-syllable Vietnamese shingles) và dò chuỗi từ trùng nguyên văn liên tiếp (>= 12 âm tiết) trên cả `facebookPost` lẫn `videoScript`.
  3. **Hỗ trợ vòng lặp tự động viết lại chống bản quyền** khi phát hiện bất kỳ vế câu nào bị lọt từ nguồn gốc.
- `apps/api/src/content-marketing/opinion-analyze.logic.ts`: Nâng cấp `aiOpinionAnalyze` để chắt lọc ý tứ cốt lõi bằng vốn từ biên tập mới 100% (không chép nguyên câu thoại/lời bình video gốc), sinh 3 hướng luận điểm cá nhân độc lập.
- `apps/api/src/content-marketing/opinion-generate.logic.ts`:
  - Áp dụng **Tỷ lệ Bình luận Chuyển hóa (≤ 15% gợi nhắc ngữ cảnh khái quát / 85%–90% tư duy phân tích tâm lý – xã hội & góc nhìn riêng của người viết)** cho cả 5 phong cách văn phong, nghiêm cấm kể lại tiểu sử/diễn biến theo trình tự video gốc.
  - Tích hợp `enforceOriginalityIfLongSource` tự động kiểm định và viết lại nếu phát hiện trùng lặp câu chữ với video/content gốc, trả chỉ số `meta.originality` về giao diện.
- `apps/api/src/content-marketing/content-marketing.service.ts`: Tự động chắt lọc ý tứ trước khi viết cho cả **link video/bài viết** lẫn **văn bản content dài người dùng dán trực tiếp** (`>= 80` từ) để đảm bảo mọi nguồn đầu vào đều được viết mới khác hoàn toàn nội dung gốc.
- `apps/api/src/content-marketing/opinion-video-story.util.ts`, `opinion-article-extractor.util.ts`, `openai.service.ts`, `Dockerfile`: Giải mã video đa phương thức (`ffmpeg` + `yt-dlp` + Whisper STT + Vision OCR) và lọc sạch tiền tố lượt xem/cảm xúc (`"6 triệu lượt xem · 179K cảm xúc | ..."`) khỏi tiêu đề mạng xã hội.

### Frontend (`apps/web`)
- `apps/web/src/types/content-marketing.ts`, `apps/web/src/lib/content-marketing-form.ts`, `apps/web/src/hooks/use-content-marketing.ts`: Bổ sung kiểu dữ liệu `originality` trong `OpinionGenerateResult['meta']`.
- `apps/web/src/components/content-marketing/personal-opinion-form.tsx` & `personal-post-studio.tsx`:
  - Hiển thị rõ cam kết `🛡️ Chế độ chống bản quyền: AI chỉ mượn ý tứ chủ đề để viết góc nhìn độc bản của riêng bạn — không chép lại lời kể hay cấu trúc video gốc` ngay trên thẻ trích xuất nguồn.
  - Hiển thị huy hiệu `🛡️ Độc bản X% · Chống bản quyền` trên thanh trạng thái kết quả (`opinion-originality-badge`).
  - Giữ nguyên tuyệt đối mọi thành phần giao diện của tab `Chủ đề thương hiệu`, `OpinionResultMoreActions` và toàn bộ các tab khác trên web app.

## 2. Kết quả Kiểm thử Tự động tại Test Lab & Bằng chứng Cleanup riêng biệt

Test Lab chạy tại `http://127.0.0.1:4407` (`$env:TEST_LAB_PORT='4407'; node scripts/test-lab/opinion-anticopyright-server.cjs` và `node scripts/test-lab/run.cjs <suite>`).

| Suite | Run ID | Số case | Kết quả Test | Kết quả Cleanup |
|---|---|---:|---|---|
| `opinion-upgrade-typecheck` | `edb653a93e6d` | 1 | **PASS** | **PASS** |
| `opinion-upgrade-logic` | `6acf33e2e949` | 9 | **PASS** | **PASS** |
| `opinion-upgrade-regression` | `09c5c491abc9` | 4 | **PASS** | **PASS** |
| `opinion-upgrade-ui` | `4d01ff94aad3` | 6 | **PASS** | **PASS** |

- Bằng chứng kết quả từng lượt chạy: `tmp/test-lab-opinion-anticopyright-v2/<runId>.json`.
- Bằng chứng cleanup độc lập từng lượt chạy:
  - `tmp/test-lab/edb653a93e6d/cleanup.json` (`status: "PASS"`)
  - `tmp/test-lab/6acf33e2e949/cleanup.json` (`status: "PASS"`)
  - `tmp/test-lab/09c5c491abc9/cleanup.json` (`status: "PASS"`)
  - `tmp/test-lab/4d01ff94aad3/cleanup.json` (`status: "PASS"`)
- Ảnh chụp trình duyệt thực tế sau triển khai trên `localhost:8080`:
  - Máy tính (`1440×920`): `tmp/test-lab/4d01ff94aad3/desktop.png`
  - Điện thoại (`390×844`): `tmp/test-lab/4d01ff94aad3/mobile.png`
- Lưu vết minh bạch lịch sử: các lượt chạy trước khi cô lập scope baseline (`530e29f15d6d` tại `tmp/test-lab-opinion-upgrade/` và `51d7192fa5ba`, `62f4b0bbc4a4` tại `tmp/test-lab-opinion-anticopyright/` khi có tác vụ song song sửa `opinion-result-more-actions.tsx`) được giữ nguyên không chỉnh sửa.

## 3. Kiểm chứng Thực tế Chống Bản Quyền trên Reel `4547555095495842` & Giới hạn Phạm vi

- **Kiểm chứng thực tế trên container `aibeego-api:opinion-3step-20261227-local` với `https://www.facebook.com/reel/4547555095495842` (chế độ `Sâu lắng cảm xúc`, `Đồng ý quan điểm`, `Tôi – các bạn`):**
  - `originality.score: 100` (**100% độc bản**), `shingleOverlapPct: 0.3%`, `maxVerbatimSyllables: 7`, `copiedPhrases: []`, `isCopyrightSafe: true`.
  - Tiêu đề nguồn đã được làm sạch thành `"Niềm tự hào từ mảnh đất Gia Lai #Traitim77 | Trái tim 77"`.
  - Cả `facebookPost` và `videoScript` hoàn toàn không còn kể lại tiểu sử nhân vật hay lặp lại câu chữ thuyết minh của video gốc, mà triển khai 100% thành bài suy ngẫm & lập luận góc nhìn cá nhân mới mẻ.
- **Cách ly hệ thống & Giới hạn theo `AGENTS.md`:**
  - Chỉ build và recreate `marketingspa-api` và `marketingspa-web`; PostgreSQL, Redis, Worker, Nginx và toàn bộ các tab khác trên web app hoạt động bình thường, không ghi/restore đè DB website.
  - Các suite tự động trong Test Lab chạy trên môi trường cô lập (`--network none` / intercepted UI context); không đánh dấu 618/688 case trong Test Design tổng là đã chạy; chưa tự động hóa Meta OAuth/App Review thật hay UAT định tính người dùng cuối trong CI.
