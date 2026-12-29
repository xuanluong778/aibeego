# Thay đổi sản phẩm cho hai lỗi P0

Phạm vi theo Test Design/Test Case revision 1. Mã chỉ thay trong 4 file Landing Page AI; không sửa API sinh Outline hoặc các tính năng Facebook App Review.

## 1. P0-01 — thay toàn trang có duyệt

- Dialog có hai phạm vi: **Cập nhật phần chưa chỉnh** (mặc định tương thích) và **Viết lại nội dung toàn trang**.
- Chọn toàn trang chưa ghi đè: phải xem đề xuất, xác nhận số vị trí bảo vệ sẽ thay/ảnh hoặc khối thiếu dữ kiện sẽ ẩn, số vị trí khóa giữ nguyên.
- Chưa duyệt thì Apply của chế độ toàn trang bị khóa; Cancel không đổi draft hoặc selection.
- Tách `selectTemplateContentProposals` trong shared để UI và test sử dụng cùng quy tắc chọn. Không bỏ cơ chế `protectedSlotIds`, khóa hoặc so sánh snapshot của apply engine.
- Xác nhận gắn với giá trị hiện tại. Writer khác sửa sau đó vẫn gây conflict nguyên tử, không commit từng phần.
- P0-01 được chấp nhận trước khi sửa P0-02; bằng chứng ở P001-GATE.json.

## 2. P0-02 — rà soát trên nội dung đang hiển thị

- So sánh proposal với preview mở rộng từ H1/H2 sang title/description box, CTA, eyebrow, trust point và các trường text khác đã có slot.
- Trường có nội dung mà thiếu proposal được nêu rõ; provenance `user`/`ai` và khóa không làm nội dung sai chủ đề tự được bỏ qua.
- Có kiểm tra bảo thủ cho dấu vết khóa học/SEO khi brief là dịch vụ Spa; có đối chứng khóa học SEO. Đây không phải bộ hiểu ngữ nghĩa hoàn chỉnh cho mọi ngành.
- Ảnh còn hiển thị nhưng thiếu đề xuất/đang chờ duyệt ẩn hoặc chưa thay được cảnh báo. Không dùng nhận diện ảnh AI và không tuyên bố ảnh mới chắc chắn đúng chủ đề.
- Section/item/ảnh đã ẩn được loại khỏi cảnh báo tương ứng. Có nhóm lỗi theo Section; bấm để mở đúng panel và cuộn tới trường liên quan.
- Giữ riêng **hộp có đề xuất** và **hộp đang chọn đủ/đã áp dụng đủ**. `summarizeTemplateContentApplication` dùng kết quả apply thử/thật; chỉ đổi H2 hoặc bỏ description không tính hoàn tất box.
- Màn hình kết quả tính Section/slot/box từ `outcome.applied` và spec kết quả; còn vấn đề thì tiếp tục hiện số mục cần rà soát. Không báo sẵn sàng quảng cáo, không tự xuất bản.

## 3. Kế thừa và giới hạn

Giữ màu xanh/cam, renderer và bố cục đang có, slot IDs, preview, apply atomic, khóa và Form CRM. Test history chỉ kiểm snapshot/consent ở lớp shared; chưa chạy toàn bộ history của Builder qua browser. Không khẳng định đã nghiệm thu toàn bộ Builder.

P1/P2 còn OPEN: Outline chi tiết toàn trang, sửa fallback eyebrow, xác minh/đề xuất ảnh đúng dịch vụ, xử lý URL nguồn xung đột, hợp đồng Outline toàn trang và cân box ở đầu ra. Những phần đó chưa được triển khai trong đợt P0.

Các lượt test không ghi DB website, không restore DB, không gọi provider AI/Meta thật hoặc thay nội dung đã public. Bundle dùng cho Chromium test là bundle cô lập; chưa build/redeploy website local 8080 hoặc push GitHub.
