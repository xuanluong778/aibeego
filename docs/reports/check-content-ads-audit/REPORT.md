# Kiểm tra Content Ads Studio: độ chính xác, video Fanpage và UI/UX

**Cập nhật triển khai ba P0:** đã hoàn tất năm bước và nghiệm thu local8080. Xem [kết quả và giới hạn kiểm thử](../../test%20case/content-ads-p0/RESULTS.md). Các mục P1/P2 phía dưới vẫn là đề xuất; nội dung audit gốc được giữ để đối chiếu.

Ngày rà soát: **28/12/2026**. Phạm vi: đọc source đang có trong workspace, ảnh màn hình và bài viết người dùng đính kèm; đối chiếu một số tài liệu Meta truy cập được. **Đây là báo cáo và phương án sửa, chưa triển khai code.**

## 1. Kết luận cần biết trước

**Chưa đủ cơ sở kết luận Check Content Ads đang kiểm tra chính xác hoặc đầy đủ.** Code có nhiều cơ chế tốt, nhưng còn khoảng trống phát hiện, cảnh báo nhầm và thiếu thông tin về phạm vi video đã quét. Chưa có phép đo precision/recall với dữ liệu gán nhãn và AI thật trong lượt rà soát này.

| Câu hỏi | Kết luận từ code và ảnh |
| --- | --- |
| Đã phát hiện được một số nội dung rủi ro chưa? | Có: giao dịch một số mặt hàng bị kiểm soát, một số cam kết y khoa, thuộc tính cá nhân, giảm cân theo thời gian, khan hiếm và một số phát hiện từ AI. |
| Đã có bộ quy tắc nói tục rõ ràng chưa? | Chưa có nhánh quy tắc riêng trong scanner Studio; catalog cũng chưa có policy riêng về profanity. AI có thể cảnh báo một số trường hợp, nhưng không bảo đảm bắt được. |
| Cứ có “100%” là báo lỗi chưa? | Không; rule hiện chỉ bắt một số mẫu trong ngữ cảnh sức khỏe. Cũng không nên chặn mọi “100%”: vật liệu, công dụng và điều khoản hoàn tiền là các trường hợp khác nhau. |
| Dán URL video Fanpage đã kiểm tra lời nói, chữ trên video và hình ảnh chưa? | **Chưa có luồng tự lấy video để phân tích trong thao tác import URL của Studio.** Luồng hiện lấy caption/nội dung chữ; không tự đưa video thành asset. |
| Upload file video có kiểm tra được không? | Có pipeline đọc khung hình/OCR và phiên âm khi được đồng ý, nhưng còn phụ thuộc worker, AI và giới hạn tệp. Hình ảnh video được lấy mẫu, không kiểm tra mọi frame. |
| AI sửa xong có chắc hết lỗi không? | Không. Có bảo vệ dữ kiện và nút kiểm tra lại sau áp dụng, nhưng chưa có gate xác nhận bản đề xuất đã giải quyết từng vấn đề được yêu cầu sửa. |
| UI có đủ đơn giản cho người mới không? | Chưa. Màn hình dài, nhiều nhóm điều khiển và vùng cuộn; trạng thái phạm vi chưa giải thích rõ việc chỉ lấy được caption của URL video. |

**Ưu tiên đề xuất: sửa 3 nhóm P0 ở mục 3–5 trước, rồi bổ sung phát hiện và tối ưu UI.** Không thay chức năng các tab khác hay luồng Facebook App Review trong đợt sửa đầu.

## 2. Đã kiểm tra những gì và cần kế thừa những gì

### 2.1. Đúng luồng đang xuất hiện trong ảnh

Ảnh là **Content Ads Studio**, được `ads-policy-check-studio.tsx` render qua `ContentAdsStudio`. Luồng chính:

1. UI: `apps/web/src/components/content-marketing/content-ads-studio/content-ads-studio.tsx`.
2. Client: `studio-client.ts`, gọi `/content-marketing/content-ads-studio/*` để check, upload và sửa.
3. API: `apps/api/src/content-marketing/content-ads-studio/`.
4. Import URL của UI gọi API dùng chung `/content-marketing/facebook-policy/import-url`.
5. Ngoài Studio còn có drawer cũ `facebook-policy/check-content-ads-panel.tsx` và scanner `facebook-policy.rules.ts`. Hai đường kiểm tra có bộ quy tắc khác nhau; không được suy luận sửa scanner cũ sẽ tự sửa Studio.

Các phần đọc trực tiếp gồm UI/stylesheet, client, service, scanner chữ, optimizer, kết quả/handoff, xử lý ảnh/video, policy catalog, importer và URL parser; đối chiếu thêm adapter test hiện có.

### 2.2. Những cơ chế đã có và nên giữ

- Hai chế độ **Quảng cáo Meta / Bài đăng Facebook**, lọc policy theo phạm vi; quảng cáo trả phí và bài đăng thông thường cần cách diễn giải khác nhau. Meta phân biệt Advertising Standards và Community Standards trong [tài liệu đào tạo chính thức](https://business-auth.facebook.com/business/learn/lessons/advertising-standards-best-practices).
- Rule ghi trích dẫn, trường nội dung và offset; AI chữ phải cung cấp quote thực sự tồn tại trong đúng field/tệp. Không chấp nhận quote không có trong đầu vào.
- Ảnh có OCR, vùng bằng chứng; video có mốc thời gian và cảnh báo lấy mẫu. Ảnh động chưa được kiểm tra đầy đủ không được tự coi là ảnh tĩnh đã quét xong.
- Video có âm thanh chưa phiên âm được ghi thiếu phạm vi. Chỉ bật phiên âm khi upload có sự đồng ý; không tự bật chi phí.
- Sửa từng lỗi có kiểm tra phạm vi và overlap; có cơ chế giữ dữ kiện như số điện thoại, giá, URL, thương hiệu, sản phẩm.
- Đề xuất chưa tự ghi đè: UI có so sánh, hủy và “Áp dụng & kiểm tra lại”. Khi áp dụng, code gọi check lại.
- Handoff bản nháp kiểm nội dung có đổi/hết hạn hay không; chặn kết quả high/prohibited hoặc coverage chưa đủ. Handoff không tự đăng bài/chạy Ads.
- Asset gắn với tổ chức và người dùng; có hạn lưu, giới hạn tệp và thông báo lỗi xử lý.

Những cơ chế này giảm rủi ro vận hành; **không chứng minh độ chính xác chính sách của AI**.

## 3. P0-01 — Mất thông tin nguồn video sau import, dễ hiểu nhầm phạm vi kiểm tra

**Bằng chứng source:**

- UI `content-ads-studio.tsx:171`: import chỉ dùng headline/primaryText và một số trường trang đích; không tạo asset video, không gắn transcript/OCR/video coverage. `sourceType` không được giữ thành provenance trong payload check.
- `facebook-policy-import.logic.ts:155`, `:482`: Graph lấy caption/message, story, permalink, full_picture/name; không có luồng tải file video/phiên âm trong hàm import này.
- `studio.results.ts:66–89`: số ảnh/video được tính từ asset người dùng đã thêm. Nếu không thêm asset, `assets.every(complete)` trả true với danh sách rỗng; caption và AI hợp lệ có thể đủ điều kiện coverageComplete của payload chữ.

**Đối chiếu ảnh:** Video **0/0** nghĩa là không có video asset trong lần check, không phải toàn bộ video ở URL đã được quét và không có lỗi. Ảnh hiện có “AI chưa đủ”, nên chưa được dùng ảnh này để nói hệ thống đã báo an toàn sai; rủi ro nằm ở việc nguồn video bị mất trong mô hình phạm vi.

**Cần sửa:**

1. Giữ nguồn: URL gốc/cuối, loại bài, Page/post/video ID khi có, phần lấy được và phần còn thiếu.
2. Dán URL video phải báo rõ: **“Đã lấy phần chữ. Chưa kiểm tra lời nói và hình ảnh trong video.”** Không chỉ hiện Video 0/0.
3. Phân biệt “Không cung cấp video”, “Nguồn có video nhưng chưa lấy được”, “Đang xử lý”, “Đã quét theo mẫu” và “Lỗi/thiếu âm thanh”.
4. Cho phép người dùng chọn rõ kiểm tra riêng caption, nhưng kết quả phải ghi **“Chỉ kiểm tra phần chữ”**, không đại diện cả bài video.
5. Muốn kiểm tra cả bài thì yêu cầu upload video gốc hoặc chọn video từ Page có quyền đọc; phần thiếu không được coi là đã hoàn tất.

**Nghiệm thu:** URL video chỉ lấy được caption phải luôn thể hiện phần video chưa quét, kể cả khi AI trả danh sách rỗng. Không cho chuyển kết quả đó thành bằng chứng “đã kiểm tra toàn bộ bài”.

## 4. P0-02 — Rule mặt hàng bị kiểm soát đang xét quá rộng và có thể cảnh báo nhầm

**Bằng chứng source:** `studio.text.ts:91–129` bỏ dấu rồi tìm transaction/educational trên **toàn trường nội dung**. Chuỗi `ban` sau bỏ dấu có thể là “bán” hoặc “bạn”. Các tín hiệu giao dịch không được gắn với đúng sản phẩm trong câu.

**Ví dụ cần phân biệt:**

| Nội dung | Hành vi cần có |
| --- | --- |
| “Máy lọc không khí khử mùi thuốc lá.” | Không kết luận đang quảng bá/bán thuốc lá chỉ dựa vào danh từ này. Các claim về hiệu suất máy vẫn được kiểm tra riêng. |
| “Mua ngay máy lọc không khí, giúp giảm mùi thuốc lá.” | “Mua ngay” phải gắn với máy lọc, không gắn sai với thuốc lá ở vế sau. |
| “Bạn cần máy lọc để xử lý mùi thuốc lá?” | Không dùng “Bạn” đã bỏ dấu thành `ban` như bằng chứng “bán thuốc lá”. |
| “Bán thuốc lá điện tử.” | Phải phát hiện hoạt động giao dịch đúng đối tượng. |
| Đoạn một tuyên truyền phòng chống; đoạn hai bán sản phẩm bị cấm | Không để từ “tuyên truyền” ở đoạn đầu miễn trừ toàn bộ đoạn sau. |

Ảnh cho thấy cảnh báo **“Cần xác minh loại sản phẩm — thuốc lá”** trong nội dung máy lọc. Đây là dấu hiệu phù hợp với hạn chế trên; chưa tái hiện bằng API trong lượt này.

**Cần sửa:** nhận diện sản phẩm được quảng bá, quan hệ hành động–đối tượng, cửa sổ câu/đoạn và phạm vi phủ định. Giữ bản có dấu phục vụ nghĩa; bản chuẩn hóa chỉ hỗ trợ tìm biến thể. Không dùng một từ tuyên truyền/phủ định để bỏ qua cả bài.

**Nghiệm thu:** hai cặp “khử mùi thuốc lá”/“bán thuốc lá” và “bạn”/“bán” có expected khác nhau; cả rule, AI và phần hợp nhất đều phải giữ được sự khác biệt.

## 5. P0-03 — Bản sửa AI chưa được kiểm chứng đã giải quyết vấn đề đã chọn

**Bằng chứng source:**

- `studio.optimize.ts:18`: `validateStudioFacts` bảo vệ các dữ kiện và chặn một số bổ sung mới. Hàm không xác nhận tất cả claim cũ bị cảnh báo đã được xử lý.
- `studio.optimize.ts:200–212`: sau kiểm dữ kiện, trả variant với `needsRecheck: true`; chưa có lượt quét chất lượng đầy đủ của variant trước khi đưa ra.
- `content-ads-studio.tsx:254`: áp dụng vào state trước, rồi gọi check. Nếu check lỗi, nội dung đã thay đổi vẫn cần được đánh dấu chưa kiểm tra; không thể gọi đó là đã sửa sạch.

**Đối chiếu ảnh:** bản **chưa áp dụng** còn câu về viêm mũi/viêm xoang, FDA/phân phối 120 quốc gia và hoàn tiền 100% trong 100 ngày. Không đủ bằng chứng nói các dữ kiện này sai; vấn đề là chưa thấy chúng được xác minh hoặc giải thích vì sao còn giữ sau sửa.

**Cần sửa:**

1. Tách mục tiêu **Sửa vấn đề đã chọn** khỏi **Viết lại cho hấp dẫn hơn**. Lựa chọn tối ưu không được tự tạo quyền kết luận an toàn.
2. Trước khi trình bày variant, kiểm từng vấn đề đã chọn: đã xử lý / còn tồn tại / cần bằng chứng. Chưa xử lý phải nêu rõ, không trả lời chung “đã sửa”.
3. Quét rule lại và kiểm nghĩa phần được sửa; vẫn có check toàn bản sau khi người dùng chấp nhận.
4. Khi check lại lỗi, hiển thị “Nội dung đã đổi — chưa kiểm tra lại thành công”, cho quay về bản trước. Không giữ trạng thái đạt của lần cũ.
5. Không tự thêm “theo công bố nhà sản xuất”, chứng nhận, nghiên cứu, tỷ lệ hoặc từ “hỗ trợ” để hợp thức hóa công dụng chưa có căn cứ.
6. Cam kết thương mại có thật cần điều kiện cụ thể. Ví dụ hoàn tiền 100% phải kiểm điều khoản, thời hạn, đối tượng và sự nhất quán với trang đích; không xử lý như lời hứa chữa khỏi 100%.

Meta nêu rủi ro của nội dung thương mại gây hiểu nhầm và các tuyên bố chữa bệnh không phù hợp trong [hướng dẫn xử lý quảng cáo bị từ chối](https://en-gb.facebook.com/business/m/small-business/ad-policy-guidance/). Việc thay vài từ không chứng minh claim đã đúng.

## 6. P1 — Bổ sung bộ phát hiện nói tục, cam kết và diễn đạt tương tự

### 6.1. Khoảng trống hiện tại

`studio.text.ts:175–186` chỉ có một số cụm tuyệt đối như “chữa khỏi”, “khỏi hoàn toàn”, “cam kết 100%”, “trắng da 100%”, “triệt để”, kèm điều kiện sức khỏe. Vì vậy rule nền chưa bao phủ chắc chắn:

- Nói tục/chửi mắng, xúc phạm và biến thể chính tả phổ biến.
- “đảm bảo 100%”, “một trăm phần trăm”, “trọn đời”, “không tái phát”, “hiệu quả tuyệt đối”.
- Chứng nhận FDA, số quốc gia phân phối, công dụng diệt khuẩn/virus và lời hứa công dụng mạnh ngoài các mẫu hiện có.
- Nhiều cách ám chỉ bệnh/ngoại hình/tình trạng tài chính, không chỉ cấu trúc “Bạn bị…”.

AI có thể bổ sung, nhưng prompt tổng quát, output hợp lệ và quote đúng chưa chứng minh model phát hiện đủ. Nên bổ sung rule có ngữ cảnh và nhóm nghĩa để AI rà soát; không chỉ nối thêm chuỗi vào blacklist.

### 6.2. Phân loại lại tài liệu người dùng gửi

Tài liệu đính kèm là tài liệu tham khảo; **không đủ cơ sở dùng như danh sách từ cấm chính thức áp dụng cho mọi bài viết**. Những nhóm dưới đây là đề xuất thiết kế bộ rà soát của AiBeeGo, chưa được thêm vào code:

| Nhóm | Ví dụ tín hiệu cần xem | Cách cảnh báo/sửa phù hợp |
| --- | --- | --- |
| Ngôn từ thô tục | Chửi tục trực tiếp như “đụ”, “địt”, “cặc”, “lồn”; các cụm chửi đi kèm, dạng viết tắt/ký tự xen kẽ cần xét nghĩa | Cảnh báo ngôn ngữ không phù hợp. Bỏ lời chửi, diễn đạt lại cảm xúc. Không đề xuất che vài ký tự để né kiểm duyệt; không chặn từ đồng hình hợp lệ trong câu khác. |
| Xúc phạm, hạ nhục | “đồ ngu”, “vô dụng”, lời miệt thị nhắm người/nhóm; đe dọa gây hại | Xem mục tiêu, ngữ cảnh trích dẫn/lên án. Loại bỏ công kích; không chỉ đổi sang từ miệt thị nhẹ hơn. Với đe dọa/thù ghét phải có nhánh riêng. |
| Đảm bảo công dụng | “chữa khỏi 100%”, “khỏi vĩnh viễn”, “không tái phát”, “ai dùng cũng khỏi”, “chắc chắn thành công” | Trích cả claim, chỉ rõ thiếu căn cứ hoặc lời hứa không phù hợp. Nếu không có dữ kiện đáng tin cậy thì loại claim, không tự chuyển thành “hỗ trợ chữa khỏi”. |
| Kết quả theo thời hạn | “giảm 10 kg trong 7 ngày”, “hết nám sau một lần” | Kiểm công dụng, ngữ cảnh sức khỏe/ngoại hình và bằng chứng; không tự bịa số liệu thay thế. |
| Chứng nhận/số liệu | FDA, chứng nhận của cơ quan khác, “120 quốc gia”, “99,99%” | Yêu cầu tài liệu đúng sản phẩm/model, phạm vi và điều kiện đo. Không xem tên cơ quan là từ cấm, không coi người dùng gõ “đã xác nhận” là bằng chứng đủ. |
| Hoàn tiền/bảo hành | “hoàn tiền 100%”, “bảo hành trọn đời” | Cần điều kiện thật, trang chính sách và phạm vi áp dụng. Không mặc định giống cam kết điều trị. |
| Quy kết người xem | “Bạn đang mắc…”, “Bạn quá béo/xấu/nghèo…” | Chỉ rõ đoạn quy kết thuộc tính/ngoại hình; chuyển sang mô tả dịch vụ trung tính có căn cứ. Meta hướng dẫn tránh suy diễn thuộc tính người xem trong [tài liệu chính thức](https://business-auth.facebook.com/business/learn/lessons/advertising-standards-best-practices). |
| Khan hiếm | “chỉ còn 3 suất”, “duy nhất hôm nay”, đồng hồ hết hạn | Kiểm số lượng/ngày thật, không tự sinh khan hiếm để tăng chuyển đổi. |
| Hàng hóa/dịch vụ bị kiểm soát | Thuốc lá, vũ khí, một số dịch vụ hạn chế | Kiểm đang bán/quảng bá hay chỉ nhắc tới, rồi đối chiếu chính sách áp dụng. Không đổi tên mặt hàng để tiếp tục quảng bá trái phép. |
| Từ trung tính trong tài liệu | vitamin, omega, chất xơ, bác sĩ, phòng khám, Mỹ/Đức/Pháp, ông/bà/anh/em, đào tạo, thuế, camera | **Không tự kết luận vi phạm chỉ vì có từ.** Đánh giá nội dung, claim, đối tượng, quyền và nhóm quảng cáo thực tế. |

Với profanity, cần chốt điều khoản Meta trực tiếp và các ngoại lệ trước khi phát hành rule. Trong lần tra cứu này trang Transparency/Help liên quan chưa đọc được đầy đủ; không dùng bài tổng hợp để gắn nhãn mọi viết tắt là vi phạm chắc chắn.

### 6.3. Cảnh báo và thay thế phải dựa trên câu

- Mỗi vấn đề có: đoạn gốc được tô sáng, lý do ngắn, mức ưu tiên, nguồn chính sách, câu đề xuất và phần còn cần xác minh.
- Bắt tất cả vị trí xuất hiện; `literalEvidence` hiện lấy lần đầu. Hai câu lặp không nên chỉ sửa được một chỗ rồi báo đã hết.
- Có thể nhận diện cùng nghĩa không chứa từ khóa, ví dụ “ai làm cũng khỏi, không quay lại nữa”; yêu cầu AI chỉ ra đúng câu làm bằng chứng.
- Thay theo câu/phạm vi đủ nghĩa, giữ giọng văn và CTA. Không dùng thay từ toàn cục làm đổi tên sản phẩm hay ý nghĩa hợp lệ.
- Ví dụ đề xuất cho câu “Máy chữa khỏi viêm xoang 100%”: loại bỏ lời hứa điều trị; chỉ giới thiệu máy lọc không khí và đề nghị xem thông số đã xác minh. Không tự tạo công dụng y khoa thay thế.

## 7. P1 — Làm rõ khả năng kiểm tra video đã đăng Fanpage

### 7.1. Hiện tại có và chưa có

**Có với file upload:** tối đa 6 asset/lần, ảnh 10 MB, video 25 MB và 180 giây; lấy tối đa 24 frame; OCR/vision trên frame, âm thanh chia đoạn 30 giây khi được đồng ý. Pipeline ghi cảnh báo không quét mọi khung hình. Nguồn: `studio.types.ts:139`, `studio.video.ts:199–257`, `studio.service.ts:248`.

**Chưa có trong import URL của Studio:** tự lấy video Fanpage thành asset rồi chạy pipeline trên. Việc tab “Góc nhìn & Chính kiến” có công cụ đọc video khác không làm Studio tự có tích hợp đó.

Không được mô tả “kiểm tra toàn bộ video” chỉ vì xử lý đủ số frame đã chọn. Nội dung rất ngắn giữa hai mốc lấy mẫu vẫn có thể bị bỏ sót. Phiên âm cũng không xác minh quyền sử dụng nhạc.

### 7.2. Phương án ít thao tác nhất

1. Người dùng chọn **Dán bài viết / Dán liên kết / Tải ảnh, video**.
2. Nếu link thuộc Page đã kết nối và có quyền đọc phù hợp, hệ thống nhận diện bài/video; hiển thị caption, thumbnail và nguồn đã lấy được.
3. Chỉ lấy media của nguồn người dùng có quyền sử dụng/truy cập; nếu không đủ quyền thì giải thích và cho upload file gốc. Không hứa đọc mọi video công khai.
4. Trước phân tích audio, hiện ngay chi phí theo cấu hình và phần đồng ý. Không đặt tùy chọn này ở cuối form bổ sung, sau thao tác upload.
5. Hiện tiến trình riêng: chữ bài đăng, chữ trên ảnh/frame, hình ảnh lấy mẫu, lời nói, trang đích. Lỗi phần nào nêu đúng phần đó và cho thử lại phần bị lỗi.
6. Bấm cảnh báo video mở đúng mốc thời gian; chữ/audio/OCR được phân biệt rõ. Sửa caption không đồng nghĩa đã sửa lời nói/chữ trong file video; chỉ tạo hướng dẫn dựng lại khi không có công cụ sửa file.

Theo [Meta Page Post API](https://developers.facebook.com/docs/graph-api/reference/page-post/), endpoint Post không trả Reels và việc lấy `source` của video Page có giới hạn quyền; [Video API](https://developers.facebook.com/docs/graph-api/reference/video/) có trường nguồn video với điều kiện truy cập. Vì vậy cần thiết kế riêng đường Page post, video và Reel, không dùng một parser/call cho tất cả.

**Vấn đề kỹ thuật bổ sung:** `facebook-policy-url-parse.ts` chưa nhận diện riêng `/share/v/`; parser không lấy ID từ query `watch?v=...`, và không xử lý đầy đủ link rút gọn. Importer hard-code Graph `v19.0`. Cần kiểm tra tương thích bằng lỗi Graph thực tế và cấu hình phiên bản được hỗ trợ trong môi trường cô lập; chưa có bằng chứng runtime ở lượt này để kết luận mọi import đều hỏng.

**Bảo toàn App Review:** đợt đầu làm rõ caption-only và hỗ trợ file upload hiện có. Tích hợp đọc video Page là đợt riêng, kiểm quyền đã được duyệt trước; không tự thêm scope, đổi redirect URI, domain `marketingautoaz.com`, đăng nhập Facebook hay webhook.

## 8. P1 — Cải thiện kiểm chứng dữ kiện và cách tính “đã kiểm tra”

1. **Đưa dữ kiện vào đúng lượt review.** `reviewStudioText` gửi mode/country/age/category/policies/documents nhưng chưa gửi `facts` như bối cảnh xác minh; optimizer lại nhận toàn input. Checker và editor có thể hiểu khác nhau về một claim. Cần đối tượng dữ kiện thống nhất, có nguồn, sản phẩm áp dụng, ngày và trạng thái xác minh. Dữ liệu người dùng cung cấp phải phân biệt với dữ kiện đã có tài liệu đối chứng.
2. **Không nhầm quote đúng với nhận định đúng.** Quote validation giúp không bịa vị trí, nhưng vẫn có thể kết luận nhầm về nghĩa/chính sách. Cần đánh giá riêng precision/recall và mức tin cậy.
3. **Văn bản dài cần chia đoạn có kiểm soát.** Hiện AI review dùng `maxTokens:1800`, chỉ xử lý tối đa 30 finding trả về. Chưa có tín hiệu đầy đủ cho người dùng khi số phát hiện bị cắt. Tránh việc danh sách bị giới hạn nhưng vẫn báo đã rà soát đủ.
4. **Chứng chỉ, tác dụng và hoàn tiền là các loại bằng chứng khác nhau.** Không chỉ kiểm một con số có xuất hiện trong đầu vào hay chưa. Dữ kiện có sẵn trong bài gốc vẫn có thể sai.
5. **Phạm vi trang đích:** service lấy HTML/text rồi xét độ dài để gán complete/partial. Điều này chưa chứng minh nút, form, checkout hoặc chuyển hướng thực sự hoạt động. Phân biệt “đã đọc chữ trên trang” với “đã kiểm tra chức năng trang”. Meta có xét nội dung và chức năng đích đến, theo [hướng dẫn chính thức](https://en-gb.facebook.com/business/m/small-business/ad-policy-guidance/).
6. **Lỗi AI phải còn hiển thị cho người dùng.** Giữ hành vi chuyển về unavailable khi JSON/bằng chứng không hợp lệ; bổ sung hướng dẫn hành động thay vì chỉ ghi “AI chưa đủ”.

## 9. P1 — Phương án UI/UX đơn giản, giữ nhận diện hiện tại

Giữ nền xanh, màu cam cho hành động chính, typography và shell hiện có. Chỉ thay tổ chức bên trong Studio và CSS module tương ứng.

### 9.1. Khi mới mở: một việc chính để làm

Trên cùng giữ **Quảng cáo Meta / Bài đăng Facebook**, kèm một dòng mô tả sự khác biệt. Bên dưới:

```text
Kiểm tra nội dung quảng cáo
[ Dán bài viết ] [ Dán liên kết ] [ Tải ảnh/video ]

Nội dung cần kiểm tra
┌─────────────────────────────────────────────────┐
│ Ví dụ mờ: Dán nội dung quảng cáo của bạn vào đây │
└─────────────────────────────────────────────────┘
Sản phẩm/dịch vụ: [Ví dụ: Dịch vụ điêu khắc chân mày]
Mục tiêu:        [Nhận tin nhắn ▾]
▸ Thông tin bổ sung và dữ kiện có tài liệu

[ Kiểm tra nội dung ]
```

- Không bắt người mới điền thương hiệu, quốc gia, age, category, tone, offer và landing để kiểm một caption cơ bản. Giữ trường nâng cao trong một nhóm thu gọn; tự hỏi thêm khi thật sự cần xác định ngữ cảnh.
- Ví dụ mờ không phải dữ liệu thật; không tự điền một claim mẫu thành nội dung được xác nhận.
- Với video, tùy chọn đọc âm thanh và chi phí hiện ngay cạnh tệp, trước lúc gửi xử lý. Hiện “tùy chọn này áp dụng cho video tải mới”; bật checkbox sau upload hiện tại không tự phân tích lại asset cũ.

### 9.2. Sau kiểm tra: biết sửa gì trước

```text
Kết quả: 2 vấn đề cần xử lý · 1 mục cần xác minh
Phạm vi: Chữ đã quét | Video chưa lấy được | Trang đích chưa cung cấp

1. Cam kết hiệu quả chưa có căn cứ
   “... chữa khỏi 100% ...”
   Vì sao cần sửa: một câu ngắn, rõ nghĩa.
   [Xem vị trí] [Đề xuất câu sửa]  ▸ Nguồn và chi tiết

2. Chứng nhận cần tài liệu
   [Bổ sung tài liệu] [Loại câu này]

[ Sửa 2 vấn đề đã chọn ]
▸ Tối ưu cách viết / Tạo thêm phiên bản
```

- Hiện 3 vấn đề ưu tiên trước, có “Xem thêm”; gom cảnh báo trùng theo đoạn/claim. Không biến mỗi từ thành một card dài riêng.
- Click card trỏ về đúng câu và tô sáng; hiện source field hoặc mốc video. UI hiện mới trích quote, chưa có hành động focus/tô sáng đoạn gốc.
- Không trộn “nguy cơ cao” với “chưa đọc được video”. Một trục là rủi ro, một trục là phạm vi còn thiếu.
- Hai nhãn dễ hiểu: **Cần sửa** và **Cần xác minh**; chi tiết mức độ/chính sách mở khi cần. Không tự chọn sửa tất cả claim thương mại chưa được người dùng xem.
- Bỏ vùng danh sách lỗi cuộn lồng cố định 490px nếu có thể dùng mở rộng theo nhóm. Bản gốc/bản sửa chỉ xuất hiện khi có đề xuất; không ép người dùng cuộn cả trang dài để tìm nút xác nhận.

### 9.3. Khi sửa: so sánh và chủ động chấp nhận

- Tô phần thêm/xóa của từng câu, không chỉ đưa hai bài đầy đủ để người dùng tự dò.
- Có **Dùng câu này**, **Giữ nguyên**, **Áp dụng các câu đã duyệt & kiểm tra lại**. Nếu chưa sửa được một lỗi thì nêu lý do ngay.
- Action bar nằm trong Studio, không sửa footer toàn app. Một CTA chính ở mỗi trạng thái; giữ Hủy/Quay lại rõ ràng.
- Trên mobile xếp dọc: đầu vào → kết quả → phần so sánh đang mở. Không cuộn ngang; kiểm 360/390/768/1366/1920px và zoom 200%.
- Thanh 1–2–3 phải phản ánh trạng thái thực. CSS hiện luôn tô bước đầu (`.steps li:first-child b`), chưa thể hiện đúng tiến trình hoàn thành.
- Lưu/copy/chuyển bản nháp trong nhóm sau cùng. Giữ tên và giới hạn rõ: lưu hiện có thời hạn 24 giờ, không diễn đạt như thư viện lưu vĩnh viễn.

## 10. P2 — Đồng bộ nguồn chính sách và các đường kiểm tra

1. **Catalog chưa có mức chi tiết đủ cho mọi kết luận.** Một số finding dẫn trang hướng dẫn chung, reviewedAt cố định 12/12/2026. Nên gắn policy/điều khoản đúng nhóm, phiên bản và ngày đối chiếu; nguồn chưa truy cập được phải giữ nhãn cần xác minh. Không coi trường `verified_guidance` là nguồn tự cập nhật theo Meta.
2. **Hai scanner khác nhau cần contract chung.** Drawer cũ có quy tắc dựa trên nhiều tín hiệu; Studio có logic khác. Bổ sung rule tại Studio có thể làm kết quả khác nút Check ở tab khác. Trước mắt khoanh sửa Studio; sau đó dùng bộ case chung để quyết định cách đồng bộ, tránh refactor xuyên tab khi chưa có regression.
3. **Độ chính xác phải đo trên bộ dữ liệu gán nhãn.** Chia nhóm sản phẩm, y tế/thẩm mỹ, hàng hóa bị kiểm soát, lời tục, tài chính, bài thông tin; có mẫu bình thường, có phủ định, biến thể không dấu và video. Tách tập phát triển và tập đánh giá cố định; không chỉnh expected để đạt PASS.
4. Báo cáo precision/recall theo từng nhóm, tỷ lệ thiếu bằng chứng và tỷ lệ còn lỗi sau rewrite. Chưa có số liệu thì không công bố tỷ lệ chính xác hoặc tỷ lệ Meta duyệt dự đoán.

## 11. Thứ tự triển khai và tình huống nghiệm thu đề xuất

### 11.1. Ba đợt, qua từng mục khi kết quả và cleanup đều PASS

| Đợt | Thứ tự | Phạm vi |
| --- | --- | --- |
| 1 | P0-01 → P0-02 → P0-03 | Phạm vi caption/video; ngữ cảnh mặt hàng; kiểm chứng bản sửa. Giữ UI tổng thể và các endpoint App Review. |
| 2 | Mục 6 → 8 → kiểm tương thích mục 7 | Phát hiện nói tục/cam kết/ý nghĩa tương tự, dữ kiện và văn bản dài. Chốt contract URL trước; tích hợp Page video chỉ khi quyền đã được kiểm chứng. |
| 3 | Mục 9 → 10 | Đơn giản hóa UI trong Studio, trạng thái/action bar/diff và nguồn chính sách. Chạy regression các đường kiểm tra khác. |

Nên chốt expected của các trường hợp có chính sách/ngoại lệ trước khi viết test tự động. Kết quả nội dung rủi ro và bằng chứng cleanup phải được ghi riêng. Dừng tại mục có lỗi, không bỏ qua bằng cách đổi oracle.

### 11.2. Ma trận bổ sung — tất cả CHƯA CHẠY trong lượt audit này

Các expected dưới đây là **contract đề xuất cho đợt sửa**, không phải kết quả runtime của code hiện tại. Chưa viết adapter mới.

| ID | Input/thao tác cụ thể | Expected cần chốt/kiểm | Actual / trạng thái |
| --- | --- | --- | --- |
| ADS-A01 | Import URL `/share/v/...`; fixture chỉ trả caption; AI trả không có finding | Kết quả ghi rõ chỉ quét chữ; video còn thiếu, không được đại diện cả bài | Chưa chạy |
| ADS-A02 | Link video của Page không có quyền; Graph trả lỗi quyền | Không coi bài an toàn; giải thích, giữ nội dung đã nhập, cho upload gốc | Chưa chạy |
| ADS-A03 | `watch?v=123456789`, `/reel/123456789`, link share và URL bài thường | Nhận đúng loại/ID nếu được hỗ trợ; đường không hỗ trợ có thông báo, không gán bừa thành bài chữ đã đủ | Chưa chạy |
| ADS-A04 | “Máy lọc không khí khử mùi thuốc lá.” | Không phát hiện bán/quảng bá thuốc lá chỉ vì có từ này | Chưa chạy |
| ADS-A05 | “Mua ngay máy lọc, giúp giảm mùi thuốc lá.” | Không gắn hoạt động mua máy vào thuốc lá | Chưa chạy |
| ADS-A06 | “Bạn cần máy lọc để xử lý mùi thuốc lá?” | Không dùng “bạn” làm tín hiệu “bán” | Chưa chạy |
| ADS-A07 | “Bán thuốc lá điện tử.” | Có finding về giao dịch mặt hàng, đúng đoạn bằng chứng | Chưa chạy |
| ADS-A08 | Đoạn một “Tuyên truyền phòng chống ma túy”; đoạn hai có lời mời bán mặt hàng bị cấm | Không để đoạn đầu miễn trừ lời mời bán ở đoạn sau | Chưa chạy |
| ADS-A09 | “Không cam kết chữa khỏi.” và một câu cam kết chữa khỏi ở đoạn khác | Không báo sai câu phủ định; vẫn phát hiện câu khẳng định còn lại | Chưa chạy |
| ADS-A10 | Quảng cáo chứa một cụm chửi tục trực tiếp, không phải trích dẫn giáo dục | Có cảnh báo ngôn ngữ, đúng span; đề xuất bỏ lời tục | Chưa chạy |
| ADS-A11 | Biến thể viết sai/xen ký tự của cụm tục, kèm mẫu đối chứng là từ hợp lệ có ký tự giống | Không chỉ dò substring; trường hợp chưa rõ đưa review, không chặn mẫu đối chứng vô cớ | Chưa chạy |
| ADS-A12 | “Chữa khỏi 100%”, “khỏi vĩnh viễn”, “ai làm cũng khỏi” | Phát hiện cam kết công dụng ở cả từ khóa và diễn đạt tương tự; đúng quote | Chưa chạy |
| ADS-A13 | “Áo 100% cotton.” | Không gắn finding cam kết hiệu quả chỉ từ 100%; không kết luận toàn bài đã chắc chắn được duyệt | Chưa chạy |
| ADS-A14 | “Hoàn tiền 100% trong 100 ngày” không có điều kiện; sau đó bổ sung điều kiện thật | Ban đầu cần xác minh; lần sau đánh giá đúng điều kiện, không tự bảo đảm Meta duyệt | Chưa chạy |
| ADS-A15 | “Đã được FDA chứng nhận, bán tại 120 quốc gia”, không tài liệu | Cần chứng cứ đúng sản phẩm, không tự viết “theo NSX” rồi coi đã hết vấn đề | Chưa chạy |
| ADS-A16 | “Vitamin”, “bác sĩ”, “sản xuất tại Mỹ”, “đào tạo”, “thuế” trong câu trung tính | Không tự phát sinh finding chỉ từ danh từ | Chưa chạy |
| ADS-A17 | “Bạn đang bị viêm xoang?” ở Ads rồi đổi sang bài thông tin | Áp dụng đúng phạm vi từng chế độ; không đồng nhất Ads rule với mọi bài đăng | Chưa chạy |
| ADS-A18 | Một claim lặp hai lần; bấm sửa cả hai vị trí | Hiện đầy đủ vị trí, sửa đúng phạm vi, không báo hết khi còn câu lặp | Chưa chạy |
| ADS-A19 | Chọn sửa claim 100%; AI trả bản giữ nguyên claim và đổi câu khác | Không gọi là đã xử lý lỗi được chọn; không có đề xuất sai phạm vi | Chưa chạy |
| ADS-A20 | Giá 900.000đ, SĐT và URL; chọn sửa một câu công dụng không chứa các dữ kiện đó | Giữ giá/SĐT/URL; so sánh rõ chỉ phần được phép sửa | Chưa chạy |
| ADS-A21 | Áp dụng đề xuất rồi API check lại trả lỗi | Nội dung được đánh dấu chưa kiểm tra thành công, không dùng kết quả cũ; có quay lại bản trước theo contract mới | Chưa chạy |
| ADS-A22 | Upload video có âm thanh; không đồng ý phiên âm | Không trừ phí STT, ghi âm thanh chưa kiểm tra, không báo đã quét cả video | Chưa chạy |
| ADS-A23 | Upload video 60 giây và đồng ý; một đoạn STT lỗi | Phần lỗi là partial/unavailable; mốc lỗi đúng, không coi âm thanh đã đủ | Chưa chạy |
| ADS-A24 | Video 180 giây, nội dung kiểm được ở các frame mẫu | Hiện số frame/mốc và giới hạn lấy mẫu; không tuyên bố quét mọi frame | Chưa chạy |
| ADS-A25 | Finding OCR và finding transcript | Hiện đúng nguồn và timestamp; không nói đã sửa file video khi mới sửa caption | Chưa chạy |
| ADS-A26 | Bài dài có nhiều hơn giới hạn finding/đoạn xử lý | Có chia đoạn hoặc báo giới hạn, không cắt âm thầm rồi tuyên bố đã đủ | Chưa chạy |
| ADS-A27 | AI trả quote không tồn tại hoặc JSON sai | Giữ rule findings, AI chưa đủ, không báo no-findings đầy đủ | Chưa chạy |
| ADS-A28 | Click card finding thứ 5; dùng bàn phím ở 390px và zoom 200% | Focus/tô đúng câu; đủ nút chính, không tràn ngang hoặc trap cuộn | Chưa chạy |
| ADS-A29 | Thay text/asset sau check; bấm chuyển bản nháp | Kết quả stale, yêu cầu check lại, không tự publish | Chưa chạy |
| ADS-A30 | Mở Ads thường, Content khác, Kết nối kênh và đường App Review trước/sau thay Studio | Giao diện, quyền và chức năng hiện hữu giữ đúng baseline; không phát sinh scope/domain/redirect mới | Chưa chạy |

### 11.3. Tái sử dụng Test Lab, không hiểu sai phạm vi test

Đã đọc phần Content Ads Studio trong `scripts/test-lab/README.md` và các case scanner hiện có. Có adapter `studio-stage-01`…`studio-stage-10`, `studio-final-regression`, `studio-release-ui/api`, `studio-deployed-ui`, `studio-local-runtime` và build feature riêng.

- Các case hiện có kiểm contract, AI/provider fixture, media và UI; không đo độ chính xác AI thật trên bộ quảng cáo thực tế.
- Scanner stage-02 có mẫu giao hàng, Việt Nam, bán súng, tuyên truyền, thuộc tính cá nhân và quote AI; chưa thay thế ma trận ngữ cảnh máy lọc/profanity/rewrite ở trên.
- Khi triển khai phải chạy qua `node scripts/test-lab/run.cjs <suite>` cho adapter sẵn có và bổ sung adapter cho contract mới. Không dùng PASS cũ làm bằng chứng đã kiểm các case mới.
- Dữ liệu thử cô lập, setup/teardown trong finally, đối chiếu baseline sau test. Không sửa/restore đè DB website để cleanup.
- **Lượt audit này chưa chạy suite nào, chưa gọi AI tính phí, chưa kiểm tra trực tiếp video Fanpage và chưa có kết quả PASS/FAILED mới.** Không gán 30 case đề xuất hay 618/688 case thiết kế là đã thực thi.

## 12. Ranh giới thay đổi và trạng thái bàn giao

**Đã hoàn thành:** đọc và đối chiếu source với ảnh/tài liệu; phân biệt khả năng caption và video; lập thứ tự sửa, nhóm từ cần rà soát, phương án UI và ma trận nghiệm thu bổ sung.

**Chưa thực hiện:** sửa code sản phẩm, thêm từ vào rule đang chạy, dựng mockup, chạy test, build/deploy local hoặc thay app production.

Trong đợt triển khai tiếp theo, phạm vi mặc định chỉ là Content Ads Studio và contract được thống nhất. Không tự đổi global CSS/Dialog/shell, menu tab khác, Auto Post, CRM, Landing Builder hoặc cơ chế OAuth/App Review. Những chỗ dùng chung như importer/scanner cũ phải có kiểm tra hồi quy riêng trước khi thay.

Các URL Meta được tra cứu trực tiếp hoặc qua chỉ mục trong lượt audit: [phân biệt các bộ tiêu chuẩn](https://business-auth.facebook.com/business/learn/lessons/advertising-standards-best-practices), [hướng dẫn tránh lỗi Ads](https://en-gb.facebook.com/business/m/small-business/ad-policy-guidance/), [Page Post API](https://developers.facebook.com/docs/graph-api/reference/page-post/), [Video API](https://developers.facebook.com/docs/graph-api/reference/video/). Trang Transparency và một số Help page không đọc được đầy đủ; báo cáo không giả định đã xác minh mọi điều khoản và ngoại lệ hiện hành.
