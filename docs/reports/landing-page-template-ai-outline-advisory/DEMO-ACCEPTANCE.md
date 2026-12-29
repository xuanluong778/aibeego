# Demo giao diện AI template — expected trước kiểm thử

Phạm vi: fragment `aibeego-ai-template-studio.html` độc lập trong thư mục visualization của cuộc trò chuyện. Không import source ứng dụng, không API/DB/Meta/AI provider. Các dữ liệu và lượt tạo đều mô phỏng; không nhận là nghiệm thu tính năng production.

1. `AI-DEMO01`: điền sẵn thương hiệu/dịch vụ, mở gợi ý mô tả và khách hàng, chọn được gợi ý; sửa Outline 3 hộp. Bấm Tạo phải đi qua trạng thái chờ rồi có đúng 3 hộp theo Outline, đúng thương hiệu/dịch vụ. Không có request ra ngoài demo hoặc JS error.
2. `AI-DEMO02`: bố cục mẫu 2/3/4 hộp phải làm Outline và đề xuất có đúng số hộp; đổi từ 3 sang4 sau khi tạo phải cảnh báo cũ và khóa áp dụng tới khi tạo lại. Sửa chữ phải phản ánh trong preview. Viết lại hộp chỉ thay nhóm hộp; Hero/Form không đổi. Hộp đồng dạng cùng hàng cao bằng nhau trong sai số2px.
3. `AI-DEMO03`: Desktop/Mobile chuyển layout; Apply chỉ đổi trạng thái bản nháp demo, Undo khôi phục trạng thái chưa áp dụng và giữ đề xuất. Thương hiệu trống phải chặn tạo, có thông báo và focus input; Hủy khi đang tạo phải giữ đầu vào. CTA/Form chỉ điều hướng/thông báo mô phỏng, không gửi lead.
4. `AI-DEMO04`: kiểm 1024/768/390/320 và light/dark; giữ màu xanh/cam cố định theo thương hiệu; không tràn ngang, nút/field hiển thị đủ và điều khiển được. Bàn phím kích hoạt Tạo; nội dung có thể mở/sửa bằng control native. Source/config/runtime website không thay đổi.

Setup: server loopback tạm, Chromium/context mới, chặn mạng ngoài và ghi request ledger chỉ URL/method. Teardown từng case đóng context; finally đóng browser/server, kiểm port đã giải phóng và so source/config/container baseline. Evidence/ảnh/cleanup riêng tại `tmp/test-lab/<run>/`. Chỉ công bố thành công khi chức năng và cleanup đều PASS qua Test Lab.
