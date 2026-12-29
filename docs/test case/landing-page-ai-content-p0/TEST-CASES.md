# Test Case bổ sung — oracle revision 1

Các bước/setup/teardown chung theo TEST-DESIGN.md. Chốt 26/12/2026 trước sửa sản phẩm. Actual ban đầu: **NOT_RUN** cho tất cả; actual từng lượt ở Test Lab, không sửa oracle sau khi chạy.

## P0-01 — chạy và đạt cả hai suite trước khi sửa P0-02

| ID | Input và các bước | Expected |
|---|---|---|
| P001-L01 | Fixture SEO có Hero/CTA/box nguồn user; tạo proposals Spa; chọn mặc định rồi apply | Các slot bảo vệ không được chọn/ghi đè; slot ai không khóa được cập nhật; public, IDs, CRM không đổi. |
| P001-L02 | Cùng fixture; duyệt thay toàn trang; apply tất cả candidate hợp lệ | Hero/CTA và title/description box không khóa đổi đúng proposal; khóa giữ nguyên; không tự hiện phần ẩn; provenance mới là ai, layout/CRM/public giữ nguyên. |
| P001-L03 | Sau tạo proposal, writer khác sửa một slot đã chọn; apply không có xác nhận đúng giá trị mới | Conflict trả đúng slot; applied rỗng; toàn spec giữ nguyên writer mới; không partial commit. |
| P001-L04 | Apply toàn trang đã duyệt; lưu snapshot trước/sau vào history fixture; undo rồi redo | Undo deep-equal snapshot trước; redo deep-equal kết quả; public không đổi. Xác nhận cũ không chấp nhận giá trị slot đã đổi lần nữa. |
| P001-U01 | Mở dialog 1280; chọn toàn trang; tạo đề xuất; chưa duyệt; gọi duyệt rồi Cancel | Có 2 lựa chọn phạm vi; Apply toàn trang chưa duyệt bị khóa; hủy confirm không đổi selection/draft/public; hiện số bảo vệ/khóa. |
| P001-U02 | Mở mới; chọn toàn trang; generate → Accept confirm → Apply | Có đếm phạm vi xác nhận; preview và draft đổi Hero/box/CTA, box khóa giữ; callback không conflict, public không đổi; không có request publish/CRM/Meta. |
| P001-U03 | Mở mới mặc định cập nhật; generate → apply xác nhận cảnh báo nếu có; xem ở 390 và 320 | Hero/box user giữ, có báo còn vị trí giữ nguyên; không hứa chuyển xong toàn trang; 0 lỗi JS, không tràn ngang, phạm vi vẫn bấm được. |

## P0-02 — không thực thi/sửa trước khi P0-01 đạt cổng

| ID | Input và các bước | Expected |
|---|---|---|
| P002-L01 | Preview chỉ đổi H2, để title/description/CTA/eyebrow/trust point cũ trong khi proposal mới ready; review | Có cảnh báo đúng slot của từng trường còn cũ, không giới hạn ở H1/H2. Không báo trường đã áp dụng khớp. |
| P002-L02 | Brief Spa; preview giữ title SEO nhưng proposal unchanged/không có proposal; review. Đối chứng brief Khóa học SEO có cùng chữ | Spa cảnh báo nội dung lệch ngành ngay cả user/locked; brief khóa học SEO không bị báo off-topic chỉ vì SEO. Không dùng regex SEO như blacklist toàn nền tảng. |
| P002-L03 | Gallery còn ảnh mẫu, proposal missing/hide chưa chọn; phần tử/khối khác đã ẩn; review | Ảnh còn hiển thị cần rà soát; duyệt ẩn xóa cảnh báo ảnh đó; phần tử/khối ẩn không bị tính cảnh báo nội dung. Không khẳng định ảnh mới đúng chủ đề khi chưa xác nhận. |
| P002-L04 | Có proposal cho 3 box; chỉ apply đủ 1 box, box 2 chỉ title, box 3 khóa; thống kê từ kết quả | Số box đã có đề xuất khác số thực đã áp dụng; chỉ 1 box hoàn tất, locked ghi riêng; Section/slot count theo applied thật; chỉ đổi H2 cho 0 box. |
| P002-L05 | Proposal thiếu title/description cho box hiện; text cũ nguồn ai; một CTA bị đổi nhưng không chọn; preview đủ ID | Missing/proposal thiếu được nêu đúng vị trí có chữ mẫu; nhãn ai không làm bỏ qua; đổi chữ SEO sang Spa rồi review thì hết cảnh báo off-topic tương ứng. |
| P002-U01 | Fixture SEO; generate chế độ mặc định; xem cảnh báo; bấm mục lỗi box/CTA ở phần dưới | Hiển thị việc cần rà soát, không ghi “đã tạo đủ nội dung”; nút lỗi đưa tới đúng Section, mở panel; preview vẫn là dữ liệu chưa được thay. |
| P002-U02 | Duyệt toàn trang; bỏ chọn description một box; xem số hộp rồi apply nháp | Số hoàn tất giảm; có cảnh báo trước Apply; summary theo actual applied, còn số cần rà soát; public không đổi; không hứa sẵn sàng quảng cáo. |
| P002-U03 | Duyệt đủ các slot không khóa; giữ một box SEO khóa và ảnh mẫu chưa xác nhận; áp dụng; xem 1280/390/320 | Nội dung đã thay không còn cảnh báo cũ; phần khóa/ảnh giữ vẫn cần rà soát; trạng thái cuối không che các việc còn lại; 0 lỗi JS/overflow. |

Khi assertion fail: giữ input/expected và lịch sử FAILED; fix sản phẩm/adapter sai thật rồi chạy lại. Test dùng source shared thật và UI thật, API/provider giả lập; chưa kiểm chứng chất lượng provider, publish thật hoặc toàn bộ Facebook App Review.
