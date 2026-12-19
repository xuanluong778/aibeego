# Hệ thống 86 Flow nghiệp vụ AiBeego

> Cập nhật ngày **12/12/2026** trên working tree hiện tại. Giữ nguyên 77 mã/tên Flow cũ; bổ sung FLOW-078–086 cho Content SEO, website/WordPress và Content Ads Studio. Lần rà soát trước: 10/12/2026.

Tài liệu mô tả tính năng và nhánh đã tìm thấy trong source. Mã Flow dùng để tham chiếu, không phải thứ tự bắt buộc chạy. “Có A mới có B” áp dụng cho dữ liệu/quyền/điều kiện thực tế; các module có thể chạy độc lập nếu đủ điều kiện của mình.

[Flow test case cho 86 Flow](./TEST-CASE-FLOWS.md) · [Bảng quyết định và dữ liệu biên](../Test-Design/DESIGN-MATRICES.md) · [Rà soát Content SEO / Ads ngày 12/12](../Test-Design/REVIEW-2026-12-12.md)

## Cách đọc và giới hạn kiểm chứng

- Mỗi Flow có điều kiện, tác nhân, nguồn code, bước thực hiện, dữ liệu vào/ra, ngoại lệ và luồng liên quan. Mục 8 ghi API đúng method/path cùng link tới controller.
- [MATRIX-CODE.md](./MATRIX-CODE.md) ánh xạ tất cả page.tsx, Next route và khai báo HTTP NestJS được kiểm kê sang Flow. Đây là độ phủ danh mục source, không phải kết quả test mọi nhánh hay xác nhận bản production.
- [CHANGELOG.md](./CHANGELOG.md) ghi các sửa sai, tính năng mới và cách kiểm tra lại tài liệu.
- [Test design từng Flow](../Test-Design/README.md) và [ma trận phụ thuộc test case](../Test-Design/DEPENDENCIES.md) được bổ sung ngày 03/12/2026; tách case độc lập khỏi chuỗi E2E có requiresPass.
- Các checklist nghiệm thu là đề xuất từ đọc code. Lần cập nhật này không chạy API/E2E, migration, gửi tin hoặc thanh toán thật.
- API NestJS có tiền tố `/api/v1`. Alias, webhook, callback, route QA và worker cũng cần phân biệt với màn hình nghiệp vụ.

## Bản đồ phụ thuộc chính

```mermaid
flowchart TD
  F001["001 Hạ tầng"] --> F002["002 Schema và seed"]
  F002 --> F003["003 Đăng ký OTP hoặc cộng tác"]
  F003 --> F004["004 Đăng nhập / Google / refresh"]
  F004 --> F063["063 Chọn thiết bị khi đầy phiên"]
  F004 --> F007["007 Tổ chức"]
  F007 --> F010["010 Gói và trial"]
  F010 --> F012["012 Thanh toán / SePAY"]
  F012 --> F011["011 Ví và credit theo kỳ"]
  F007 --> F028["028 Khách / lead từ nhiều nguồn"]
  F028 --> F030["030 Pipeline CRM"]
  F030 --> F031["031-033 Lịch hẹn và dịch vụ"]
  F007 --> F017["017-022 Sản phẩm / kho / kiểm kê"]
  F017 --> F034["034-037 Bán lẻ / thu / xuất / trả"]
  F010 --> F023["023-027 LP / builder / phễu / public"]
  F023 --> F028
  F007 --> F013["013-016 Kết nối provider"]
  F013 --> F038["038-046 Content / Ads / email / messaging"]
  F007 --> F047["047-050 Tri thức / CSKH / trợ lý"]
  F012 --> F051["051-053 Affiliate"]
  F007 --> F054["054-056 HRM / ca / công"]
  F010 --> F064["064 Workspace / mời / WORK_ONLY"]
  F064 --> F057["057 Dự án và task"]
  F057 --> F065["065 Quyền và trách nhiệm"]
  F065 --> F058["058 Checklist / file / comment / time"]
  F058 --> F067["067 Nhận / vướng / phụ thuộc / duyệt"]
  F057 --> F066["066 Việc của tôi / lịch / inbox"]
  F057 --> F068["068 Mẫu và lặp"]
  F057 --> F069["069 Automation work"]
  F011 --> F070["070 Chính sách và hỗ trợ AI"]
  F070 --> F071["071 Kế hoạch nháp / xác nhận"]
  F057 --> F072["072 Phân công theo tải / kỹ năng"]
  F030 --> F073["073 CRM / Sales tạo task"]
  F034 --> F073
  F068 --> F073
  F066 --> F074["074 Báo cáo và lịch từng người"]
  F070 --> F074
  F057 --> F075["075 Vận hành / outbox / phục hồi chủ"]
  F007 --> F076["076 Marketing nhập tay / Campaign legacy"]
  F004 --> F062["062 Platform Admin"]
  F007 --> F059["059-061 Tài chính / mục tiêu / báo cáo"]
  F001 --> F077["077 Public / policy / Meta deletion"]
  F004 --> F078["078 Cấu hình AI cho SEO"]
  F004 --> F079["079 Website / WordPress / plugin"]
  F078 --> F080["080 Viết bài đơn / project / job"]
  F080 --> F081["081 Chấm SEO / sửa / link / ảnh"]
  F079 --> F082["082 Hàng loạt và lịch đăng WP"]
  F078 --> F082
  F079 --> F083["083 Snapshot / cập nhật / restore WP"]
  F004 --> F084["084 Knowledge / map / Writing Skills"]
  F084 -. ngữ cảnh tùy chọn .-> F080
  F084 -. ngữ cảnh tùy chọn .-> F082
  F004 --> F085["085 Check Ads text / ảnh / video"]
  F085 --> F086["086 Sửa AI / kiểm tra lại / handoff"]
  F086 -. bản nháp .-> F040["040 Auto Post"]
  F086 -. bản nháp .-> F041["041 Ads"]
```

Sơ đồ thể hiện các nhánh chính, không thay thế điều kiện chi tiết. Ví dụ: quên mật khẩu không cần đăng nhập; task có thể được tạo trước khi mời thành viên; lead có thể nhập tay; xuất bản LP không bắt buộc chạy quảng cáo.

## Danh mục Flow

### Hạ tầng và dữ liệu gốc

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | Khởi động Hạ tầng Docker, Cấu hình Môi trường & Microservices | Máy chủ và cấu hình môi trường phù hợp |
| [FLOW-002](./FLOW-002-migration-database-schema-seed-du-lieu-he-thong-goc.md) | Migration Database Schema & Seed Dữ liệu Hệ thống Gốc | 001: database sẵn sàng |

### Định danh và phiên đăng nhập

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) | Đăng ký Tài khoản Mới & Xác thực Email OTP | 002; hoặc lời mời hợp lệ 064 |
| [FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | Đăng nhập Hệ thống, Google OAuth & Cơ chế Refresh Token Rotation | Tài khoản hợp lệ từ 003 hoặc Google; xử lý 063 nếu đầy phiên |
| [FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | Quên Mật khẩu, Xác minh Email & Đặt lại Mật khẩu | Tài khoản/token khôi phục; không cần đăng nhập trước |
| [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | Quản lý Hồ sơ Cá nhân, Ngôn ngữ UI & Kiểm soát Phiên Đăng nhập | 004 |
| [FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | Giới hạn phiên đăng nhập và chọn thiết bị cần đăng xuất | Xác thực 004 và chính sách giới hạn phiên áp dụng |

### Tổ chức, chi nhánh, quyền, gói và credit

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | Thiết lập Tổ chức & Hồ sơ Thương hiệu Doanh nghiệp | 004 và quyền tổ chức |
| [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | Quản lý Chi nhánh & Cơ sở Kinh doanh (Branches) | 007 và quyền quản trị |
| [FLOW-009](./FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) | Phân quyền RBAC & Bảo vệ Tài nguyên Hệ thống | Danh tính/quyền/tenant; áp dụng xuyên suốt |
| [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | Kích hoạt Dùng thử, Đăng ký Gói cước & Kiểm soát Hạn ngạch (Subscription) | Tài khoản và cấu hình gói |
| [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | Ví Credit AI: Nạp Credit & Cơ chế Giữ chỗ / Khấu trừ (Reserve-Commit-Release) | Tổ chức, ví và bảng giá; gói tháng hoặc nạp thêm |
| [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | Thanh toán VietQR Động & Tự động Đối soát Webhook SePAY | PaymentOrder từ 010 hoặc 011 |

### Kết nối kênh, email và quảng cáo

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | Kết nối Meta Fanpage, Facebook OAuth & Webhook Tin nhắn | Tổ chức và cấu hình Meta |
| [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | Kết nối Tài khoản Quảng cáo Meta Ads & Google Ads | Tổ chức và cấu hình provider |
| [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | Kết nối Zalo Official Account (OA / ZNS / ZBS) & Chính sách Nhắn tin | Tổ chức và cấu hình Zalo/channel |
| [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | Cấu hình Tên miền Gửi Email (SPF/DKIM/DMARC) & Webhook Chuyển phát | Tổ chức và provider gửi email |

### Sản phẩm, danh mục và kho

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | Quản lý Danh mục & Sản phẩm Bán lẻ (SKU, Barcode, Giá vốn & Giá bán) | Tổ chức và quyền sản phẩm |
| [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | Nhập Sản phẩm Hàng loạt từ Excel & Đồng bộ Cửa hàng WooCommerce | 017, quyền import/kết nối |
| [FLOW-019](./FLOW-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md) | Quản lý Dịch vụ Spa, Phòng, Giường & Thiết bị (Services & Facilities) | Danh mục có sẵn; chưa có CRUD độc lập |
| [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | Quản lý Nhà cung cấp & Đơn Đặt Mua Hàng (Suppliers & Purchase Orders) | 017, nhà cung cấp/chi nhánh |
| [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | Nhập Kho Theo Lô/HSD (FEFO), Xuất/Điều chỉnh & Cảnh báo Tồn kho | Sản phẩm/chi nhánh; nhận PO là một nguồn nhập |
| [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | Kiểm kê Kho (Stocktake) & Đối soát Sai lệch Tồn kho (Reconcile) | Dữ liệu tồn 021 và quyền kiểm kê |

### Landing Page và phễu

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | Khởi tạo Landing Page: Template Packs, AI Generator, Crawl URL & Page Doctor | Quyền LP/quota; AI cần 011 khi có tính phí |
| [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | Chỉnh sửa Visual Builder: Free-Drag Frame, Row Move, Color Picker & LP Chatbot | Trang/spec từ 023 |
| [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | Xây dựng Phễu Chuyển đổi Đa bước & Luật Chấm điểm (Funnel Builder) | Quyền phễu/quota; không bắt buộc tạo LP thủ công trước |
| [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | Xuất bản Landing Page: Subdomain Nền tảng, Tên miền Riêng SSL & Public Cache | Trang từ 023/024; domain/DNS khi cần |
| [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | Khách Truy cập Công khai, Tương tác Chatbot LP & Gửi Form Thu Lead | Trang/phễu đã xuất bản hoặc widget hợp lệ |

### CRM và khách hàng

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | Tiếp nhận Lead, Khử trùng lặp & Hợp nhất Định danh Khách hàng 360 | Tạo thủ công/import/kênh public; không bắt buộc LP |
| [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | Phân bổ Lead Tự động (Assignment Rules) & Cơ chế Nhận Lead (Claim) | Lead và nhân viên trong phạm vi |
| [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | Quản lý Pipeline Kanban, Chấm điểm, Chăm sóc & Chuyển đổi Khách hàng | Lead/pipeline |

### Lịch hẹn và dịch vụ

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | Đặt Lịch Hẹn Dịch vụ Spa & Kiểm tra Xung đột Phòng/Giường/Kỹ thuật viên | Chi nhánh và danh mục; khách/lead theo DTO |
| [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | Xác nhận, Dời lịch, Nhắc lịch Tự động & Hoàn tất Dịch vụ | Lịch hẹn 031; nhắc lịch hiện có nhánh giả lập |
| [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | Tạo Đơn hàng Dịch vụ Spa & Thu tiền tại Quầy (Service Orders) | Dịch vụ/khách theo DTO; không bắt buộc lịch hẹn |

### Bán lẻ, thanh toán và đổi trả

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | Tạo Đơn hàng Bán lẻ POS/Online với Chiết khấu Dòng & Chiết khấu Đơn | Sản phẩm/chi nhánh; đủ tồn kiểm tra ở bước xuất |
| [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | Xử lý Thanh toán Đơn Bán lẻ & Hoàn tiền Trực tiếp | SalesOrder 034 và quyền thu/hoàn |
| [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | Xác nhận Trạng thái, Xuất kho Giao hàng & Trừ tồn FEFO (`Export`) | Đơn 034, tồn khả dụng 021 |
| [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | Đổi Trả Hàng, Phân bổ Hoàn trả Doanh thu (`AllocationSnapshot`) & Nhập lại Kho | Đơn/số lượng đủ điều kiện trả, preview và quyền |

### Nội dung, video và đăng bài

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | Sáng tạo Nội dung AI, Giọng văn Cá nhân & Kiểm duyệt Chính sách Facebook | Quyền nội dung; provider/credit cho thao tác AI |
| [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | Quay Video với Teleprompter & Bóc băng Giọng nói AI (Video Transcription) | Kịch bản tự nhập hoặc từ 038; provider/credit khi bóc băng |
| [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | Lên lịch & Tự động Đăng bài lên Meta Fanpage (`Auto-Post`) | Kết nối 013 và bài nháp; có thể nhập tay |

### Quảng cáo, Autopilot và attribution

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | Quản lý Quảng cáo AI (AI Ads Manager, Google Campaign Builder & Ads Actions) | Quyền/provider 014; phê duyệt cho thao tác nhạy cảm |
| [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | Chiến dịch Marketing Autopilot Tự động Có Bảo vệ Ngân sách (Missions & Guardrails) | Ngữ cảnh, quyền, gói và tài nguyên theo mission |
| [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | Đo lường Nguồn gốc Chuyển đổi (`Attribution`) & Bắn ngược `Offline Conversion CAPI` | Lead/điểm chạm/thanh toán theo nguồn |
| [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | Nguồn lead, thống kê quảng cáo thủ công và Campaign legacy | Tổ chức; khách hàng/nguồn/dữ liệu nhập tay |

### Content SEO và Content Ads Studio

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | Cấu hình Content SEO: khóa API, nhà cung cấp AI và tùy chọn | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | Website đa nền tảng, ghép nối plugin và xuất bản WordPress | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | Content SEO viết bài đơn, theo dõi job và lưu dự án | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | Chấm SEO, tự sửa bài, internal link và hình ảnh | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | Content SEO hàng loạt: nhập từ khóa, viết bài và lịch đăng | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | Content Auto Update: snapshot, sửa bài, xuất bản và khôi phục | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | Knowledge, topical map và thư viện Writing Skills cho Content SEO | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | Content Ads Studio: kiểm tra văn bản, hình ảnh và video | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |
| [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | Content Ads Studio: sửa bằng AI, tối ưu nội dung và chuyển bản nháp | Xem điều kiện riêng trong Flow; không yêu cầu chạy tất cả Flow trước |

### Email, workflow và messaging

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | Quản lý Danh bạ, Phân khúc, Mẫu thư & Chiến dịch Email Marketing | Danh bạ/template/provider 016 cho gửi thật |
| [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | Kịch bản Automation Workflow & Chuỗi Email Chăm sóc Tự động | Trigger/template/flow và kết nối cho hành động gửi |
| [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | Chiến dịch Tin nhắn Zalo ZNS/ZBS & Messaging Broadcast Đa kênh | Kết nối/template/tệp đủ điều kiện gửi |

### Tri thức, CSKH và trợ lý

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | Xây dựng Cơ sở Tri thức Doanh nghiệp RAG (Multi-source Ingest & Embedding) | Quyền KB/nguồn/provider/credit theo thao tác |
| [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | Cấu hình Chatbot CSKH Đa kênh & Tích hợp Fanpage / Zalo OA / Website | Bot và kênh; KB 047 khi sử dụng RAG |
| [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | Vận hành Hộp thư Hợp nhất, Tự động Trả lời RAG & Bàn giao Tư vấn viên (Human Handoff) | Hội thoại/kênh/bot và quyền; handoff theo mode |
| [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | Trợ lý Điều hành AI Nội bộ với Tool-Calling & Xác nhận Hành động | Quyền trợ lý, session, AI/credit; xác nhận write |

### Affiliate

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | Đăng ký Đối tác Affiliate, Cấu hình Hoa hồng & Cấp Link Giới thiệu | Tài khoản FULL/cấu hình affiliate; không cần đơn bán lẻ |
| [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | Theo dõi Click/Referral, Tính Hoa hồng & Kiểm duyệt Gian lận | Referral 051; PaymentOrder PAID 012 đủ điều kiện |
| [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | Cấu hình Tài khoản Nhận tiền, Yêu cầu Rút & Chi trả Hoa hồng | Hoa hồng khả dụng và payout method |

### Nhân sự và chấm công

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | Quản lý Nhân sự, Phòng ban, Hợp đồng, Hồ sơ & Cấp tài khoản Hệ thống | Tổ chức/chi nhánh/quyền HRM |
| [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | Chính sách Ca làm việc (`WorkShiftPolicy`) & Lịch Phân ca (`ShiftAssignment`) | Nhân viên/chính sách ca |
| [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | Chấm công QR Động, Quản lý Nghỉ phép/Tăng ca & Chốt Bảng công Tháng | Nhân viên, ca/chính sách, quyền và kỳ công |

### Công việc và cộng tác workspace

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | Khởi tạo Dự án, Bảng Kanban, Giao việc & Hiển thị Thành viên (`WorkProject` / `WorkTask`) | 004, gói công việc, ngữ cảnh 064 khi được mời |
| [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | Thực thi Checklist Giao riêng Theo Hạng mục, Log Thời gian & Duyệt Hoàn thành Task | Task 057 và capability theo 065 |
| [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | Workspace công việc, lời mời, thành viên và tài khoản WORK_ONLY | Chủ nội dung, gói/sức chứa; người nhận xác minh email |
| [FLOW-065](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | Quyền task/dự án, người phụ trách chính, người duyệt và chuyển chủ | Task/dự án 057, actor workspace 064 hợp lệ |
| [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | Việc của tôi, lịch, dashboard và hộp thư nhiều workspace | 004, workspace và dữ liệu/phạm vi được phép |
| [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | Tiếp nhận, vướng mắc, phụ thuộc và nghiệm thu công việc | Task 057, capability/trách nhiệm 065 |
| [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | Mẫu công việc, lịch lặp và sinh task chống trùng | Task mẫu, quyền tạo, recurring bật cho scheduled |
| [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | Quy tắc tự động hóa công việc, dry-run và nhật ký áp dụng | Chủ workspace, rule; task/event để dry-run/thực thi |
| [FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | AI hỗ trợ task, chính sách người dùng và ngân sách credit | Chính sách AI, actor/ACL, credit, provider |
| [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | Kế hoạch AI: sửa bản nháp, xác nhận và tạo chuỗi task | Dự án được tạo task; AI 070; xác nhận bản nháp |
| [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | Gợi ý và tự phân công theo kỹ năng, tải việc, lịch sẵn sàng | Profile/policy, task, actor/nhân viên đủ quyền |
| [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | Sự kiện CRM/bán hàng tạo công việc từ mẫu | Sự kiện CRM/sales, gói nguồn, mẫu 068 và chủ workspace |
| [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | Báo cáo công việc theo kỳ, nhận xét AI và lịch gửi từng người | Phạm vi task; reports bật; AI 070 cho nhận xét |
| [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | Vận hành workspace, outbox bền vững, công tắc và phục hồi chủ | Chủ workspace, schema/jobs và API scheduler |

### Tài chính, mục tiêu, báo cáo và quản trị

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | Quản lý Thu - Chi & Tổng hợp Sổ quỹ Dòng tiền (`Finance`) | Nguồn dịch vụ/bán lẻ riêng; quyền tài chính/báo cáo |
| [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | Thiết lập Mục tiêu Kinh doanh & Mô phỏng Kịch bản Tăng trưởng | Giả định đầu vào; không bắt buộc có doanh thu thực |
| [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | Báo cáo Tổng quan Điều hành (BI Dashboard), AI Report & Nhật ký Kiểm toán | Quyền báo cáo từng nguồn; có thể dữ liệu trống |
| [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | Quản trị Siêu cấp Toàn sàn (`Platform Admin`): Tenant, Billing, Credit Costs & Jobs | Tài khoản platform SUPER_ADMIN |

### Điểm vào công khai và chính sách

| Flow | Nội dung | Điều kiện chính |
| --- | --- | --- |
| [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | Trang giới thiệu, chính sách, Meta thu hồi quyền và xóa dữ liệu | Web/API; cấu hình chữ ký cho callback Meta |

## Các nhánh cần phân biệt khi review

| Phạm vi | Trạng thái theo source |
| --- | --- |
| Dịch vụ/phòng/giường/thiết bị | Có model và dùng khi đặt lịch; chưa tìm thấy CRUD độc lập. FLOW-019. |
| Nhắc lịch thủ công và scanner 24h/2h | Có nhánh ghi log simulated; không đồng nghĩa gửi provider. FLOW-032. |
| Campaign legacy | Worker tăng tiến trình/sentCount, chưa gọi provider gửi trong processCampaignSend. FLOW-076. |
| Finance và Sales | Dashboard dịch vụ và báo cáo bán lẻ dùng nguồn/phép tính riêng. FLOW-059. |
| Affiliate | Nguồn là PaymentOrder billing đủ điều kiện; không mặc định đơn POS tạo hoa hồng. FLOW-052. |
| Work AI assist và plan | Assist trả gợi ý; plan cần confirm bản nháp mới enqueue tạo task. FLOW-070/071. |
| Work report | Snapshot/facts theo ACL người nhận; thông báo trong app, không phải email gửi ngoài. FLOW-074. |
| Work scheduler và queue chung | Scheduler work ở API dùng durable outbox; BullMQ worker là luồng vận hành khác. FLOW-075. |
| Trang QA | lp-template-shot render mẫu; lp-agency-pilot có điều kiện development/env. FLOW-023/024. |
| Website ngoài WordPress | Shopify/Haravan/Webcake/Wix/Webflow/Sapo/khác hiện lưu URL, chưa có connector đăng tự động. FLOW-079. |
| Content SEO và social | Project/job/schema/provider SEO riêng; không coi Content SEO là alias FLOW-038. FLOW-078–084. |
| Topical map | JSON trong SeoAiKnowledgeDocument, sourceType topical_map; không có bảng map riêng. FLOW-084. |
| Scheduler SEO | Timer ở API mỗi 30 giây, khác BullMQ Auto Post. Cần test restart/multi-instance trước cam kết exactly-once. FLOW-082. |
| Ads Studio | Rủi ro độc lập coverage; apply đổi input cần check lại, handoff chỉ chuyển nháp. FLOW-085/086. |

## Kiểm tra lại độ phủ tài liệu

```powershell
python review-code/Flow/tools/sync-coverage.py --check
```

Sau khi đọc và phân loại thay đổi code, cập nhật ánh xạ trong script nếu cần rồi chạy `--write` và `--check`. Script kiểm tra route/API, mã Flow liên tục, các mục 1–8 và liên kết local. Nó không suy luận logic trong service, không thực thi quyền hay chứng minh provider hoạt động.

Không chạy lại generator lịch sử `scripts/split-flows.cjs` hoặc `scripts/generate-accurate-flows.cjs` để cập nhật danh mục này: chúng còn cấu trúc 58/62 Flow cũ và có thể ghi đè tài liệu mới. Dùng công cụ coverage và Test-Design hiện hành; các lệnh kiểm tra được gom trong Test Lab suite `flows-content-design-review`.
