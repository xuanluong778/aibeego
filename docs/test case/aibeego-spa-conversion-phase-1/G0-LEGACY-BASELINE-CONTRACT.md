# G0.3 — contract baseline trước chuyển đổi

Expected chốt trước thực thi; bổ sung adapter chuẩn bị, không đổi oracle của
SP1-SAFE03/04. Hai case API chạy tuần tự, sau đó mới kiểm renderer.

1. `G0-LEGACY-NATIVE`: dữ liệu fixture native có Hero/ảnh, ba Row Grid12 lồng
   nhau, CTA trỏ Form, inline styles và private CRM. Lưu/publish P1 revision2;
   autosave D2 revision3. Owner reload phải thấy D2, public vẫn P1; cấu trúc,
   ảnh, receipt Form và published snapshot không đổi. Private CRM giữ trong
   SQL và không lộ public JSON. Form P1 gửi đúng tenant/page/block/tag/UTM.
2. `G0-LEGACY-HTML`: HTML legacy có CSS màu #123456, ảnh và Form phone; publish
   P1 rồi autosave D2 chỉ đổi heading. HTML/CSS/ảnh public phải nguyên P1,
   receipt Form ổn định và Form P1 vẫn gửi đúng tenant/page/block/UTM.
3. Cả hai: seed binding verified trên domain `.example.test` trong DB sandbox,
   resolve phải trả đúng page/public key, canonical đúng host; host chưa gắn403.
   Chỉ kiểm resolver hiện có; DNS, chứng chỉ TLS thực và kết nối provider chưa chạy.
4. Renderer: dùng snapshots từ hai case API đã PASS và cleanup PASS, bundle
   `LandingPageRenderer`/CSS nguồn hiện tại trong Docker rồi Chromium desktop1440
   và mobile390. Nội dung P1/D2 phải đúng, ảnh load fixture, Form và CTA còn dùng
   được, không có lỗi JS hoặc tràn ngang. Lưu ảnh và kích thước DOM làm baseline
   trước thay đổi; không nhận đây là so sánh sau rollout.

Setup: network Docker internal, PG tmpfs, Redis riêng, source readonly, auth và
CRM/provider fixture. Test không ghi DB website hoặc gọi Meta. Teardown case:
page/version/lead0, template và sentinel nguyên trạng; finally dọn container,
network/volume riêng và kiểm runtime website. Snapshot chỉ chứa fixture đã bỏ
CRM riêng tư. Functional result và cleanup báo riêng tại Test Lab4386.

Chỉ chuyển G0.4 khi API native, API HTML, renderer và cleanup đều PASS. Giữ
nguyên hồ sơ Facebook App Review; không tính bất kỳ case FR nào từ suite này.
