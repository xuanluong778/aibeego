# Landing Page AI CRO — contract revision 1

Chốt trước sửa source: 27/12/2026. Yêu cầu: triển khai sáu hạng mục trong báo cáo CRO theo thứ tự, chỉ qua gate sau khi chức năng và cleanup PASS. Không triển khai Google Drive/R2, không tự publish hoặc thay trang Sương Spa thật.

## Thứ tự và expected

1. **form**: các key `name`, `phone`, `service`, `preferred_date` giữ nguyên id/name/type/required; nhãn dịch vụ là `Dịch vụ quan tâm`, thời gian là `Thời gian mong muốn`. Field lạ giữ nhãn/placeholder gốc để duyệt; không đoán thành họ tên chỉ vì tên chứa `name`. Khóa/ẩn và CRM payload không đổi. Review phát hiện trùng nhãn/sai nghĩa.
2. **cta**: consult Spa cùng CTA `Gửi yêu cầu tư vấn`; booking là `Gửi nhu cầu đặt lịch`; success không hứa đã giữ chỗ. Điện thoại/email/Zalo/checkout giữ đúng action hiện có; course/sales kế thừa. Nội dung khóa và URL không tự đổi.
3. **countdown**: ngày hợp lệ nhưng chưa có mục đích xác nhận vẫn cần rà soát. Mục đích và ngày phải được cung cấp, không tự gia hạn hay đổi lịch cũ. Giữ cơ chế duyệt ẩn/hiện. Đủ hộp không đồng nghĩa đủ dữ kiện countdown. Bổ sung nghiệm thu hiển thị theo báo cáo: canvas/public không in nhãn kỹ thuật `Timezone: Asia/Ho_Chi_Minh`, nhưng timer và cấu hình/chọn lịch VN vẫn hoạt động.
4. **outline**: Benefits/Features/Process/Gallery/FAQ được phân vai khác nhau theo dịch vụ; Outline/provider nhận kế hoạch toàn trang; giữ 21 hộp, ID/fingerprint và phần đã duyệt. Review có thể báo đoạn lặp rõ ràng giữa Section mà không tự xóa nội dung.
5. **media**: nhận diện ảnh mẫu Spa tổng quát lệch dịch vụ chân mày; đề xuất minh họa đúng chủ đề, không gọi là ca thật. Ảnh custom/khóa không bị ghi đè; ảnh không xác định không được tự chứng nhận. Alt mô tả đúng loại ảnh, có review cụ thể.
6. **facts**: tái sử dụng hồ sơ/danh mục dịch vụ trong dialog với thao tác duyệt rõ; đổi dịch vụ không mang theo dữ kiện tự điền của dịch vụ trước. Không ghi đè dữ kiện khách đã chỉnh; AI gợi ý không tự thành xác nhận. FAQ/Process giữ guard, không bịa quy trình/giá/cam kết.
7. **integration/regression**: source thật + provider/auth/save fixture, preview/apply/Undo/Redo, autosave/reload copy, responsive; typecheck các file sửa. Hồi quy adapter hiện có giữ expected. Không nhận PASS cho LLM trả phí, UAT người mới, Meta thật hay toàn bộ 618/688 case.

## Môi trường và bằng chứng

- Test Lab mới port4404, `node scripts/test-lab/run.cjs lp-ai-cro-<gate>` với `TEST_LAB_PORT=4404`.
- Worker biên dịch source hiện tại trong container network none, mount source read-only; dữ liệu là bản sao đã chụp của trang/mẫu, không DB write.
- Mỗi case ghi input, expected đã xác định ở đây, actual và PASS/FAILED từng bước. Assertion lỗi thì dừng gate, vẫn chạy finally cleanup.
- Mỗi lượt chụp source/runtime baseline; cuối lượt kiểm source/runtime không đổi, container test không còn, website không bị ghi. Bằng chứng chức năng và cleanup tách riêng.
- Baseline trước sửa source lưu tại đường dẫn trong `tmp/lp-ai-cro-implementation-current.txt`; thay đổi cũ của workspace được giữ nguyên.
- Những case chưa có adapter/chưa chạy phải ghi NOT_RUN; validator tài liệu không thay cho test chức năng.

## Recovery nguồn thay đổi đồng thời — không đổi oracle lượt đã chạy

Lượt75c94ed92118 vẫn FAILED: typecheck PASS nhưng baseline source không bất biến vì `content-marketing/opinion-article-extractor.util.ts` được thay đổi đồng thời. Sau lượt này có chỉnh renderer Landing Page được ủy quyền trong task. Không restore đè các thay đổi đó để dọn test.

Cleanup-only recovery chỉ xác minh container của run đã xóa, runtime website khớp baseline, không DB write và toàn bộ source drift khớp danh sách hash được ghi nhận. Lần đầu chỉ ghi nhận một file Content Marketing nên recovery FAILED khi tác vụ kia còn tiếp tục sửa. Sau xác nhận của chủ dự án đã dừng tác vụ kia, revision2 ghi đủ 11 file Content Marketing ngoài scope (giữ nguyên) và một thay đổi renderer được thực hiện sau khi run kết thúc. Proof và recovery lần đầu được lưu riêng; không bỏ qua file không xác định hoặc đổi expected để ép PASS.

Recovery lưu riêng bằng chứng, giữ nguyên cleanup FAILED đầu tiên và **không chuyển status lượt75 thành PASS**. Chỉ khi resource recovery xác minh được mới chạy lượt mới với baseline mới. Lượt mới vẫn phải đạt nguyên oracle source/runtime không đổi trong thời gian chạy. Typecheck cuối mở rộng từ 15 lên16 target để bao gồm renderer; expected không lỗi type/noEmit được giữ nguyên.

## Đồng bộ autosave trong integration

Server fixture nhận request chưa có nghĩa client đã nhận ACK. Trước Undo/Redo/reload của case lưu hoàn tất, adapter phải chờ local recovery được xóa và toast `Đã lưu` (không còn `đồng bộ tiếp`). Bổ sung assertion trạng thái này và không có beforeunload dialog khi reload sạch; giữ toàn bộ expected nội dung/Form/lịch/public. Không vô hiệu hóa bảo vệ beforeunload hoặc tự retry case. Reload trong lúc save còn inflight là tình huống khác, không được coi đã kiểm PASS bởi case reload sau khi lưu.

Static asset fixture trả404 nếu file không tồn tại, không trả HTML thành font. Log Chromium/CDP được giữ để phân biệt crash native; không tuyên bố đã sửa lỗi browser nếu chưa xác định nguyên nhân.

## Browser của adapter CRO

Package Playwright1.63.0 trong workspace khai báo Chromium revision1243/153.0.8010.12. Đường dẫn ép revision1217/147.0.7727.15 trong scaffold cũ không khớp; crash vẫn xảy ra ngay cả khi đã kiểm ACK (`a36e8dff697d`). Adapter Builder và UI CRO mới dùng browser headless mặc định của chính package, ghi version thực tế vào `browser-runtime.json`. Setup: đặt `PLAYWRIGHT_SKIP_BROWSER_GC=1`, chạy CLI của package `install chromium --only-shell`. Giữ nguyên assertions và bước reload, không tự retry trong case. Lặp Builder hai lượt hoàn chỉnh liên tiếp sau đổi môi trường; lượt lặp không cộng thêm case phân biệt.

Bộ cài lần đầu tự GC bốn cache cũ; đã khôi phục đúng revision từ CDN chính thức để adapter lịch sử tiếp tục hoạt động. Không thay trình duyệt Chrome của người dùng, env website, app package/lockfile hoặc runtime website. Đây là sửa môi trường kiểm thử; không tuyên bố đã sửa Chromium147 hoặc chứng minh mọi browser thực tế.
