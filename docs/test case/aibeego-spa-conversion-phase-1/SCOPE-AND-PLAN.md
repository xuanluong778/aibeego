# 1. Mục tiêu và phạm vi đợt 1

**Ràng buộc mới ưu tiên:** không ảnh hưởng giao diện/tính năng Facebook App Review.
Xem [vùng bảo vệ và thứ tự đã điều chỉnh](FACEBOOK-REVIEW-PROTECTION.md).
Việc đổi menu toàn ứng dụng trong bảng dưới được **hoãn**; không sửa shared
sidebar/auth/global CSS/OAuth hoặc cấu hình quyền toàn hệ thống trong đợt1.

Đích cuối: chủ Spa mở ứng dụng → chọn mẫu Spa → sửa thông tin/giá/ảnh → lưu,
xem lại và xuất bản có chủ đích → gửi Form thử trong sandbox → thấy khách vào
đúng CRM và người phụ trách. Dữ liệu, quyền và trang cũ tiếp tục dùng được.

## 1.1. Những gì kế thừa và những gì cần bổ sung

| Phần | Kế thừa | Thay đổi đợt 1 đề xuất |
|---|---|---|
| Website AiBeeGo | Trang chủ Spa xanh đậm/cam, header Đăng nhập, demo và liên hệ đã có | Hồi quy thông điệp/CTA; không thiết kế lại, không giả Form tư vấn đã gửi |
| Menu ứng dụng | Route, i18n, sidebar desktop/mobile và API quyền hiện tại | Nhóm theo công việc Spa, lọc theo capability; giữ lối tới chức năng khác |
| Landing Page Spa | Catalog/architecture/copy Spa, renderer, picker, create API | Mặc định ưu tiên Spa cho trải nghiệm Spa; chọn một số mẫu hiện có để nghiệm thu |
| Sửa nội dung | Schema/spec, editor/Inspector, upload, autosave, Undo, preview | Lối sửa thủ công đơn giản tên/giá/ảnh/nội dung/CTA, tách cấu hình nâng cao |
| CRM và Form | CRM config theo Form đã publish, tenant, assignment, attribution, receipt | Kiểm xuyên suốt với mẫu Spa; không thay engine phân công hoặc tự tạo lịch |
| Trang và dữ liệu cũ | Slug/domain, publishedSpec/draftSpec, media, Form, CRM, lịch, quyền | Không chuyển hàng loạt sang mẫu Spa, không xóa template ngành khác |

## 1.2. Contract sản phẩm đề xuất để khóa trước code

Đây là expected đề xuất cho đợt tới, **chưa phải hành vi đã có hoặc đã được kiểm chứng**:

- **C01 — Rollout theo tổ chức:** website công khai chuyên Spa. Trải nghiệm ứng
  dụng Spa chỉ bật cho tổ chức được chọn; tổ chức cũ chưa chọn giữ menu và mặc
  định cũ. Không suy đoán/chuyển ngành từ tên doanh nghiệp. Tên cờ/cấu trúc lưu
  là quyết định kỹ thuật sau, không coi source đã có cờ này.
- **C02 — Mẫu mặc định:** trong trải nghiệm Spa, mở thư viện vào nhóm Spa; tạo
  mới mặc định vào cách tạo từ mẫu Spa. Khi người dùng đã chọn mode/filter khác,
  không tự ghi đè. Có “Tất cả mẫu”; trang cũ không đổi vì default mới.
- **C03 — Ba hướng mẫu đầu tiên:** chọn từ `spa-booking-first`,
  `spa-offer-conversion`, `spa-local-business` hiện có trong source. Chỉ gắn vào
  danh sách mặc định sau khi đối chiếu slug/version thực tế, ảnh, responsive và
  Form trong môi trường cô lập. Architecture không đồng nghĩa template đã publish.
- **C04 — Sửa đơn giản:** sửa thủ công được, không phụ thuộc AI hay credit. Cho
  sửa tên Spa, dịch vụ, giá gốc/giá ưu đãi, ảnh/alt, mô tả, hotline và CTA có slot
  hợp lệ. Không sửa Row/Column/cấu hình CRM/domain/tracking trong panel này.
  Phần nâng cao dùng editor cũ và quyền cũ; chuyển mode không làm mất nháp.
  `rowLayoutDisabled` tiếp tục khóa toàn bộ Row/Column, cả khoảng cách/thiết kế;
  không dùng việc ẩn nút để thay quyền hoặc tự bật/tắt cờ khóa đó.
- **C05 — Giá/nội dung:** giá VNĐ không âm; giá ưu đãi không vượt giá gốc khi cả
  hai có giá trị. Hiển thị/lưu 399000 thành399.000đ (hoặc định dạng VNĐ thống nhất
  đã khóa trong fixture). Không thay Form ID, cấu trúc, CRM, hidden fields hoặc
  metadata ngoài các slot người dùng đã xác nhận. Không đưa giá mẫu thành giá thật.
- **C06 — Form:** khách của trang Spa vào tenant của trang, CRM và người phụ
  trách thuộc cùng tenant; request hẹn chỉ là nhu cầu, chưa phải lịch xác nhận.
  Cấu hình/Form đã đổi sau khi mở trang: từ chối với contract stale hiện có, tải
  lại trước gửi; chỉ đổi chữ ngoài Form thì không vô hiệu Form không đổi.
- **C07 — Quyền:** quyền API là nguồn quyết định; menu không cấp quyền. API
  thiếu quyền403, tài nguyên tenant khác404 theo contract thống nhất cho tài
  nguyên LP; public slug mơ hồ không được tự chọn tenant. `HRM_PERMISSIONS_ENFORCE`
  không được là`false` trên sandbox nghiệm thu. Không đổi cờ global của website
  đang phục vụ App Review; nếu cấu hình hiện tại xung đột, ghi BLOCKED và tách
  hạng mục, không tự bật enforcement toàn hệ thống trong đợt chuyển đổi Spa.
- **C08 — Giữ route/dữ liệu:** không đổi enum/ID/URL/published content của trang
  cũ theo rollout; không bỏ chức năng ngành khác hoặc các module đang dùng.
  Tắt trải nghiệm Spa không rollback DB hoặc xóa trang/lead mới đã tạo hợp lệ.

## 2. Menu Spa tối thiểu — đổi cách tổ chức, giữ route

| Nhãn đề xuất | Route/module kế thừa | Điều kiện |
|---|---|---|
| Tổng quan | `/overview` | Không bổ sung dashboard chỉ số mới trong đợt1 |
| Khách hàng | `/customers`, `/leads`, `/funnel` | Theo capability tương ứng, không dựa tên role đơn thuần |
| Lịch hẹn | `/appointments` | Dùng chức năng dịch vụ/lịch đang có |
| Tìm khách mới | `/landing-pages`, `/landing-pages/create`, `/landing-pages/templates`, Content hiện tại | Template Spa mặc định chỉ khi bật trải nghiệm Spa |
| Chăm sóc khách | `/automation?tab=flows`, `/automation?tab=campaigns`, chatbot/kênh hiện tại | Không tự bật workflow hoặc gửi tin |
| Kết quả | `/reports`, `/finance` | Chỉ thấy mục được phép, không tạo số đo mới |
| Cài đặt Spa | `/settings` và Business Profile hiện tại | Giữ quyền/settings tab hiện hữu |
| Chức năng khác | Nhân sự/kho/tài chính chi tiết/các mục còn lại hiện có | Không xóa lối truy cập theo quyền/gói; mục chỉ SUPER_ADMIN vẫn giữ điều kiện |

Phải lập bảng capability cụ thể từ từng route/API trước sửa menu; các route có
quyền chưa rõ thì giữ cách truy cập cũ trong đợt1, không tự che hoặc tự cấp quyền.

## 3. Thứ tự thực hiện và cổng nghiệm thu

Thứ tự **revision2** theo yêu cầu sửa kế hoạch. Chi tiết, mapping case và
trạng thái hiện hành: [G0-EXECUTION-PLAN.md](G0-EXECUTION-PLAN.md).

| Thứ tự | Việc giao sau khi thống nhất tài liệu | Điều kiện qua cổng |
|---|---|---|
| G0 — Trước thay đổi | Chuẩn bị/manifest; SAFE01,02,05; baseline native/HTML hiện hữu;11case review sandbox không cần rollout | Mục bắt buộc G0 và cleanup PASS → BASELINE_READY; không nhận full SAFE03/04 hoặc18FR từ snapshot |
| G1 — Cờ riêng LP | Sau G0, chốt mapping và triển khai opt-in theo tổ chức trong sandbox | Cơ chế thật, default tắt, không sửa vùng AppReview; test triển khai+cleanup PASS |
| G2 — Sau bật cờ | SAFE03,04,06; FR06-01..03, so trước/sau FR01-01/02 và chạy lại regression review liên quan | Full case và cleanup PASS → ROLLOUT_VERIFIED_SANDBOX; không giả cờ để qua case |
| G3 — Mẫu và sửa đơn giản | TPL01–06 rồi EDIT01–08, từng mục nhỏ | Test và cleanup từng mục PASS; giữ dữ liệu cũ, quyền, Form/CRM |
| G4 — Hành trình và nghiệm thu | LEAD01–06, HOME01–03, UAT01–03, REL01–02 và regression sau thay đổi | Đủ phạm vi và cleanup PASS; phần production/live còn thiếu ghi riêng, không báo nghiệm thu toàn bộ |

Gate này là kế hoạch kiểm soát, không phải trạng thái đã thực hiện. Không nhảy
gate vì trang chủ hoặc một bộ regression cũ đã PASS. G0 có lỗi thì dừng sửa
menu/mẫu mới để xử lý bảo toàn dữ liệu/quyền trước. NAV01–06 được hoãn theo ràng
buộc bảo vệ AppReview, không phải điều kiện để tự đổi menu ởG1. Không hứa lịch hoàn tất khi
chưa biết adapter thiếu và kết quả baseline.

## 4. Ngoài phạm vi

Không tạo CRM/lịch hẹn/Builder engine mới; không viết lại315 case hardening;
không hoàn thiện toàn bộ G08/G09 cũ dưới nhãn chuyển đổi Spa. Những phần chưa
xong nhưng ảnh hưởng luồng đợt1 là dependency bắt buộc phải xử lý/kiểm lại.
Chưa quảng cáo trả phí, gửi SMS/Zalo/email, bật automation thật, thay thanh toán,
giá gói, migration dữ liệu ngành, nhiều chi nhánh hoặc booking tự động.
Prompt triển khai để bước sau, chỉ trỏ vào contract/case/gate này.
