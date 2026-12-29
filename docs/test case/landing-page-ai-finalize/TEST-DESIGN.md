# Hoàn thiện AI theo mẫu — Test Design revision1

Ngày26/12/2026. Chủ dự án duyệt bốn bước tuần tự: contract/test → lịch & CRO
→ Outline toàn trang → hồi quy/copy trang/build/deploy local/kiểm sau cập nhật.
Chỉ chuyển bước khi chức năng và cleanup đều PASS. Có lỗi dừng xử lý tại đó.

## 1. Expected đã chốt trước sửa code

1. Không tạo/gia hạn lịch ngầm, kể cả72giờ trong stabilizer hoặc3ngày trong
   sanitizer. Lịch còn hạn và đã hết hạn được giữ; lịch mới phải do người dùng
   chọn. Ngày không hợp lệ/rỗng giữ trạng thái chưa có lịch, không tự điền ngày.
   Chế độ offer không cần chạy đếm ngược. Ngày sai mới không được Apply.
2. CRO được diễn đạt về mong muốn/phong cách; quy trình của Spa, tư vấn1:1,
   phác thảo, kênh Zalo, thời gian phản hồi, phí, chăm sóc sau buổi hẹn và cam
   kết bảo mật/không làm phiền chỉ dùng khi có dữ kiện Spa xác nhận. Không
   dùng câu mẫu trong code/outline hoặc chip chưa chọn làm bằng chứng. Giữ
   guard giá/giảm giá/review/chứng nhận/y khoa và dữ kiện khóa/ẩn.
3. Outline: có heading cho mọi Section hiển thị và đúng số ý/ID mỗi hộp có
   thể viết; AI refine mọi Section phù hợp, có giới hạn thời gian/số call.
   Không đổi ý/hộp khóa/ẩn; không rơi mất Section khi provider lỗi. Trả trạng
   thái fallback/mixed trung thực. Người dùng sửa/duyệt các Section được;
   đổi brief/cấu trúc làm outline cũ stale. Ý thiếu/thừa/trùng/IDlạ bị chặn.
4. Luồng Tạo trang mới bằng AI chưa nằm trong đợt này. Không tự đổi CRM,
   số trường required của Form, public hoặc dữ liệu trang thật để làm test.
5. Source ngoài whitelist LandingPage, config/env và domain/luồng Facebook
   App Review được bảo vệ. Chỉ API/web local được recreate khi tới bước4;
   không migration/restore DB/restart worker hoặc deploy domain bên ngoài.

## 2. Dữ liệu và môi trường

Fixture SươngSpa/Điêu khắc chân mày, đủ Hero/Benefits/Features/Process/FAQ/
LeadForm/Pricing/Countdown; nhiều loại Section và hộp2/3/4; có locked/hidden,
slot user và giá mẫu khác ngành. Negative brief chỉ tênSpa/dịch vụ/đối tượng,
không ghi cam kết. Positive brief cung cấp rõ1:1/Zalo/phí/phản hồi trong các
trường thật; đối chứng khóa học giữ dữ kiện giáo trình. Date cố định2040còn
hạn,2020hết hạn, ngày lỗi/rỗng; timezoneUTCvàAsia/Ho_Chi_Minh.

Logic: source shared/API thật trong container networknone, DB/provider stub.
UI: React/renderer/CSS thật trong Chromium, HTTP loopback, provider fixture,
chặn request bên ngoài. Đối chiếu trang SươngSpa thật chỉ SELECT READ ONLY;
copy/spec/history/save fixture trong bộ nhớ/DBtest riêng, không ghi DBweb.
LLMtrả phí và UAT người mới không tự nhận PASS từ fixture.

## 3. Gate thực thi

| Gate | Case | Phạm vi |
|---|---|---|
| G1 | DESIGN01..02 | Contract/IDs/expected/setup/cleanup + baseline vùng bảo vệ. Không phải test nghiệp vụ. |
| G2A | DATE01..03,CRO01..03 | Lịch/sanitizer/service/apply + CRO negative/positive/guards. |
| G2B | P0UI01..02 | Calendar/chế độ/expired + nội dung thiếu/đủ dữ kiện, không ghi draft trước Apply. |
| G3A | OUT01..04 | AI nhiều Section, count/ID, malformed/fallback, approved/stale/locked. |
| G3B | OUTUI01..02 | Sửa heading/box ngoài primary, duyệt/generate, stale/keyboard/mobile. |
| G4 | suites cũ + COPY01..02 + LOCAL01..02 | 27case hồi quy trước đó; sidebar17; ảnh/layout/type liên quan; copy trang/save-reload/history/public; build và kiểm local sau deploy. |

Expected chi tiết ở TEST-CASES.json. Việc ghi nhận các gate không đại diện
618/688case tổng thể. Không chỉnh oracle để đạtPASS. TestMC-L02 cũ mong tự
gia hạn và MC-L04 cũ mong câu cam kết tự có được giữ làm lịch sử; dùng case
revision1 mới theo quyết định chủ dự án, không sửa kết quả lịch sử.

## 4. Setup/teardown và nghiệm thu

Chụp source/config/runtime trước mỗi suite, output/container/browser/context/
port thuộc runID. finally đóng/xóa đúng tài nguyên test, kiểm cổng/baseline;
cleanup JSON riêng. Không chạy đồng thời mutation source và test baseline.
Gate4deployment được giữ cho người dùng, cleanup không rollback đè DB hoặc
gỡ web đã deploy. Sau deploy đối chiếu image/buildID/env, source ngoài phạm
vi, dữ liệu trang gốc và các container ngoàiAPI/web; có rollback image trước
deploy. Chỉ báo hoàn tất sau kiểm sau cập nhật PASS + cleanup xác nhận.
