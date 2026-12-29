# Demo bổ sung trường tạo Outline — expected trước khi chạy

Chỉ nâng bản demo độc lập thành `aibeego-ai-template-outline.html`; giữ nguyên v1 và lịch sử kết quả. Không sửa ứng dụng, gọi AI/Meta, gửi form hoặc ghi DB website.

1. Trên màn hình Thông tin phải có mục **Dàn ý nội dung (Outline)** hiển thị sẵn, trường **Ý muốn đưa vào Outline (không bắt buộc)**, nút **Tạo Outline bằng AI**, trạng thái chưa tạo/đang tạo/đã tạo và nút **Dùng Outline này**.
2. Tạo Outline riêng chỉ tạo dàn ý, không tự tạo toàn bộ copy hoặc áp dụng bản nháp. Kết quả có tiêu đề nêu dịch vụ/thương hiệu và đúng N ý theo2/3/4hộp của mẫu. Khi có ý người dùng nhập từng dòng, giữ đúng các ý hợp lệ và bổ sung ý còn thiếu; không cắt bỏ ý thừa một cách im lặng.
3. Tên thương hiệu/dịch vụ/bố cục/đầu vào đổi làm Outline cũ hết hiệu lực; nút duyệt dàn ý cũ bị khóa. Không dùng kết quả trả chậm của request trước. Hủy tạo Outline giữ brief và không sinh nội dung.
4. Sửa tiêu đề/ý chính và Dùng Outline này phải làm nội dung tạo sau đó dùng đúng tiêu đề/ý đã chọn. Ý trống/trùng hoặc số ý nhập vượt số hộp phải có lỗi rõ; không âm thầm bỏ dữ liệu để đạt đủ N.
5. Người mới vẫn bấm Tạo đề xuất mẫu một lần để tự lập Outline rồi viết nội dung. Giữ hồi quy gợi ý mô tả/khách hàng,2-3-4hộp, viết lại nhóm, Apply/Undo, hủy tạo toàn trang, màu xanh/cam, bàn phím và responsive320/390/768/1024.

Adapter riêng `landing-page-ai-outline-demo` gồm4nhóm hồi quy và1nhóm mới `AI-OUTLINE05`. Expected chi tiết trong từng step được cố định trước thực thi. Teardown context/browser/server/port và đối chiếu source/config/runtime riêng, kể cả khi assertion lỗi. Chỉ nhận thành công khi functional và cleanup đều PASS tại Test Lab4393. Đây không phải kiểm thử AI production.
