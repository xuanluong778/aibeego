# Test Design & Contract — Nâng cấp “Góc nhìn & Chính kiến” (3 Bước – 1 Chạm & Phân tích Chuyên sâu)

Tài liệu chốt **Input cụ thể** và **Expected (Oracle)** từ yêu cầu sản phẩm trước khi thực thi tại Test Lab.
Phạm vi kiểm thử hoàn toàn cô lập (`--network none` cho unit/logic/typecheck, fixture context cô lập cho UI trình duyệt Chromium, không ghi DB website, không gọi Meta/LLM trả phí thật).

## 1. Danh mục Test Case Tự động hóa

### Suite 1: `opinion-upgrade-typecheck` (1 case)
- **OP-TYPE-01 — Kiểm tra TypeScript `noEmit` cho toàn bộ 9 file Backend & 5 file Frontend đã nâng cấp**
  - **Bước & Input:** Biên dịch kiểm tra kiểu (`noEmit: true`) cho 9 file API (`openai.service.ts`, `opinion-article-extractor.util.ts`, `opinion-video-story.util.ts`, `opinion-originality.util.ts`, `opinion-analyze.logic.ts`, `opinion-generate.logic.ts`, `content-marketing.dto.ts`, `content-marketing.service.ts`, `content-marketing.controller.ts`) và 5 file Web (`content-marketing.ts`, `content-marketing-form.ts`, `use-content-marketing.ts`, `personal-opinion-form.tsx`, `personal-post-studio.tsx`).
  - **Expected:** `apiErrors: []`, `webErrors: []`, `noEmit: true`, `apiTargetCount: 9`, `webTargetCount: 5`.

### Suite 2: `opinion-upgrade-logic` (9 case)
- **OP-LOG-01 — Bóc tách nội dung sạch từ HTML báo điện tử & phát hiện URL dán trực tiếp**
  - **Input:** HTML bài báo có `application/ld+json` / `<article>` về câu chuyện *"Người anh bật khóc ngày em trai tốt nghiệp Học viện Kỹ thuật Quân sự"* kèm khối `<nav>`, `<footer>`, *"Tin liên quan"*; chuỗi URL đơn lẻ `https://vnexpress.net/demo-story.html`.
  - **Expected:** `extractCleanArticleFromHtml` lấy đúng `title` và nội dung các đoạn cốt truyện sạch, loại bỏ menu/quảng cáo/tin liên quan; `detectSingleUrlInText` nhận diện đúng URL đơn lẻ và trả `null` với văn bản câu chuyện thường.
- **OP-LOG-02 — Phân loại bản chất câu chuyện (`storyArchetype`) nhân văn vs. tranh chấp scandal**
  - **Input:** (A) Câu chuyện nhân văn *"Ba mẹ mất sớm, người anh nuôi em ăn học đến ngày tốt nghiệp Học viện Kỹ thuật Quân sự người anh bật khóc"*; (B) Tin tranh chấp *"Nhân vật A bị tố lừa đảo và gian lận tài chính"*.
  - **Expected:** (A) `storyArchetype === 'humanistic'`, khi viết bài **không** chèn câu cảnh báo scandal *"Lưu ý: đây là theo thông tin đang được chia sẻ — hiện chưa đủ dữ kiện để kết luận"*; (B) `storyArchetype === 'controversial'`, khi có `unverifiedClaims` bắt buộc giữ nguyên cảnh báo an toàn thông tin chưa kiểm chứng.
- **OP-LOG-03 — Lập luận Chính kiến theo 3 nhánh `agree` / `disagree` / `neutral` giữ trọn chi tiết gốc**
  - **Input:** Câu chuyện người anh nuôi em tốt nghiệp Học viện Kỹ thuật Quân sự, `pronoun: 'toi_cac_ban'`, `writingStyle: 'expert'`, chạy lần lượt với `stance: 'agree'`, `stance: 'disagree'`, `stance: 'neutral'` trên mock LLM provider xác định + kiểm tra cả prompt gửi đi và output.
  - **Expected:**
    - Prompt gửi cho LLM chứa nguyên vẹn chi tiết câu chuyện gốc (`Học viện Kỹ thuật Quân sự`, `ba mẹ mất sớm`, `bật khóc`), đúng cặp xưng hô `Tôi` – `các bạn` và chỉ dẫn phong cách `PHÂN TÍCH CHUYÊN SÂU`, kèm `timeoutMs: 65000` và `responseFormat: 'json_object'`.
    - Nhánh `agree`: hướng dẫn đồng cảm & tôn vinh giá trị cốt lõi.
    - Nhánh `disagree` trên chuyện nhân văn: hướng dẫn **phản biện góc nhìn bề nổi / lãng mạn hóa sự hy sinh của đám đông**, cấm phản bác vô cảm tình thương nhân vật.
    - Nhánh `neutral`: hướng dẫn phân tích khách quan từ cả 2 chiều.
    - Ba kết quả đầu ra sạch nhãn dàn ý cấm (`FORBIDDEN_OUTLINE_STRINGS`) và khác biệt rõ theo 3 lập trường.
- **OP-LOG-04 — Tuân thủ 6 cặp Xưng hô & 5 Phong cách văn phong**
  - **Input:** Câu chuyện mẫu chạy qua các cặp xưng hô (`toi_cac_ban`, `minh_moi_nguoi`, `anh_em`, `chi_em`, `co_chu_anh_chi`, `tao_may`) và 5 phong cách (`expert`, `emotional`, `sharp`, `casual`, `inspirational`).
  - **Expected:** Prompt & kết quả template/AI ánh xạ chính xác đại từ tự xưng – độc giả (`Tôi/các bạn`, `Mình/mọi người`, `Anh/anh em`, `Chị/các em`, `Em/cô chú, anh chị`, `Tao/mày`) và đúng chỉ dẫn từng văn phong; `videoScript` luôn có dấu `/` ngắt hơi.
- **OP-LOG-05 — Tinh chỉnh nhanh 1 chạm với các chế độ mới (`more_expert`, `more_emotional`, `more_sharp`)**
  - **Input:** Bài viết gốc + gọi `rewriteOpinionPair` với `more_expert`, `more_emotional`, `more_sharp`.
  - **Expected:** Trả về bài viết và kịch bản đã tinh chỉnh đúng `rewriteMode`, không rỗng, không chứa nhãn dàn ý cấm.
- **OP-LOG-06 — Luồng 1-Click tự động đọc URL trong `ContentMarketingService.generateOpinion`**
  - **Input:** Gọi `service.generateOpinion({ sourceUrl: 'https://www.facebook.com/SomePage/posts/123456', stance: 'agree', writingStyle: 'expert' }, 'u1', 'org1')` khi chưa có Fanpage token và chưa dán `sourceText`.
  - **Expected:** Hệ thống tự động thử trích xuất nguồn trước; khi trang khóa riêng tư không lấy được chữ và không có `sourceText`, trả `BadRequestException` với thông báo tiếng Việt thân thiện hướng dẫn người dùng copy–paste nội dung câu chuyện (không âm thầm sinh bài rỗng sai chủ đề).
- **OP-LOG-07 — Bộ giải mã Video đa phương thức: Nhận diện link Reel/TikTok/Shorts, bóc luồng MP4 Facebook, lọc nhiễu Whisper & hợp nhất lời kể + chữ trên hình**
  - **Input:** Các URL `facebook.com/reel/...`, `fb.watch/...`, `tiktok.com/...`, `youtube.com/shorts/...`, HTML mẫu Reel chứa `browser_native_sd_url` + `browser_native_hd_url` + tiêu đề rác `"Facebook"`, cùng bản phiên âm có chèn câu ảo giác Whisper.
  - **Expected:** Nhận diện chuẩn URL video, ưu tiên luồng SD MP4 đầu tiên để tải nhanh, loại bỏ tiêu đề rác `"Facebook"`, lọc sạch câu ảo giác Whisper và gộp trọn vẹn `[Chữ trên hình + Lời kể video + Bối cảnh hình ảnh + Caption]`.
- **OP-LOG-08 — Triệt tiêu lỗi bịa tranh cãi dư luận giả & Tự động phân tích lại Video khi `sourceText` chỉ có caption ngắn (<45 từ)**
  - **Input:** Caption ngắn `"Niềm tự hào từ mảnh đất Gia Lai #Traitim77"` kèm `sourceUrl: 'https://www.facebook.com/reel/4547555095495842'` gọi qua `ContentMarketingService.generateOpinion` và kiểm tra `buildGeneratePrompt` khi có `debateIssue` cũ bị nhiễm mẫu tranh cãi.
  - **Expected:** Câu chuyện nhân văn/caption ngắn không bao giờ bị gán `mainControversy` kiểu *"Công chúng đang bất đồng về cách đánh giá đúng–sai..."*; prompt tự lọc sạch `debateIssue` giả, bắt buộc khẳng định `QUAN ĐIỂM CÁ NHÂN CỦA "TÔI"`, và luồng 1-Click tự bóc tách lại toàn bộ lời kể + chữ trong video thay thế caption 10 từ.
- **OP-LOG-09 — Chống đánh bản quyền / Reup 100%: Chặn transcript nguyên văn khỏi prompt viết bài, đo trùng lặp 7-gram & tự động viết lại góc nhìn độc bản**
  - **Input:** Toàn văn bản phiên âm video dài (> 200 từ) kèm tóm tắt ý chính đã chắt lọc; (a) bản nháp sao chép câu chữ từ video (*"ở cái tuổi mà nhiều người vẫn còn đang học hành vui chơi..."*); (b) bản bình luận góc nhìn chuyển hóa độc lập; (c) mock LLM lần 1 cố tình lọt câu gốc từ video để kiểm tra vòng lặp tự sửa bản quyền; (d) tiêu đề Facebook chứa `"6 triệu lượt xem · 179K cảm xúc | ..."`.
  - **Expected:**
    - `buildTransformativeContextForPrompt` không đưa lời thoại nguyên văn của video vào `thematicContext` và trích xuất danh sách `forbiddenSnippets` (>= 3 cụm cấm sao chép).
    - `evaluateOriginalityAgainstSource` bắt chính xác bản nháp đạo văn (`isCopyrightSafe === false`, `copiedPhrases.length >= 1`) và xác nhận bản bình luận chuyển hóa đạt `isCopyrightSafe === true`.
    - `generateOpinionPair` tự động kích hoạt lượt gọi thứ 2 (`CẢNH BÁO BẢN QUYỀN`) để viết lại độc bản hoàn toàn (`autoRewritten: true`, `isCopyrightSafe: true`, `score >= 92`).
    - `cleanSocialTitle` lọc sạch tiền tố lượt xem/cảm xúc của Facebook.

### Suite 3: `opinion-upgrade-regression` (4 case)
- **OP-REG-01..04 — Hồi quy nguyên vẹn 4 bộ test Opinion hiện có của dự án**
  - **Input:** Chạy nguyên bản không sửa đổi `scripts/test-opinion-analyze.ts`, `scripts/test-opinion-generate.ts`, `scripts/test-opinion-topics.ts`, `scripts/test-opinion-complete.ts`.
  - **Expected:** Cả 4 bộ test thoát với `exitCode === 0` và in `PASS`.

### Suite 4: `opinion-upgrade-ui` (6 case trên Chromium thật)
- **OP-UI-01 — Giao diện 3 bước tối giản hiển thị ngay ô Dán câu chuyện / Dán đường link**
  - **Input:** Mở `/content?tab=create&section=personal`, chuyển sang tab `Góc nhìn & Chính kiến`.
  - **Expected:** Hiển thị rõ Bước 1 (`Đưa câu chuyện hoặc đường link vào đây`, nút `Dán nhanh`, 2 tab `Dán nội dung chuyện` / `Dán đường link`), Bước 2 (3 thẻ lớn `Đồng ý quan điểm`, `Không đồng ý`, `Trung lập` + ô ý riêng không bắt buộc), Bước 3 (các pill `Xưng hô` & `Phong cách văn phong`), mục `Tùy chọn nâng cao` mặc định đóng gọn.
- **OP-UI-02 — Luồng người dùng dán câu chuyện thật + chọn Quan điểm / Xưng hô / Văn phong + Viết bài 1 chạm**
  - **Input:** Dán câu chuyện *"Ba mẹ mất sớm, người anh nuôi em ăn học đến ngày tốt nghiệp Học viện Kỹ thuật Quân sự người anh bật khóc"*, chọn `Không đồng ý`, xưng hô `Mình – mọi người`, văn phong `Thẳng thắn sắc sảo`, bấm `Phân tích & Viết theo quan điểm của tôi`.
  - **Expected:** Request `POST /api/v1/content-marketing/opinion/generate` gửi đầy đủ `sourceText` chứa câu chuyện gốc, `stance: 'disagree'`, `pronoun: 'minh_moi_nguoi'`, `writingStyle: 'sharp'`; khung kết quả hiển thị thanh xác nhận AI + 2 tab `📝 Bài viết chuyên sâu` và `🎬 Kịch bản Video` chuyển đổi mượt mà.
- **OP-UI-03 — Luồng Dán đường link: Trích xuất thành công & Hướng dẫn thân thiện khi link khóa riêng tư**
  - **Input:** Chuyển sang tab `🔗 Dán đường link`, (a) nhập link bài báo công khai bấm `Đọc nội dung link`; (b) nhập link khóa riêng tư bấm `Đọc nội dung link`.
  - **Expected:** (a) Hiện thẻ xanh `✅ Đã trích xuất nội dung từ đường link` kèm tiêu đề; (b) Khi link khóa riêng tư, hiện hộp hướng dẫn tiếng Việt thân thiện kèm ô dán thủ công ngay bên dưới.
- **OP-UI-06 — Luồng Dán link Video (Facebook Reel): Nút "Đọc nội dung video", xóa dữ liệu cũ khi đổi link, thẻ 🎬 Video & gợi ý luận điểm theo 3 lập trường**
  - **Input:** Nhập `https://www.facebook.com/reel/4547555095495842`, bấm `Đọc nội dung video`, lần lượt chuyển giữa `Đồng ý quan điểm` và `Không đồng ý`.
  - **Expected:** Nút tự đổi nhãn thành `Đọc nội dung video`; khi đổi link mới không gửi kèm `sourceText` cũ; hiển thị thẻ `🎬 Đã nghe lời kể & đọc chữ từ Video` chứa chi tiết *Học viện Kỹ thuật Quân sự*; hộp `💡 Gợi ý hướng lập luận cá nhân` tự động cập nhật đúng luận điểm khi đổi giữa các thẻ Quan điểm.
- **OP-UI-04 — Responsive Mobile (390px) không tràn ngang, nút bấm rõ cho người yếu công nghệ**
  - **Input:** Đổi viewport sang `390×844` (điện thoại).
  - **Expected:** `document.documentElement.scrollWidth <= window.innerWidth + 1`, cả 3 bước và nút cam tạo bài đều hiển thị rõ, bấm được, không lỗi JS console/pageerror.
- **OP-UI-05 — Cách ly hoàn toàn: Không làm ảnh hưởng tab `Chủ đề thương hiệu` và các tab khác của Content Studio**
  - **Input:** Chuyển qua lại tab `Chủ đề thương hiệu`, bấm `Dùng mẫu` ở từng chế độ, kiểm tra các tab cấp trên (`Tạo Content`, `Thư viện bài viết`, `Auto Post`, `Lịch đăng`, `Kết nối kênh`).
  - **Expected:** Tab `Chủ đề thương hiệu` giữ nguyên 100% form chọn nhóm chủ đề & nút `Tạo bài viết`; các tab khác hiển thị bình thường, 0 lỗi `pageerror`, 0 request ghi trái phép vào DB website.

## 2. Phạm vi Chưa Tự Động Hóa / Không Nhận Vơ
- Không quy đổi các case trên thành 618/688 case trong bộ Test Design tổng của toàn hệ thống.
- Chưa nhận PASS cho: gọi LLM trả phí live ngoài Internet trong CI cô lập, Facebook OAuth/Meta App Review thật, và UAT định tính với người dùng thật.
