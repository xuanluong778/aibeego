# Test Design bổ sung — Landing Page AI P0

Contract revision 1, chốt trước khi sửa sản phẩm ngày 26/12/2026 theo yêu cầu chủ dự án. Căn cứ: `docs/reports/landing-page-ai-template-content-bug-audit/REPORT.md`, mục P0-01/P0-02. Expected trong TEST-CASES.md là oracle; không sửa expected hoặc fixture để làm test xanh.

## 1. Phạm vi và thứ tự

1. **P0-01:** chọn rõ cập nhật phần chưa chỉnh hoặc viết lại toàn trang; chỉ thay phần bảo vệ sau xác nhận; giữ khóa, chống conflict, không tự xuất bản, giữ hoàn tác.
2. Chỉ sau cả suite logic và UI P0-01 có chức năng PASS **và cleanup PASS** mới sửa sản phẩm thuộc **P0-02**.
3. **P0-02:** rà soát spec sau áp dụng thử, phát hiện chữ cũ/đề xuất chưa áp dụng trong box, CTA, eyebrow, trust point, ảnh chưa xử lý; cảnh báo đúng vị trí; số đếm và trạng thái hoàn tất trung thực.
4. Chạy lại hồi quy LP AI hiện có sau hai cổng. Ghi rõ lớp mock/source/browser; không coi kết quả mock là chất lượng provider AI thật.

Không nâng cấp Outline toàn trang, sửa thuật toán sinh nội dung/ảnh/URL, cân chiều cao box hoặc tự publish trong đợt này. Những mục P1/P2 còn lại tiếp tục giữ OPEN.

## 2. Contract sản phẩm đã chốt

- Mặc định **Cập nhật phần chưa chỉnh** giữ tương thích; không tự chọn proposal được bảo vệ.
- Có lựa chọn **Viết lại nội dung toàn trang** trong dialog hiện có. Chọn chế độ này chưa phải xác nhận ghi đè; phải xem đề xuất rồi duyệt phạm vi thay.
- Duyệt toàn trang nêu số vị trí bảo vệ sẽ thay và số khóa giữ nguyên. Hủy xác nhận giữ nguyên selection, draft và published. Chế độ toàn trang chưa được duyệt phải chặn Apply.
- Không bỏ khóa. Apply gặp slot thay đổi sau snapshot phải trả conflict và không commit một phần. Các giá trị được người dùng duyệt phải khớp giá trị hiện tại, không dùng xác nhận cũ.
- Review kiểm nội dung **còn hiển thị** trên preview thực; không lấy proposal ready làm bằng chứng đã điền. Nội dung khóa/nguồn user vẫn cần cảnh báo nếu giữ chữ không phù hợp.
- Cảnh báo xác định được blockId/slotId và có đường tới đúng phần. Không khẳng định bộ lọc phát hiện được mọi lỗi ngữ nghĩa; chữ thuộc ngành khác có bằng chứng rõ phải được cảnh báo, đối chứng dịch vụ đào tạo SEO phải hợp lệ.
- Ảnh chưa thay/đề xuất ẩn chưa duyệt cần cảnh báo. Không giả định ảnh khác URL là đúng chủ đề; ảnh được chọn không được hệ thống tự nhận là đã kiểm chứng ngữ nghĩa.
- Lưu nháp một phần vẫn được phép sau cảnh báo; trạng thái chỉ là **đã cập nhật bản nháp**, còn số vị trí cần rà soát. Không hứa sẵn sàng chạy quảng cáo.
- Bộ đếm phân biệt proposal và box thực được áp dụng. Một box chỉ tính hoàn tất áp dụng khi đủ title/description bắt buộc đã áp dụng hợp lệ và còn hiển thị. Box khóa/ẩn hiển thị riêng; chỉ đổi H2 không tính box bên dưới đã điền.
- Không đổi layout, IDs, Form CRM, routes, published fixture; Undo khôi phục nguyên snapshot, Redo khôi phục kết quả.

## 3. Dữ liệu và lớp kiểm thử

Fixture tự tạo, không sao chép CRM/tokens/thông tin khách hàng: Header, Hero, Benefits 3 box, Features 3 box, Gallery, Process, FAQ, CTA, LeadForm, Footer; có chữ SEO cũ, nhãn nguồn `user`/`ai`, khóa một box, ẩn một phần tử. Brief cố định: Sương Spa, Điêu khắc chân mày 3D, tư vấn. Thêm đối chứng brief khóa học SEO.

- Logic: source shared thật được bundle trong container `network none`; proposal và media fixture xác định trước, không gọi provider/DB.
- UI: dialog + renderer + CSS thật trong Chromium; API loopback trả slots/proposals từ source shared thật với provenance của fixture, **không đặt protectedSlotIds rỗng giả tạo**. Kiểm tra 1280/390/320, native confirm, preview và callback apply.
- Bộ test dùng bộ nhớ/localStorage trong browser context riêng. Không ghi DB website; không restore DB.

## 4. Setup, teardown, bằng chứng

Chạy bằng `node scripts/test-lab/run.cjs <suite>` tại Test Lab riêng cổng 4394. Mỗi case ghi từng bước, input cụ thể, expected, actual, PASS/FAILED. Ghi cả case FAILED trước sửa; các case chưa đến lượt là NOT_RUN.

Trước mỗi run chụp source/config hash và container runtime baseline. Container build/test mount source readonly, `network none`; browser chặn request ra ngoài origin loopback. Teardown trong finally: đóng context/browser/server, xóa container sở hữu theo tên chính xác, xác nhận port/server đóng và baseline không đổi. Cleanup ghi sự kiện/file riêng kể cả assertion thất bại. Test Lab là báo cáo được giữ cho chủ dự án xem.

Whitelist sửa sản phẩm: `packages/shared/src/landing-page-template-content*.ts`, dialog/CSS Landing Page AI. Không sửa Auth, shared sidebar, subscription, OAuth/callback/scopes, kết nối Page, policies, cấu hình/domain `marketingautoaz.com`. Source ngoài whitelist phải giữ hash so với baseline trước triển khai. Không chạy live Meta, không đăng nhập reviewer thật.

## 5. Điều kiện nghiệm thu

15 case bổ sung có PASS + cleanup PASS theo từng cổng; hồi quy API/UI LP AI cũ PASS + cleanup PASS; kiểm tra type/build thích hợp với source thay đổi. Run ID, số assertion thực chạy, giới hạn và cleanup phải có trong RESULTS.md. Không coi đây là tất cả case Builder hoặc nghiệm thu AI thật/website 8080.
