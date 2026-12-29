# Triển khai sidebar AI — contract trước khi sửa/chạy

Phạm vi được chủ dự án duyệt: triển khai giao diện theo mockup và báo cáo12 mục.
Giữ palette xanh/cam, cấu trúc mẫu/ID, khóa/ẩn, kiểm chứng facts, apply atomic,
selection/confirmation, Form CRM, history và public. Không sửa các vùng Auth,
Facebook/App Review, sidebar app chung, OAuth, policy/domain hoặc Auto Post.

Thực hiện tuần tự, chỉ qua nhóm sau khi nhóm hiện tại và cleanup PASS:

1. **Footer (SB01..03):** header/nội dung cuộn/footer riêng; footer luôn trong
   khung320/390/768/1280; lý do busy/briefDirty/chưa duyệt/không chọn/conflict.
   Hủy duyệt toàn trang không thay selection/spec; guard cũ giữ nguyên.
2. **Dữ liệu/control (SB04..07):** calendar + giờ SpaAsia/Ho_Chi_Minh,
   thời gian đúng khi browserUTC/VN; VNĐ parser hiện có, enum timer/offer.
   Dữ liệu endsAt không hợp lệ không được ghi qua Apply tới sanitizer; không
   sửa/gia hạn lịch cũ hoặc sanitizer toàn hệ thống. Lịch hết hạn giữ nguyên
   nếu không đổi; lịch mới phải có offset/ISO thật, không dùng câu văn.
   priceControlled chỉ đọc và dẫn tới nguồn giá/lịch bướcThông tin; đổi nguồn
   làm proposal stale, cần tạo lại, không âm thầm cập nhật đã duyệt.
3. **Điều hướng (SB08..09):** focus đúng element stableID, fallbackSection;
   chỉ cuộn preview khi đổi trường, không focus/caret vào canvas; SEO có
   preview tìm kiếm/chia sẻ; phần ẩn không tự hiện. Mobile chuyển tab có chủ đích.
4. **Outline (SB10..12,16):** giữ mọi field/ID/selection; thứ tự Section thật,
   SEO cuối; một phần chính mở, hộp xổ bên trong; cảnh báo gom theoSection,
   chi tiết bảo vệ/chọn riêng còn truy cập được. Nhãn/placeholder theo trường,
   input ngắn/textarea mô tả, không biến ví dụ thành dữ liệu; không ghi0/0nhưPASS.
5. **AI (SB13..15):** dùng APIfield hiện có với context brief/proposal hiện tại,
   chọn chỉ sửa proposal, không autosave/publish. Giữ facts/claims/CTA guard;
   không AI cho giá/ngày/dữ kiện chưa xác nhận. Abort/stale/contextchange không
   ghi đè; chỉ một call khi đang chạy, lỗi giữ input. Nơi contract chỉ cho
   nhãn CTA xác định thì dùng đúng nhãn đó, không bịa3nhãn để vượt guard.
6. **Hồi quy (SB17..18):** chạy lại suiteP0/evidence/UI hiện có và typecheck
   source thay đổi; ghi rõ coverage chưa chạy. Baseline ngoài whitelist và
   runtimewebsite đối chiếu trước/sau; không nhận hashcheck là reviewflowPASS.

Fixture: copy17blockSEO cũ +Countdown/Pricing/CTA để có15nhóm hiển thị,
SươngSpa/điêu khắc chân mày, boxuser/boxkhóa/boxẩn, CRM giả, published riêng.
API/provider fixture local, browser/context/server cô lập, chặn mạng ngoài.
Logic chạy container networknone, mountsource read-only/outputriêng. Expected
được ghi trước từng test; result/cleanup/baseline riêng, không restore DB.

Những tình huống chưa tự động hóa/chưa chạy vẫn ghi NOT_RUN. AI thật và UAT
người mới không được thay bằng fixtureUI. Việc build/deploy website local
không nằm trong lượt sửa source này nếu chưa được thực hiện/ghi riêng.
