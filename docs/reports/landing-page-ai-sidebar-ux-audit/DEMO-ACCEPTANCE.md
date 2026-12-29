# Nghiệm thu bản vẽ tương tác sidebar AI

Phạm vi: `aibeego-ai-sidebar-simple.html`, prototype riêng trong hội thoại.
Không triển khai app, không gọi AI/API/Meta, không ghi/restore DB website.
Expected dưới đây được chốt trước lượt chạy Chromium. Không dùng kết quả này
để nhận PASS cho tính năng thật hoặc bộ Test Design ứng dụng.

1. **SIDEBAR-01 — Outline và nút áp dụng.** Khởi tạo với Sương Spa, dịch vụ
   Điêu khắc chân mày 3D, 7 phần, lợi ích 3 hộp (hộp 3 khóa), 3 bước, 3 FAQ.
   Chỉ mở phần Đầu trang, bấm lại thu phần đó và có thể mở lại; thiếu ngày kết thúc ưu đãi phải vô hiệu hóa Apply
   với lý do rõ ràng. Cuộn nội dung sidebar không làm footer rời khỏi khung.
2. **SIDEBAR-02 — Điều hướng và sửa trực tiếp.** Mở Lợi ích, chỉ một phần
   chính mở. Focus mô tả hộp 1 cuộn preview đến đúng phần/đánh dấu đúng hộp.
   Nhập `Nội dung đã chỉnh trong demo.` cập nhật đúng hộp, không mất focus.
   Không thay hộp 3 khóa. Cân đối 3 hộp cùng hàng có chiều cao sai lệch <=2px.
3. **SIDEBAR-03 — Lịch và dữ kiện.** Điền tiếp mở Ưu đãi & lịch; bấm lịch,
   chuyển tháng sau, chọn ngày 15 tháng đó và giờ20:00: ngày hiển thị dd/mm/yyyy,
   preview ghi Giờ Việt Nam, Apply được bật. Giá1800000/900000 giảm50%.
   Giá ưu đãi2000000 bị chặn với lý do. Chọn chế độ Chỉ hiển thị ưu đãi
   không đòi ngày; tắt ưu đãi thì ẩn phần tương ứng và không chặn Apply.
4. **SIDEBAR-04 — Gợi ý và toàn trang.** Gợi ý có3 lựa chọn, có thể Đóng
   không đổi nội dung; dùng lựa chọn thay đúng trường, chưa Apply.
   Trường mô tả có placeholder; thương hiệu rỗng chặn Tạo đề xuất và focus đúng.
   Đổi thành Mộc Spa / Chăm sóc da, gợi ý outline đủ7 phần và tạo đề xuất:
   Outline có7 mục xổ xuống, tiêu đề theo Mộc Spa / Chăm sóc da, lợi ích3 ý,
   quy trình3 ý, FAQ3 ý. Hero/SEO/Form theo thông tin mới, số hộp/bước/FAQ vẫn3,
   hộp khóa và giá giữ nguyên.
5. **SIDEBAR-05 — Apply, đồng ý và Hoàn tác.** Tắt ưu đãi để bỏ thiếu lịch.
   Phạm vi an toàn Apply thành công bản nháp demo, có Hoàn tác; Hoàn tác không
   xóa đề xuất. Chọn Viết lại toàn trang phải hiện dialog; chưa đồng ý không
   cho xác nhận. Quay lại không Apply. Đồng ý mới cho Apply. Escape đóng dialog.
6. **SIDEBAR-06 — Tìm kiếm, ảnh và Form.** Mở mục7 chuyển sang snippet Google,
   không giả cuộn Header. Đổi tiêu đề cập nhật snippet. Đổi minh họa/ẩn ảnh
   cập nhật xem trước. Về Form, nút gửi chỉ hiện thông báo demo, không network.
   FAQ xổ/thu đúng câu. Nút Xem vị trí trên mobile chuyển preview, quay lại
   giữ nội dung đang điền.
7. **SIDEBAR-07 — Responsive và bàn phím.** 1024/768/390/320px, light/dark:
   không tràn ngang, xanh/cam cố định theo yêu cầu, footer ở trong khung và
   không đè trường nhập. Mobile dùng tab Điền nội dung / Xem vị trí. Enter mở
   accordion; placeholder thấy khi trường trống; không lỗi JavaScript, không
   request ra ngoài. Chụp desktop/mobile.

Setup: HTTP loopback cổng ngẫu nhiên, Chromium context mới mỗi case,
chặn mọi request khác origin. Chụp hash source/config và runtime trước test.
Teardown/finally: đóng từng context, browser, HTTP server; xác nhận cổng đã
giải phóng, source/config/runtime không đổi. Ghi cleanup riêng kể cả assertion
lỗi. Lab server báo cáo được giữ chạy; không dừng/recreate website local.

Chạy: `node scripts/test-lab/landing-page-ai-sidebar-demo-server.cjs` (4399),
`$env:TEST_LAB_PORT='4399'`,
`node scripts/test-lab/run.cjs landing-page-ai-sidebar-demo`.
