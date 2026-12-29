# Báo cáo lỗi: Tạo nội dung cho mẫu bằng AI còn sót nội dung demo và Outline chỉ chi tiết một Section

Ngày kiểm tra: 26/12/2026. Phạm vi: đọc source hiện tại, đối chiếu ảnh người dùng và đọc dữ liệu local. **Chưa sửa code, chưa sửa trang, chưa chạy lại AI, chưa build/deploy/push.**

## 1. Kết luận và bằng chứng quan trọng nhất

**Phản ánh của người dùng có cơ sở. Hai vấn đề chính nằm ở luồng chọn/áp dụng nội dung và phạm vi tạo Outline, không thể giải quyết chỉ bằng viết lại prompt.**

1. Nhiều chữ SEO trong bản nháp đang được đánh dấu `user`. Code chủ động bảo vệ những vị trí này và mặc định không chọn chúng khi áp dụng đề xuất mới. Vì vậy cùng một Section có thể có tiêu đề Spa nhưng box bên dưới vẫn là SEO.
2. API Outline hiện chỉ nhờ AI viết lại một Section chính. Những Section khác vẫn có bản kế hoạch mặc định, nhưng giao diện chỉ cho sửa chi tiết tiêu đề/ý hộp của Section chính. Do đó nhận xét “chỉ gợi ý được một Section” đúng với phần gợi ý AI và khả năng chỉnh sửa hiện tại; không có nghĩa response hoàn toàn không chứa Section khác.
3. Bộ rà soát chưa phát hiện đầy đủ chữ cũ trong box, CTA, nhãn phần và ảnh lệch chủ đề. Bộ đếm hộp chủ yếu đo đề xuất, chưa đo nội dung thực sự được chọn và áp dụng.
4. Đã có nút **Duyệt toàn trang** để duyệt thay thế cả vị trí được bảo vệ nếu không khóa. Đây là cơ chế cần kế thừa; không cần xóa cơ chế bảo vệ hoặc tự ghi đè tất cả nội dung người dùng.

### 1.1. Dữ liệu local đã đọc

Trang được kiểm tra là URL builder đã xuất hiện trong hội thoại, ID `2a68892a-e811-4647-a29c-600827b46cc8`, slug `agency-portfolio-cream-editorial-sales`. Bản hiện tại có nhiều chuỗi đặc trưng khớp ảnh. Không có lịch sử response AI/selection của đúng thời điểm chụp ảnh nên không đồng nhất hai thời điểm này.

Đọc bằng `BEGIN READ ONLY` → `SELECT` → `ROLLBACK` trong `marketingspa-postgres`. Không ghi DB, không truy cập DB VPS, không gọi dịch vụ bên ngoài.

| Quan sát | Kết quả thực tế tại thời điểm chụp bằng chứng |
|---|---|
| Số block trong draft | 17; 14 block không bị hidden/disabled ở cấp block. Số này chưa trừ từng phần tử ẩn riêng. |
| Nguồn trường trong draft | 131 khóa `ai`, 38 khóa `user`; đây là số nhãn nguồn, không phải 169 nội dung đã được nghiệm thu. |
| Header thương hiệu | `Sương Spa`, nguồn `ai`. |
| Header CTA | `Nhận tư vấn khóa học`, nguồn `user`. |
| Hero H1 | `Học SEO bài bản, thực hành trên website của bạn`, nguồn `user`. |
| Hero subheadline | Nội dung nghiên cứu từ khóa, tối ưu website, nguồn `user`. |
| Benefits box | `Học nhiều nhưng chưa biết bắt đầu từ đâu?`, `Đã làm SEO nhưng chưa biết đo hiệu quả?` và các chữ cũ khác, nguồn `user`. |
| Features box | Ba tiêu đề Google/Entity, Audit/Onpage, Technical SEO có nguồn `user`; mô tả box đầu đã chuyển sang Spa, nguồn `ai`. |
| Nhãn Gallery/CTA | `PHƯƠNG PHÁP ĐÀO TẠO`, `TƯ VẤN KHÓA HỌC`, nguồn `ai`. Nhãn `ai` không chứng minh đúng chủ đề. |
| Nguồn URL đã lưu | Có `meta.contentSource`, domain `daotaoseodigi.com`. Điều này không chứng minh lần sinh mới nhất đã gửi `sourceId`. |
| Bản published | Khác draft; Header vẫn `Đào Tạo SEO Digi`, Hero vẫn nội dung SEO. |

Bằng chứng đã lọc, không lưu toàn bộ spec/CRM/thông tin đăng nhập: [AUDIT-EVIDENCE.json](./AUDIT-EVIDENCE.json). File có thời điểm, hash source, hash draft/published và 24 mẫu trường nội dung.

**Lưu ý:** trạng thái trang `PUBLISHED` không có nghĩa mọi chỉnh sửa trong builder đã được xuất bản lại. Bản nháp và bản public khác nhau là hành vi bình thường. Chưa có căn cứ kết luận dữ liệu giá 800.000đ/giảm 20% trong ảnh là do AI bịa vì chưa có brief của lượt tạo đó.

## 2. P0-01 — Chuyển đổi toàn trang vẫn giữ Hero và nhiều box của chủ đề cũ

P0 trong báo cáo này là mức chặn nghiệm thu luồng chuyển nội dung toàn trang, không phải kết luận có lỗ hổng bảo mật.

**Đã xác nhận bằng source và dữ liệu:**

- `packages/shared/src/landing-page-template-content.ts:965`, `protectedTemplateSlotIds`: bảo vệ trường `user`, nhóm trường `user`, trường khóa, và một số nội dung khác bản mẫu gốc chưa mang nguồn `ai`.
- `apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx:945`: khi sinh toàn trang, mặc định chọn proposal sẵn sàng/ẩn dữ liệu thiếu nhưng loại `data.protectedSlotIds`.
- Dữ liệu trong mục 1 cho thấy đúng những phần SEO nổi bật đang có nguồn `user`.
- `...dialog.tsx:1103`, `approveCompleteReview` đã cho phép người dùng xác nhận thay thế các vị trí bảo vệ không khóa.

**Nguyên nhân:** người dùng hiểu “Tạo đề xuất mẫu” là đổi toàn trang theo dịch vụ mới; hệ thống lại mặc định xử lý như cập nhật có giữ lại nội dung đã chỉnh. Nhập đủ brief không thay đổi quy tắc bảo vệ này. Chưa có bằng chứng để kết luận ai/thao tác nào đã gắn nhãn `user` cho từng chữ SEO trước đó. Luồng `onApply` hiện ghi trường được áp dụng là `ai` trừ proposal nguồn `user`; chưa thấy nó tự đổi mọi kết quả AI thành `user`.

**Hướng sửa đề xuất:**

1. Giữ bảo vệ hiện tại; thêm lựa chọn rõ ràng trong chính dialog: **Cập nhật phần chưa chỉnh** / **Viết lại nội dung toàn trang**.
2. Với chế độ toàn trang, hiển thị trước số vị trí sẽ thay và số bị khóa sẽ giữ; yêu cầu duyệt rõ phạm vi thay thế. Tái sử dụng `approveCompleteReview`, preview và lịch sử hoàn tác.
3. Chữ nguồn `user` nhưng lệch chủ đề vẫn phải xuất hiện trong danh sách cần xử lý, không được âm thầm coi là đã hoàn thành.
4. Nếu có khóa/không duyệt thay thế, hiển thị “còn N vị trí đang giữ nguyên”; không báo toàn trang đã chuyển xong.

**Nghiệm thu:** trên fixture khóa học giống bản đang lỗi, chỉ sau khi người dùng duyệt chế độ thay toàn trang, các trường không khóa phải đổi theo Spa hoặc được duyệt ẩn khi thiếu dữ kiện. Thử cả hủy xác nhận: không đổi draft/public.

## 3. P0-02 — Rà soát bản xem trước chưa bắt đủ nội dung cũ còn hiển thị

**Đã xác nhận từ source:** `packages/shared/src/landing-page-template-content-review.ts:18` kiểm tra missing, pending hide/show, tiêu đề chung/trùng và tiêu đề chưa áp dụng. Nhánh so sánh proposal với preview chỉ cảnh báo `headline`/`seo.title`; không bao phủ tương đương cho `items.title`, `items.description`, CTA, eyebrow, trust point. Hàm không nhận brief để kiểm tra tính nhất quán chủ đề. Vị trí không có proposal cũng bị bỏ qua.

Vì vậy Features có tiêu đề box SEO nhưng mô tả Spa có thể không sinh cảnh báo cụ thể về sự lệch chủ đề đó. Trường nguồn `user` không đồng nghĩa đã phù hợp với dịch vụ mới.

**Hướng sửa:** rà soát trên spec sau áp dụng thử, bao gồm toàn bộ chữ/ảnh còn thực sự hiển thị. Phân biệt: đề xuất chưa áp dụng, nội dung người dùng yêu cầu giữ, dấu vết mẫu cũ, lệch giữa tiêu đề–mô tả, dữ kiện chưa xác nhận. Dùng so sánh mẫu trước/sau và ngữ cảnh brief; không chặn mù mọi từ “SEO” trên toàn hệ thống vì dịch vụ thật có thể là đào tạo SEO.

**Nghiệm thu:** case Spa có H2 Spa + title box SEO phải cảnh báo đúng `blockId/slotId`, dẫn tới đúng vị trí. Bản thật về khóa học SEO không bị báo sai chỉ vì có từ SEO. Cho phép lưu nháp còn việc phải rà soát, nhưng không gắn nhãn sẵn sàng chạy quảng cáo.

## 4. P1-01 — Outline AI và trình sửa Outline chỉ tập trung một Section

**Đã xác nhận từ source:**

- `apps/api/src/landing-pages/landing-page-ai.service.ts:75`, `generateTemplateOutline`: lấy `manifest.primaryBoxSectionId`; prompt chỉ trả `{heading, ideas}` cho “phần nội dung chính”. Kết quả `baseline.map` chỉ sửa Section có `blockId === primaryId`.
- `packages/shared/src/landing-page-template-content.ts:901`: chọn primary theo thứ tự ưu tiên Benefits/Features/Process…
- `...dialog.tsx:2006`: bộ đếm và lời dẫn nói một tiêu đề + N ý; form dùng `primaryOutlineSection`; hàm cập nhật chỉ thay Section chính.
- `...dialog.tsx:2124`: “Xem Outline toàn trang” chỉ liệt kê câu hỏi/đếm ý bằng text, không cho sửa ý của từng Section khác.

**Hướng sửa:** response Outline theo từng `blockId`, gồm câu hỏi/tiêu đề chính và toàn bộ `boxId → idea` của Section đó. AI xử lý đủ các Section thuộc phạm vi đã chọn, theo ngân sách/batch; ghi rõ Section nào dùng fallback. UI dùng danh sách Section thu gọn, mở từng phần để sửa tiêu đề và ý của từng box, giữ màu và bố cục dialog.

Header/Footer/SEO, Hero, CTA, Form cần kế hoạch đúng vai trò; không ép mỗi phần thành ba box. Section có 2/3/4 box phải đúng số của chính nó. Block ẩn/khóa cần trạng thái rõ, không tự mở khóa.

**Nghiệm thu:** mẫu nhiều Section có 3 Benefits + 3 Features + 4 Process + 5 FAQ phải xem/sửa được toàn bộ ý của các Section này, không chỉ ba ý Benefits. Response `source:'ai'` không được làm người dùng hiểu rằng mọi Section đã do AI tinh chỉnh nếu thực tế chỉ một phần.

## 5. P1-02 — “Đủ hộp” và màn hình áp dụng chưa đo đúng kết quả thực tế

**Đã xác nhận từ source:**

- `...content-plan.ts:960`, `summarizeTemplateBoxCoverage`: đếm proposal `ready` hoặc `unchanged` có chữ; không nhận `selectedIds`, `confirmed`, kết quả apply hay preview cuối.
- `...dialog.tsx:496`: `liveCoverage` ưu tiên `result.boxCoverage`; bỏ/chọn proposal không làm chỉ số này phản ánh phần đã áp dụng.
- `...dialog.tsx:1180`: success summary dùng `groups.length` và `liveCoverage.filledBoxes`, trong khi `outcome.applied` có thể chỉ là một phần nhỏ.

**Hướng sửa:** tách ba số: **đã có đề xuất / đã chọn / đã áp dụng hợp lệ**. Kết quả cuối phải tính từ `outcome.spec` và `outcome.applied`, loại phần ẩn và ghi rõ phần khóa/giữ nguyên; không dùng số nhóm toàn response làm số Section đã đổi.

**Nghiệm thu:** bỏ chọn một title hoặc description, hoặc chỉ chọn một Section, phải giảm số hộp/Section thực sự hoàn tất tương ứng. Proposal `unchanged` còn chữ demo không đủ để tuyên bố nội dung đúng dịch vụ.

## 6. P1-03 — Fallback cố ý giữ nhãn phần cũ; AI cũng chưa có kiểm tra chủ đề đủ mạnh

**Đã xác nhận:** `...content-plan.ts:580` trả ngay `status:'unchanged', text:slot.current` cho `eyebrow`. Nhánh AI bình thường vẫn có thể viết lại eyebrow, nhưng khi fallback hoặc chữ cũ không bị kiểm tra ngữ nghĩa thì nhãn cũ còn lại. `landing-page-renderer.tsx:477` ưu tiên `block.eyebrow` có sẵn. Draft thực tế còn nhãn đào tạo/khóa học ở Gallery và CTA dù chúng mang nguồn `ai`.

**Hướng sửa:** tạo nhãn ngắn theo vai trò và dịch vụ trong cả fallback; không bê nguyên nhãn ngành cũ. Cho phép không hiển thị nhãn nếu không cần, theo quy tắc duyệt rõ ràng. Rà soát cả nhãn được renderer tự sinh nếu trường trống; không dùng nhãn “tham khảo” để che ảnh/nội dung sai chủ đề.

**Nghiệm thu:** chạy đầy đủ cả AI hợp lệ, AI trả thiếu, AI timeout và AI chưa cấu hình. Spa không còn `TƯ VẤN KHÓA HỌC`/`PHƯƠNG PHÁP ĐÀO TẠO` ngoài phần người dùng chủ động giữ và được cảnh báo.

## 7. P1-04 — Ảnh hợp lệ trong thư viện chưa đồng nghĩa đúng dịch vụ

**Đã xác nhận:** ảnh trong screenshot là hình SEO nhưng chữ đã nói điêu khắc chân mày. `...content-plan.ts:589` phân bổ `brief.imageIds` theo thứ tự/vòng lặp. `landing-pages.service.ts:2621`, `validateTemplateContentImages`, kiểm tra ID tồn tại trong thư viện của tổ chức; không đánh giá ảnh có liên quan Spa. Nếu không có ảnh, hệ thống đề xuất ẩn ảnh, cần được chọn/duyệt. Chưa có bằng chứng response/selection để kết luận ảnh SEO được chọn bởi người dùng hay giữ từ mẫu ở lượt cụ thể.

**Hướng sửa:** cho thấy ảnh sẽ dùng ở từng vị trí trước áp dụng; ưu tiên ảnh dịch vụ đã xác nhận, báo ảnh cũ chưa thay. Không tự coi ảnh trong cùng thư viện là ảnh cùng chủ đề. Nếu thiếu ảnh, yêu cầu chọn ảnh hoặc duyệt ẩn; không báo đủ nội dung quảng cáo khi vẫn còn ảnh SEO.

**Nghiệm thu:** thử không chọn ảnh, chọn ảnh Spa, chọn nhầm ảnh khóa học, và giữ ảnh khóa bị bảo vệ. Chỉ xác nhận ảnh đúng chủ đề khi có dữ kiện/duyệt tương ứng; không hứa bộ lọc luôn hiểu đúng nội dung ảnh.

## 8. P1-05 — URL khóa học có thể lấn át brief Spa và Outline đã duyệt

**Đường đi đã xác nhận, việc kích hoạt ở lần lỗi chưa xác nhận:**

- Draft lưu nguồn `daotaoseodigi.com`; khi mở dialog, `urlInput` lấy URL cũ nhưng `urlSource` ban đầu là null. URL cũ đơn thuần không tự kích hoạt `sourceContext`.
- Khi có `sourceId`, `landing-pages.service.ts:2734` tạo `brief.sourceContext = buildEditorialContext(urlSource)`; chưa có bước chặn xung đột ngành với brief Spa.
- `landing-page-template-editorial.ts:113`: context nhận diện khóa học và trả `kind:'course'`.
- `landing-page-ai.service.ts:83`: Outline có `sourceContext` đi thẳng baseline; `:202` content chuyển sang bộ sinh editorial.
- `...content-plan.ts:280`: nhánh editorial dùng `editorialPlan`; có ghép `approvedOutline.boxes`, nhưng không áp lại `approvedOutline.question` như nhánh thông thường. Tiêu đề Outline đã sửa có nguy cơ không được giữ ở nhánh này.

**Hướng sửa:** giữ nguồn tham khảo tách khỏi brief chủ đạo; khi URL nói khóa học mà dịch vụ là Spa, hỏi chọn nguồn đúng hoặc bỏ nguồn, không tự ưu tiên nội dung khóa học. Nếu tiếp tục dùng editorial, mọi tiêu đề/ý đã duyệt phải được tôn trọng hoặc báo rõ điều kiện không thể dùng; không âm thầm bỏ qua.

**Nghiệm thu:** có/không có `sourceId` là hai case riêng. Chuyển Spa sau khi đọc URL SEO phải phát hiện xung đột; đọc URL đúng dịch vụ vẫn hoạt động, giữ nguyên kiểm soát nguồn và tenant.

## 9. P1-06 — Hợp đồng Outline toàn trang và hết hiệu lực còn thiếu

**Đã xác nhận bằng đọc code, chưa thực thi các payload biên:**

- `validateApprovedOutline` tại `...content.ts:256` lặp những plan được gửi, bỏ qua block không tìm thấy; chưa bắt buộc đủ tất cả Section, chưa đối chiếu đầy đủ tập `boxId/itemId/slotId`, chưa chặn trùng Section. Với Section có hộp, nhánh `if (!plan.boxes) continue` vẫn bỏ qua kiểm tra hộp. Kiểm tra đủ số ý không thay thế kiểm tra đúng danh tính hộp.
- `outlineInputFingerprint` tại `...dialog.tsx:198` gồm thương hiệu, dịch vụ dạng chữ, mô tả, khách hàng, goal, outlineDirection, cấu trúc; chưa gồm `sourceId`/nội dung nguồn. Đọc URL mới mà các trường brief đã có chữ thì `readUrl` giữ các chữ đó; Outline cũ có thể vẫn được coi là current dù nguồn đã đổi.

**Hướng sửa:** chốt schema Outline theo Section/box ID, yêu cầu đủ phạm vi đã duyệt, không trùng/không lạc ID; kiểm tra ở server. Fingerprint phải phản ánh các dữ kiện thực sự ảnh hưởng kế hoạch, đặc biệt nguồn và phiên bản nội dung nguồn. Trả lỗi rõ, không tự gán ý nhầm hộp.

**Nghiệm thu:** thiếu Section, trùng blockId, đủ số lượng nhưng sai boxId/slotId, đổi URL với brief giữ nguyên, thêm/xóa/đổi thứ tự hộp; phải từ chối hoặc làm Outline hết hiệu lực đúng contract. Không thay oracle chỉ để payload được PASS.

## 10. P1-07 — Áp dụng nháp một phần cần diễn đạt đúng, không coi là hoàn tất toàn trang

**Đã xác nhận:** `...dialog.tsx:1127` cho phép xác nhận áp dụng nháp dù còn `reviewIssues`; chỉ cần có phần thực sự được áp dụng là vào màn hình `applied`. Cơ chế này hữu ích cho lưu nháp, không nên xóa. Tuy nhiên kết hợp với thiếu cảnh báo và số đếm ở trên dễ tạo cảm giác đã hoàn thành.

**Hướng sửa:** giữ lưu nháp một phần, nhưng hiển thị số việc còn lại và nút tới đúng vị trí; tách rõ “đã vào bản nháp” với “đã rà soát đủ nội dung”. Không tự publish. Cảnh báo đặc biệt cho giá/lịch/review thiếu dữ kiện; không khẳng định lịch “đã xác nhận” khi mốc lịch còn thiếu. Fallback Countdown hiện có thể dùng cặp `Lịch đã xác nhận` / `Cần bổ sung lịch chính thức` (`...content-plan.ts:772`), giống triệu chứng trong ảnh.

**Nghiệm thu:** thiếu lịch/giá/review thì có trạng thái cần bổ sung hoặc duyệt ẩn; không vừa khẳng định đã xác nhận vừa báo chưa có lịch. Áp dụng nháp không đổi published; chỉ thao tác xuất bản riêng đã được người dùng yêu cầu mới đổi public.

## 11. P2-01 — Cân đối box mới chắc ở preview, chưa bảo đảm đầu ra sau áp dụng

**Đã xác nhận phạm vi code:** `landing-page-template-content.css:300` cân chiều cao trong `.lp-template-ai` và preview desktop. `balanceCards` đi trong brief nhưng chưa thấy áp dụng thành thiết lập đầu ra tại `applyTemplateContent`; prompt viết cân độ dài vẫn được dùng dù bật/tắt. Chưa đo bằng browser nên không kết luận mọi box public đều lệch — renderer vốn có thể đã dùng grid stretch.

**Hướng sửa:** chốt ý nghĩa checkbox: cân độ dài chữ, cân khung cùng hàng hay cả hai. Nếu hứa cả đầu ra, phải kiểm tra spec/render cuối desktop/tablet/mobile, tránh CSS chỉ làm preview đẹp. Không ép chữ bằng cách cắt mất ý hoặc khóa chiều cao gây tràn.

**Nghiệm thu:** cùng bộ nội dung có tiêu đề dài/ngắn và ảnh khác tỷ lệ, so sánh preview với trang nháp/public fixture; text không bị cắt, không tràn ở mobile. Số box vẫn đúng, không tự thêm/xóa để tạo cảm giác cân bằng.

## 12. Vì sao các test PASS trước chưa bắt được tình huống này

Đã đọc [UPGRADE-TEST-CONTRACT.md](../landing-page-template-ai-outline-advisory/UPGRADE-TEST-CONTRACT.md), [UPGRADE-RESULTS.md](../landing-page-template-ai-outline-advisory/UPGRADE-RESULTS.md) và hai worker `spa-review-lp-ai-upgrade-api-worker.cjs`, `spa-review-lp-ai-upgrade-ui-worker.cjs`.

- Contract Outline trước tập trung một tiêu đề Section + 3 box; không yêu cầu AI gợi ý chi tiết và sửa được mọi Section của trang cũ.
- UI worker dùng API fixture; response content tại dòng 334 có `protectedSlotIds: []`. Vì vậy chưa mô phỏng trang thực tế có 38 nhãn `user` và các phần SEO cần thay có bảo vệ.
- API worker có kiểm manifest và nhiều tình huống hữu ích; không vì vậy mà suy ra lượt chuyển đổi toàn bộ trang cũ 17 block đã được kiểm chứng.
- PASS lịch sử chỉ có ý nghĩa trong phạm vi input/expected của lượt đó. Báo cáo này **không chạy lại** các suite và không đổi kết quả lịch sử.

## 13. Thứ tự sửa đề xuất và điều kiện chuyển mục

| Thứ tự | Nhóm công việc | Chỉ chuyển tiếp khi |
|---|---|---|
| 1 | Chốt contract toàn trang; fixture SEO cũ có provenance, khóa/ẩn, ảnh và nguồn URL | Expected độc lập đã được ghi; fixture không chứa CRM/token thật. |
| 2 | P0-01: chế độ toàn trang + duyệt thay thế + giữ khóa/hoàn tác | Ca thay toàn trang, hủy duyệt, giữ nội dung đã chỉnh, conflict đều đạt; cleanup đạt riêng. |
| 3 | P0-02, P1-02: rà soát nội dung thực + số đếm chọn/áp dụng | Không còn báo đủ hộp sai khi bỏ chọn hoặc còn chữ mẫu; không báo sai chủ đề hợp lệ. |
| 4 | P1-01, P1-06: Outline chi tiết toàn trang và hợp đồng ID/phiên bản | Đủ ý đúng từng Section/hộp; không dùng Outline cũ/sai ID. |
| 5 | P1-03/04/05: nhãn, ảnh, URL/fallback | AI lỗi hoặc nguồn lệch chủ đề không đưa lại chữ/ảnh khóa học vào trang Spa ngoài phần chủ động giữ và đã cảnh báo. |
| 6 | P1-07, P2-01: trạng thái nháp và cân box; kiểm tra tích hợp | Lưu/tải lại/undo/redo ổn định; preview và đầu ra thống nhất; không đổi published ngoài chủ ý. |
| 7 | Hồi quy vùng bảo vệ | Builder/form/tenant và Facebook App Review theo bộ hiện có đạt; bằng chứng chức năng và cleanup tách riêng. |

Không thêm editor mới hoặc sửa toàn bộ giao diện. Kế thừa dialog xanh/cam, slot collector, manifest, apply atomic, kiểm conflict, preview và lịch sử hoàn tác đang có. Không sửa auth, shared sidebar, Meta OAuth/callback/scopes, kết nối Page, chính sách công khai hay cấu hình `marketingautoaz.com`.

## 14. Các ca cần bổ sung trước khi sửa — tất cả CHƯA CHẠY

Input chung: bản sao fixture cô lập mô phỏng trang khóa học 17 block; thương hiệu `Sương Spa`, dịch vụ `Điêu khắc chân mày 3D`, goal `consult`, mô tả và khách hàng hợp lệ, ảnh thử đã xác nhận. Không dùng trực tiếp DB website làm nơi ghi test. Mỗi case phải ghi input/expected trước, actual từng bước, kết quả assertion và cleanup riêng tại Test Lab.

| ID | Input riêng và bước thực hiện | Expected cố định | Actual / trạng thái |
|---|---|---|---|
| FIX-01 | Hero/CTA/box SEO nguồn `user`; tạo đề xuất → duyệt thay toàn trang → áp dụng | Trường không khóa chuyển đúng brief hoặc được duyệt ẩn; không sót chữ cũ không được giải trình; public không đổi. | Chưa chạy. |
| FIX-02 | Như FIX-01 nhưng hủy xác nhận hoặc chọn giữ phần đã chỉnh | Không tự ghi đè; hiển thị rõ nội dung SEO còn giữ và số việc cần rà soát. | Chưa chạy. |
| FIX-03 | Khóa một box và sửa một slot trong lúc AI chạy → áp dụng | Không ghi đè khóa; conflict không tạo partial commit; trạng thái và số đếm đúng. | Chưa chạy. |
| FIX-04 | H2 Spa + item.title SEO + mô tả Spa + CTA khóa học → rà soát | Cảnh báo đúng trường lệch/chưa áp dụng; đối chứng brief khóa học SEO không bị chặn nhầm. | Chưa chạy. |
| FIX-05 | Benefits 3 box, Features 3, Process 4, FAQ 5 → tạo Outline → sửa ý cuối từng phần → duyệt → tạo chữ | Đủ Section thuộc phạm vi, mỗi hộp đúng ID và ý đã duyệt; không chỉ sửa Section primary. | Chưa chạy. |
| FIX-06 | Outline thiếu Section/trùng block/sai boxId hoặc slotId nhưng đủ số ý → gửi | Server từ chối rõ theo schema; không âm thầm map nhầm/đánh dấu đủ. | Chưa chạy. |
| FIX-07 | Đã duyệt Outline → đổi URL nhưng giữ brief dạng chữ; thêm/xóa/sắp xếp hộp | Outline cũ hết hiệu lực khi ngữ cảnh/cấu trúc ảnh hưởng thay đổi; không áp dụng sai phiên bản. | Chưa chạy. |
| FIX-08 | Đủ proposal cho 3 box → bỏ chọn description box 2 → chỉ chọn một Section → áp dụng | Số đề xuất/số chọn/số hoàn tất khác nhau chính xác; summary không báo cả trang đã đổi. | Chưa chạy. |
| FIX-09 | AI hợp lệ, thiếu slot, JSON lỗi, timeout, chưa cấu hình → tạo toàn trang | Fallback có thông báo; eyebrow/CTA không giữ nhãn khóa học mặc định cho Spa; không khẳng định dữ kiện thiếu. | Chưa chạy. |
| FIX-10 | Không ảnh; ảnh Spa; ảnh SEO; một ảnh khóa → xem và áp dụng | Chọn/ẩn có duyệt; ảnh sai chủ đề chưa được xác nhận không tính là hoàn tất quảng cáo. | Chưa chạy. |
| FIX-11 | Spa + URL SEO có sourceId; đối chứng không có sourceId; nguồn đúng dịch vụ | Phát hiện xung đột nguồn khi có; không tự kích hoạt nguồn chỉ vì lưu URL cũ; giữ Outline đã duyệt ở nhánh hỗ trợ. | Chưa chạy. |
| FIX-12 | Không nhập lịch/giá/review → tạo, kiểm tra, lưu nháp | Không bịa số hoặc xác nhận lịch chưa có; thiếu dữ kiện hiện rõ/ẩn sau duyệt; không tự publish. | Chưa chạy. |
| FIX-13 | Chữ dài/ngắn, ảnh nhiều tỷ lệ; bật/tắt cân box; desktop/tablet/mobile | Preview và render cuối đúng contract; không cắt chữ, không tràn; số hộp không đổi. | Chưa chạy. |
| FIX-14 | Áp dụng → undo/redo → lưu → tải lại; mock writer khác sửa slot | Nội dung/provenance/khóa/ẩn đúng sau mỗi bước; rollback nguyên tử khi conflict; public giữ nguyên. | Chưa chạy. |
| FIX-15 | Fixture 2 tenant + media/source của tenant khác; chạy hồi quy Review hiện có | Không đọc/áp dụng nhầm tenant; không đổi vùng Review, auth, quyền, callbacks và domain đã duyệt. | Chưa chạy. |

Setup/teardown phải nằm trong `try/finally`, đóng browser/server/container test và xác nhận baseline sau khi dọn, kể cả assertion lỗi. Chạy suite đã có adapter bằng `node scripts/test-lab/run.cjs <suite>` theo README. Case mới chưa có adapter phải ghi chưa tự động hóa; không gộp kết quả fixture/mocked provider thành kiểm chứng AI thật hoặc toàn bộ test design.

## 15. Phạm vi kiểm chứng và những điều chưa kết luận

**Đã làm:** đọc code web/shared/API/renderer và test fixture liên quan; đọc có giới hạn một trang local, chụp bằng chứng đã lọc. Đây là kiểm tra source/dữ liệu, không phải một lượt functional test PASS.

**Chưa làm:** tái hiện thao tác qua browser; gọi endpoint tạo nội dung/Outline; gọi AI provider; kiểm tra response cũ, lựa chọn đã duyệt của người dùng hoặc log của đúng lần lỗi; xác minh bundle web/container đang chạy khớp từng dòng source; đo chiều cao box thực tế; chạy lại suite cũ/mới hoặc hồi quy Facebook.

Không kết luận “AI không tạo đủ mọi slot” chỉ từ ảnh: dữ liệu chứng minh nhiều slot cũ bị bảo vệ, nhưng chưa có response của lượt lỗi để biết AI đã tạo đề xuất cho từng slot hay chưa. Không kết luận đã sẵn sàng quảng cáo; bản published local được đọc vẫn là nội dung SEO cũ. Không tuyên bố đã sửa lỗi hay đã PASS test.

Bằng chứng kiểm tra không thay source/draft/published trong khoảng lập báo cáo được ghi riêng tại [AUDIT-VERIFICATION.json](./AUDIT-VERIFICATION.json). Không dùng kiểm tra hash này thay cho kết quả chức năng hoặc hồi quy App Review.
