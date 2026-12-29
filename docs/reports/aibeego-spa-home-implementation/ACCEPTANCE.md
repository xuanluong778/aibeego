# Trang chủ Spa — contract kiểm chứng trước khi chạy

Phạm vi: triển khai mockup `aibeego-spa-home.html` thành route `/` của AiBeeGo.
Giữ giao diện kem/xanh rừng/cam, logo, nội dung và bố cục của mockup; bỏ phần
chừa chỗ cho công cụ xem bản mẫu. Không sửa Builder, dashboard, API hoặc dữ liệu khách.

1. **SPA-CODE-01 — Build/SSR**: Next production compile và TypeScript của route cùng
   các dependency thực tế phải thành công. HTML gốc có tiêu đề Spa, H1, JSON-LD,
   logo thật, 6 liên kết pháp lý cũ, đăng nhập/đăng ký và thông tin doanh nghiệp.
2. **SPA-CODE-02 — Điều hướng**: menu desktop/điện thoại dẫn tới đúng section;
   menu đóng sau chọn hoặc Escape; FAQ bấm/Enter được và chỉ mở một câu.
3. **SPA-CODE-03 — Demo**: 3 tab đồng bộ với panel minh họa. Nhận khách chỉ thay
   đổi dữ liệu mẫu; xác nhận lịch bị vô hiệu trước khi kiểm tra khung giờ;
   xác nhận chỉ thực hiện một lần; lời nhắn xem/ẩn được và luôn ghi chưa gửi.
4. **SPA-CODE-04 — Tư vấn**: gói chọn đúng; tên Spa tối thiểu 2 ký tự sau trim;
   điện thoại 9–15 chữ số, cho phép dấu + đầu và khoảng trắng/ngoặc/chấm/gạch;
   dữ liệu sai hiện lỗi và focus trường đầu sai. Submit hợp lệ bằng Enter dẫn tới
   bản kiểm tra thông tin, **chưa gửi**. Email draft chứa đúng tên/số/gói với URI
   encoding, gọi hỗ trợ qua tel, sửa thông tin được. Không POST API, lưu PII vào
   storage/query URL hoặc tuyên bố đã nhận yêu cầu. Email chỉ gửi khi khách thực
   hiện gửi trong ứng dụng thư; không bổ sung API tư vấn ngoài phạm vi giao diện.
5. **SPA-CODE-05 — Responsive/theme**: kiểm 320/390/768/1024/1440 ở light/dark;
   không tràn chiều ngang thực của root hoặc control; header không đè nhau;
   hero 2 cột trên desktop và xếp dọc trên điện thoại; nền/typography theo mockup;
   font và logo tải từ máy chủ của website. Chụp ảnh desktop/mobile/dark để đối chiếu.

Thiết lập: bản build Next route `/` cô lập, dùng đúng page, component, CSS,
config pháp lý, layout/providers và global styles hiện tại. Các route ngoài trang
chủ chỉ kiểm URL/source tồn tại; không giả lập thành đăng ký tài khoản thành công.
Không dùng DB, không ghi website đang chạy. Theo dõi console/pageerror và chặn
request ghi ra ngoài fixture. Test Lab ghi input/expected/actual từng bước.

Cleanup riêng: đóng mọi browser context/browser, xóa container sở hữu bởi lượt
test, kiểm cổng đã đóng, kiểm hash source và container website trước/sau bằng nhau.
Giữ build/log/ảnh làm bằng chứng; không restore DB. Không quy đổi các probe này
thành coverage của Builder hoặc kiểm chứng email thực tế/provider thật.
