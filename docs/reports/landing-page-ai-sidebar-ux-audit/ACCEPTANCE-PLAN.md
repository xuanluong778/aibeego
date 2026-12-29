# Tiêu chí nghiệm thu sidebar đề xuất — CHƯA CHẠY

Đây là kế hoạch bổ sung kèm báo cáo đọc code, không phải kết quả test và chưa phải chỉ thị triển khai. Expected cần giữ độc lập khi bắt đầu sửa. Dùng lại test P0/evidence hiện có, bổ sung các case dưới đây; không viết lại/đánh dấu toàn bộ Builder đã được chạy.

Input nền: copy cô lập của mẫu Sương Spa có Header/Hero, Countdown, nhiều Section/hộp, FAQ/Form/SEO; có giá/lịch, slot user, khóa và ẩn. Không ghi test vào trang public/DB website. Test mới phải qua adapter Test Lab, ghi từng bước input/expected/actual, teardown trong finally và kiểm baseline; cleanup có bằng chứng riêng.

| ID | Input / thao tác | Expected | Actual / trạng thái |
|---|---|---|---|
| SB-01 | 15 Section, cuộn sidebar đầu/giữa/cuối tại 1280/768/390/320 | Footer/nút chính luôn nhìn thấy, không che trường cuối; không tràn ngang. | CHƯA CHẠY |
| SB-02 | Chọn toàn trang, đã chọn nhiều slot nhưng chưa duyệt; bấm duyệt rồi Cancel/Accept | Có lý do khóa cạnh nút; Cancel không đổi dữ liệu/selection; Accept chỉ cho thay đúng phạm vi đã duyệt; không tự mở khóa/publish. | CHƯA CHẠY |
| SB-03 | Lần lượt busy, selection rỗng, briefDirty và conflict | Mỗi trạng thái có hướng xử lý đúng, nút không sáng bằng cách bỏ guard; không mất dữ liệu đang nhập. | CHƯA CHẠY |
| SB-04 | Chọn ngày/giờ bằng picker ở Thông tin và Xem đề xuất; không gõ ISO | Hai bước dùng cùng nguồn lịch, hiển thị đúng giờ Spa, preview đồng bộ; không tự thay lịch. | CHƯA CHẠY |
| SB-05 | Nhập thử chuỗi “khuyến mãi từ 26/12 tới ngày 29/12” vào đường dữ liệu endsAt, rỗng, ngày hết hạn | Bị chặn hoặc hướng dẫn đúng khi đang tạo ưu đãi mới; không silently biến thành now+3days. Lịch cũ/hết hạn có hành vi riêng theo contract. | CHƯA CHẠY |
| SB-06 | Browser timezone Asia/Ho_Chi_Minh rồi UTC; cùng lựa chọn giờ Spa | ISO lưu và giờ hiển thị đúng cùng ý nghĩa, không lệch 7 giờ; xóa/chỉnh lịch không tự gia hạn. | CHƯA CHẠY |
| SB-07 | Giá 1.800.000 và 900.000, số âm, text, sale lớn hơn original; đổi timer/offer | Format VNĐ và giảm giá tính đúng; lỗi ở đúng ô; enum chỉ nhận giá trị hợp lệ; priceControlled không bị vượt qua. | CHƯA CHẠY |
| SB-08 | Focus H1, mô tả hộp thứ ba, CTA và nhãn Form trong Section dài | Preview tới đúng element, highlight vừa đủ, không chuyển caret khỏi input; focus lặp/tiếp tục gõ không giật cuộn. | CHƯA CHẠY |
| SB-09 | Focus SEO/meta/OG, trường đã ẩn, hoặc alias chưa có anchor | Hiện preview tìm kiếm/chia sẻ hoặc fallback có giải thích; không cuộn sai Header hoặc tự hiện phần bị ẩn. | CHƯA CHẠY |
| SB-10 | Chọn phần từ dropdown, mở Section rồi hộp, đóng/mở lại, sửa chữ | Đúng Section/thứ tự/IDs/số hộp, giữ giá trị và lựa chọn; không reset toàn danh sách khi đang nhập. | CHƯA CHẠY |
| SB-11 | Cùng box có nhiều cảnh báo, có khóa/ẩn/chưa duyệt; Pricing 0 box hiển thị | Một việc chính cho mỗi vấn đề, chi tiết đầy đủ khi mở; không gộp khóa và ẩn, không dùng 0/0 như trạng thái thành công. | CHƯA CHẠY |
| SB-12 | Các trường rỗng/đã có dữ liệu/đã có AI đề xuất | Placeholder đúng loại, chỉ xuất hiện khi rỗng; ví dụ không thành value, không được tính evidence hoặc ghi vào draft khi chưa nhập. | CHƯA CHẠY |
| SB-13 | Gợi ý AI tại title/description/CTA/FAQ/SEO, mục tiêu consult/booking/sales | 3 gợi ý khi contract dùng ba phương án; context đúng proposal hiện tại, đúng slot/role/CTA target; chọn gợi ý chỉ sửa proposal trước Apply. | CHƯA CHẠY |
| SB-14 | Bấm AI hai lần, hủy, đổi dịch vụ/field rồi nhận response cũ | Không trừ lượt/gửi call lặp ngoài contract; abort/stale không ghi đè; lỗi AI vẫn giữ chữ đã nhập và có retry. | CHƯA CHẠY |
| SB-15 | Thiếu ngày/giá/số suất/review/chứng chỉ; AI đề xuất thông điệp | Không bịa dữ kiện hoặc tự tạo review/ngày/giá; IDs/evidence/claims guard và quyền/tenant không bị bỏ qua. | CHƯA CHẠY |
| SB-16 | Bàn phím Tab/Shift+Tab/Enter/Space/Escape, mở picker, mobile bàn phím | Mở/đóng phần và lịch được, label/focus rõ, nút áp dụng còn tiếp cận được; giảm chuyển động theo tùy chọn, không mắc kẹt focus. | CHƯA CHẠY |
| SB-17 | Chỉ chọn một phần hoặc bỏ mô tả hộp, Apply → Undo/Redo → save/reload | Số đề xuất/chọn/applied tách đúng; partial apply có cảnh báo; giữ snapshot, locks/hidden/CRM và public; conflict không partial commit. | CHƯA CHẠY |
| SB-18 | Hồi quy source/config/runtime Facebook App Review và luồng Builder hiện có trong sandbox | Không đổi vùng bảo vệ; không gọi Meta/send Form thật hoặc restore DB; chỉ nhận PASS cho các case thực chạy và cleanup xác nhận. | CHƯA CHẠY |

Thứ tự: SB-01..09 trước (cản thao tác/dữ liệu), rồi SB-10..12, SB-13..16, cuối cùng SB-17..18 và hồi quy đã có. Chỉ chuyển đợt sau chức năng + cleanup PASS; case chưa có adapter ghi chưa tự động hóa. UAT người mới cần đo riêng khả năng tìm nút/chọn lịch/điền một hộp/áp dụng nháp, không lấy kiểm tra source hoặc mock UI làm bằng chứng usability thực tế.
