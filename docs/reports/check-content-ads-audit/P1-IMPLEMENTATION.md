# Content Ads Studio P1 — triển khai và nghiệm thu

Phạm vi: bốn mục được chủ dự án duyệt, triển khai tuần tự với gate chức năng và cleanup riêng. Kết quả từng lượt, gồm lịch sử FAILED, tại [RESULTS](../../test%20case/content-ads-p1/RESULTS.md). Contract tại [TEST-DESIGN](../../test%20case/content-ads-p1/TEST-DESIGN.md). Test Lab: http://127.0.0.1:4413.

1. **AI chưa đủ.** Đã tách nguyên nhân cấu hình, timeout, xác thực, giới hạn provider, credit, JSON và bằng chứng. Định danh tài liệu giúp quote khớp đúng trường/tệp; chấp nhận nullable assetId của văn bản và JSON fence; thử sửa phản hồi sai tối đa một lần. Chỉ giữ finding có bằng chứng, không đổi unavailable/partial thành complete để che lỗi. Không log bài viết, khóa hoặc lỗi provider thô. Probe provider thật chỉ dùng nội dung tổng hợp, không ghi DB/credit website. Log lịch sử không đủ để quy mọi lỗi trước đây về cùng một nguyên nhân.

2. **Ngôn ngữ và cam kết.** Đã thêm rule nói tục Ads, biến thể che ký tự, xúc phạm, cam kết công dụng quá mức và các cách diễn đạt tương tự. Giữ ngữ cảnh phủ định/giáo dục; không bắt nhầm “đủ”, “du lịch”, “DM”, “100% cotton”, vitamin, bác sĩ hoặc tên quốc gia. Hoàn tiền/chứng nhận được yêu cầu bằng chứng đúng phạm vi. Quote và offset giữ nguyên UTF16, cả các vị trí lặp. Gợi ý yêu cầu diễn đạt tôn trọng và bỏ claim chưa có căn cứ; không hướng dẫn lách từ hoặc tự thêm nguồn. Gộp cảnh báo trùng rule/AI giữ mức nghiêm trọng cao nhất. Policy epoch28.2 buộc kiểm lại kết quả từ bản P0.

3. **Giao diện ba bước.** Nhập nội dung → Xem vấn đề → Duyệt bản sửa. Giữ màu và shell hiện có. Thông tin nâng cao/công cụ tối ưu thu gọn mặc định; hiển thị ba card đầu, mở thêm khi cần, bỏ thanh cuộn riêng danh sách. “Xem đúng câu” mở trường và chọn đúng đoạn. Bản sửa có before/after và đánh dấu thay đổi; áp dụng bị khóa khi nguồn đã đổi, luôn kiểm tra lại sau áp dụng và có đường hoàn tác nếu recheck lỗi. Đồng ý phiên âm/chi phí đặt cạnh upload trước chọn video. Giữ tạo ba phiên bản, mở đầu/CTA, ưu đãi/calendar, copy/lưu/khôi phục và chuyển nháp. Điều hướng không gọi AI hoặc tự xuất bản.

4. **Cách ly và phát hành.** API chỉ overlay tám module Studio; Web thay hai file component/CSS Module. Context kế thừa release Landing Page mới nhất đã chạy ở8080; không đưa các sửa đổi Facebook/legal/homepage chưa phát hành từ workspace vào candidate. Kiểm chứng API ngoài Studio bằng digest, nguồn Web ngoài hai file bằng provenance; giữ env/worker/DB và các container khác. Build và kiểm tra candidate phải PASS trước đổi API/Web local; kiểm hậu cập nhật và cleanup phải PASS mới nghiệm thu.

Nguồn rule profanity: [Meta Blueprint — Advertising Standards](https://business-auth.facebook.com/business/learn/lessons/advertising-standards-best-practices). Rule cảnh báo rủi ro có ngữ cảnh; không biến danh sách từ thành kết luận chắc chắn bị Meta từ chối.

Giới hạn bằng chứng: test nguồn/API artifact dùng fixture cô lập; UI chạy browser thực với API/auth fixture. Probe provider tổng hợp xác nhận kết nối và contract, không đo độ chính xác trên toàn bộ nội dung khách hàng. Không thực hiện OAuth/App Review thật, đăng Fanpage, chạy quảng cáo hoặc nhận PASS cho618/688case chưa mapping. Link Facebook import vẫn thể hiện đúng phạm vi chỉ chữ; muốn kiểm lời nói/khung hình phải cung cấp media có quyền truy cập.

Trạng thái build/deploy và mã release được ghi tại RESULTS sau gate phát hành; không nhận bản source đã sửa là website đã cập nhật.


Đã nghiệm thu local8080, build`lpb-609c7c57-0ef1-4705-aee1-921862b58a35`. Các gate trên PASS và cleanupPASS. Báo cáo nguồn kết quả [RESULTS](../../test%20case/content-ads-p1/RESULTS.md), bằng chứng [JSON](../../test%20case/content-ads-p1/IMPLEMENTATION-VERIFICATION.json). Giữ56container ngoàiAPI/Web,env và1296file API ngoàiStudio; không deploy domain bên ngoài hoặc pushGitHub trong đợt này.
