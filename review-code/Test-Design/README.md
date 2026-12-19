# Test design cho 86 Flow AiBeego

> Thiết kế ngày **17/12/2026**, đối chiếu bộ Flow/source hiện tại. Đây là thiết kế, chưa triển khai/chạy test ứng dụng.

Bộ tài liệu có **533 case nghiệp vụ độc lập**, **84 case contract API tham số hóa**, **100 bước E2E trong 16 scenario**, tổng **717 mã case**. Contract datasets truy vết 1089 khai báo HTTP; nhiều Flow có thể cùng tham chiếu một operation.

Điểm quan trọng: **phụ thuộc nghiệp vụ không phải phụ thuộc thứ tự chạy**. Case độc lập tự tạo fixture. Chỉ các bước nối tiếp trong cùng E2E scenario có requiresPass; khi bước trước lỗi, bước sau BLOCKED thay vì thất bại dây chuyền. Nếu case chạy độc lập mà sản phẩm vẫn sai, case đó vẫn FAILED; không che hồi quy bằng trạng thái BLOCKED.

## Tài liệu sử dụng

- [Quy tắc thực thi/isolation/trạng thái](./EXECUTION-POLICY.md).
- [Fixture và dữ liệu tiền điều kiện](./FIXTURES.md).
- [Ma trận từng case phụ thuộc case nào](./DEPENDENCIES.md).
- [Scenario E2E, sơ đồ và hard dependencies](./SCENARIOS.md).
- [Flow thực hiện test và tra cứu 86 Flow](../Flow/TEST-CASE-FLOWS.md).
- [Rà soát và tối ưu Landing Page ngày 17/12/2026](./REVIEW-2026-12-17.md).
- [Rà soát và tối ưu ngày 16/12/2026 (Prompt 6–13, Admin Gifts, Báo cáo)](./REVIEW-2026-12-16.md).
- [Bổ sung Content SEO / Content Ads ngày 12/12/2026](./REVIEW-2026-12-12.md).
- [Kỹ thuật thiết kế, bảng quyết định và dữ liệu biên](./DESIGN-MATRICES.md).
- [Rà soát các khoảng thiếu ngày 10/12/2026](./REVIEW-2026-12-10.md).
- [Mẫu ghi kết quả một lượt chạy](./TEST-RUN-TEMPLATE.md).
- [Traceability API → case/dataset](./API-TRACEABILITY.md).
- [Manifest cho automation adapter](./manifest.json).
- [Ví dụ lỗi và cô lập](./FAILURE-ISOLATION.md).
- [Kết quả kiểm tra bộ thiết kế](./VALIDATION.md).
- [Bộ Flow nguồn](../Flow/README.md).

## Danh sách test design từng Flow

| Flow | Nội dung | Case độc lập (gồm contract nếu có) | Bước E2E liên quan |
| --- | --- | --- | --- |
| [FLOW-001](./flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | Khởi động Hạ tầng Docker, Cấu hình Môi trường & Microservices | 8 | 0 |
| [FLOW-002](./flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md) | Migration Database Schema & Seed Dữ liệu Hệ thống Gốc | 6 | 0 |
| [FLOW-003](./flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) | Đăng ký Tài khoản Mới & Xác thực Email OTP | 8 | 2 |
| [FLOW-004](./flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | Đăng nhập Hệ thống, Google OAuth & Cơ chế Refresh Token Rotation | 6 | 1 |
| [FLOW-005](./flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | Quên Mật khẩu, Xác minh Email & Đặt lại Mật khẩu | 7 | 0 |
| [FLOW-006](./flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | Quản lý Hồ sơ Cá nhân, Ngôn ngữ UI & Kiểm soát Phiên Đăng nhập | 7 | 1 |
| [FLOW-007](./flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | Thiết lập Tổ chức & Hồ sơ Thương hiệu Doanh nghiệp | 7 | 0 |
| [FLOW-008](./flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | Quản lý Chi nhánh & Cơ sở Kinh doanh (Branches) | 6 | 0 |
| [FLOW-009](./flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) | Phân quyền RBAC & Bảo vệ Tài nguyên Hệ thống | 6 | 0 |
| [FLOW-010](./flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | Kích hoạt Dùng thử, Đăng ký Gói cước & Kiểm soát Hạn ngạch (Subscription) | 7 | 2 |
| [FLOW-011](./flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | Ví Credit AI: Nạp Credit & Cơ chế Giữ chỗ / Khấu trừ (Reserve-Commit-Release) | 8 | 1 |
| [FLOW-012](./flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | Thanh toán VietQR Động & Tự động Đối soát Webhook SePAY | 7 | 3 |
| [FLOW-013](./flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | Kết nối Meta Fanpage, Facebook OAuth & Webhook Tin nhắn | 6 | 0 |
| [FLOW-014](./flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | Kết nối Tài khoản Quảng cáo Meta Ads & Google Ads | 6 | 0 |
| [FLOW-015](./flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | Kết nối Zalo Official Account (OA / ZNS / ZBS) & Chính sách Nhắn tin | 8 | 2 |
| [FLOW-016](./flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | Cấu hình Tên miền Gửi Email (SPF/DKIM/DMARC) & Webhook Chuyển phát | 7 | 2 |
| [FLOW-017](./flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md) | Quản lý Danh mục & Sản phẩm Bán lẻ (SKU, Barcode, Giá vốn & Giá bán) | 6 | 1 |
| [FLOW-018](./flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | Nhập Sản phẩm Hàng loạt từ Excel & Đồng bộ Cửa hàng WooCommerce | 6 | 0 |
| [FLOW-019](./flows/TD-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md) | Quản lý Dịch vụ Spa, Phòng, Giường & Thiết bị (Services & Facilities) | 6 | 0 |
| [FLOW-020](./flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | Quản lý Nhà cung cấp & Đơn Đặt Mua Hàng (Suppliers & Purchase Orders) | 7 | 1 |
| [FLOW-021](./flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | Nhập Kho Theo Lô/HSD (FEFO), Xuất/Điều chỉnh & Cảnh báo Tồn kho | 7 | 2 |
| [FLOW-022](./flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | Kiểm kê Kho (Stocktake) & Đối soát Sai lệch Tồn kho (Reconcile) | 6 | 2 |
| [FLOW-023](./flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | Khởi tạo Landing Page: Template Packs, AI Generator, Crawl URL & Page Doctor | 17 | 3 |
| [FLOW-024](./flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | Chỉnh sửa Visual Builder: Free-Drag Frame, Row Move, Color Picker & LP Chatbot | 10 | 2 |
| [FLOW-025](./flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | Xây dựng Phễu Chuyển đổi Đa bước & Luật Chấm điểm (Funnel Builder) | 7 | 0 |
| [FLOW-026](./flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | Xuất bản Landing Page: Subdomain Nền tảng, Tên miền Riêng SSL & Public Cache | 10 | 4 |
| [FLOW-027](./flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | Khách Truy cập Công khai, Tương tác Chatbot LP & Gửi Form Thu Lead | 9 | 1 |
| [FLOW-028](./flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | Tiếp nhận Lead, Khử trùng lặp & Hợp nhất Định danh Khách hàng 360 | 8 | 1 |
| [FLOW-029](./flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | Phân bổ Lead Tự động (Assignment Rules) & Cơ chế Nhận Lead (Claim) | 6 | 0 |
| [FLOW-030](./flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | Quản lý Pipeline Kanban, Chấm điểm, Chăm sóc & Chuyển đổi Khách hàng | 7 | 1 |
| [FLOW-031](./flows/TD-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | Đặt Lịch Hẹn Dịch vụ Spa & Kiểm tra Xung đột Phòng/Giường/Kỹ thuật viên | 7 | 0 |
| [FLOW-032](./flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | Xác nhận, Dời lịch, Nhắc lịch Tự động & Hoàn tất Dịch vụ | 6 | 0 |
| [FLOW-033](./flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | Tạo Đơn hàng Dịch vụ Spa & Thu tiền tại Quầy (Service Orders) | 7 | 0 |
| [FLOW-034](./flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | Tạo Đơn hàng Bán lẻ POS/Online với Chiết khấu Dòng & Chiết khấu Đơn | 7 | 1 |
| [FLOW-035](./flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | Xử lý Thanh toán Đơn Bán lẻ & Hoàn tiền Trực tiếp | 8 | 1 |
| [FLOW-036](./flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | Xác nhận Trạng thái, Xuất kho Giao hàng & Trừ tồn FEFO (`Export`) | 6 | 1 |
| [FLOW-037](./flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | Đổi Trả Hàng, Phân bổ Hoàn trả Doanh thu (`AllocationSnapshot`) & Nhập lại Kho | 7 | 1 |
| [FLOW-038](./flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | Sáng tạo Nội dung AI, Giọng văn Cá nhân & Kiểm duyệt Chính sách Facebook | 10 | 0 |
| [FLOW-039](./flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | Quay Video với Teleprompter & Bóc băng Giọng nói AI (Video Transcription) | 6 | 0 |
| [FLOW-040](./flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | Lên lịch & Tự động Đăng bài lên Meta Fanpage (`Auto-Post`) | 7 | 0 |
| [FLOW-041](./flows/TD-041-quan-ly-quang-cao-ai.md) | Quản lý Quảng cáo AI (AI Ads Manager, Google Campaign Builder & Ads Actions) | 6 | 1 |
| [FLOW-042](./flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | Chiến dịch Marketing Autopilot Tự động Có Bảo vệ Ngân sách (Missions & Guardrails) | 9 | 0 |
| [FLOW-043](./flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | Đo lường Nguồn gốc Chuyển đổi (`Attribution`) & Bắn ngược `Offline Conversion CAPI` | 8 | 0 |
| [FLOW-044](./flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | Quản lý Danh bạ, Phân khúc, Mẫu thư & Chiến dịch Email Marketing | 9 | 4 |
| [FLOW-045](./flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | Kịch bản Automation Workflow & Chuỗi Email Chăm sóc Tự động | 8 | 0 |
| [FLOW-046](./flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | Chiến dịch Tin nhắn Zalo ZNS/ZBS & Messaging Broadcast Đa kênh | 8 | 4 |
| [FLOW-047](./flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | Xây dựng Cơ sở Tri thức Doanh nghiệp RAG (Multi-source Ingest & Embedding) | 7 | 2 |
| [FLOW-048](./flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | Cấu hình Chatbot CSKH Đa kênh & Tích hợp Fanpage / Zalo OA / Website | 6 | 1 |
| [FLOW-049](./flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | Vận hành Hộp thư Hợp nhất, Tự động Trả lời RAG & Bàn giao Tư vấn viên (Human Handoff) | 7 | 2 |
| [FLOW-050](./flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | Trợ lý Điều hành AI Nội bộ với Tool-Calling & Xác nhận Hành động | 7 | 2 |
| [FLOW-051](./flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | Đăng ký Đối tác Affiliate, Cấu hình Hoa hồng & Cấp Link Giới thiệu | 6 | 1 |
| [FLOW-052](./flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | Theo dõi Click/Referral, Tính Hoa hồng & Kiểm duyệt Gian lận | 7 | 1 |
| [FLOW-053](./flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | Cấu hình Tài khoản Nhận tiền, Yêu cầu Rút & Chi trả Hoa hồng | 6 | 2 |
| [FLOW-054](./flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | Quản lý Nhân sự, Phòng ban, Hợp đồng, Hồ sơ & Cấp tài khoản Hệ thống | 6 | 1 |
| [FLOW-055](./flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | Chính sách Ca làm việc (`WorkShiftPolicy`) & Lịch Phân ca (`ShiftAssignment`) | 6 | 1 |
| [FLOW-056](./flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | Chấm công QR Động, Quản lý Nghỉ phép/Tăng ca & Chốt Bảng công Tháng | 8 | 4 |
| [FLOW-057](./flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | Khởi tạo Dự án, Bảng Kanban, Giao việc & Hiển thị Thành viên (`WorkProject` / `WorkTask`) | 7 | 1 |
| [FLOW-058](./flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | Thực thi Checklist Giao riêng Theo Hạng mục, Log Thời gian & Duyệt Hoàn thành Task | 8 | 1 |
| [FLOW-059](./flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | Quản lý Thu - Chi & Tổng hợp Sổ quỹ Dòng tiền (`Finance`) | 8 | 0 |
| [FLOW-060](./flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | Thiết lập Mục tiêu Kinh doanh & Mô phỏng Kịch bản Tăng trưởng | 6 | 0 |
| [FLOW-061](./flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | Báo cáo Tổng quan Điều hành (BI Dashboard), AI Report & Nhật ký Kiểm toán | 7 | 0 |
| [FLOW-062](./flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | Quản trị Siêu cấp Toàn sàn (`Platform Admin`): Tenant, Billing, Credit Costs & Jobs | 8 | 0 |
| [FLOW-063](./flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | Giới hạn phiên đăng nhập và chọn thiết bị cần đăng xuất | 7 | 1 |
| [FLOW-064](./flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md) | Workspace công việc, lời mời, thành viên và tài khoản WORK_ONLY | 8 | 2 |
| [FLOW-065](./flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | Quyền task/dự án, người phụ trách chính, người duyệt và chuyển chủ | 8 | 1 |
| [FLOW-066](./flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | Việc của tôi, lịch, dashboard và hộp thư nhiều workspace | 7 | 2 |
| [FLOW-067](./flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | Tiếp nhận, vướng mắc, phụ thuộc và nghiệm thu công việc | 9 | 4 |
| [FLOW-068](./flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | Mẫu công việc, lịch lặp và sinh task chống trùng | 7 | 1 |
| [FLOW-069](./flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | Quy tắc tự động hóa công việc, dry-run và nhật ký áp dụng | 7 | 0 |
| [FLOW-070](./flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | AI hỗ trợ task, chính sách người dùng và ngân sách credit | 8 | 1 |
| [FLOW-071](./flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | Kế hoạch AI: sửa bản nháp, xác nhận và tạo chuỗi task | 8 | 3 |
| [FLOW-072](./flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | Gợi ý và tự phân công theo kỹ năng, tải việc, lịch sẵn sàng | 7 | 0 |
| [FLOW-073](./flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | Sự kiện CRM/bán hàng tạo công việc từ mẫu | 7 | 2 |
| [FLOW-074](./flows/TD-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | Báo cáo công việc theo kỳ, nhận xét AI và lịch gửi từng người | 7 | 1 |
| [FLOW-075](./flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | Vận hành workspace, outbox bền vững, công tắc và phục hồi chủ | 9 | 3 |
| [FLOW-076](./flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | Nguồn lead, thống kê quảng cáo thủ công và Campaign legacy | 6 | 0 |
| [FLOW-077](./flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | Trang giới thiệu, chính sách, Meta thu hồi quyền và xóa dữ liệu | 6 | 0 |
| [FLOW-078](./flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | Cấu hình Content SEO: khóa API, nhà cung cấp AI và tùy chọn | 6 | 1 |
| [FLOW-079](./flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | Website đa nền tảng, ghép nối plugin và xuất bản WordPress | 7 | 2 |
| [FLOW-080](./flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md) | Content SEO viết bài đơn, theo dõi job và lưu dự án | 6 | 1 |
| [FLOW-081](./flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md) | Chấm SEO, tự sửa bài, internal link và hình ảnh | 6 | 1 |
| [FLOW-082](./flows/TD-082-content-seo-hang-loat-import-lich-dang.md) | Content SEO hàng loạt: nhập từ khóa, viết bài và lịch đăng | 6 | 0 |
| [FLOW-083](./flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md) | Content Auto Update: snapshot, sửa bài, xuất bản và khôi phục | 6 | 2 |
| [FLOW-084](./flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md) | Knowledge, topical map và thư viện Writing Skills cho Content SEO | 6 | 1 |
| [FLOW-085](./flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md) | Content Ads Studio: kiểm tra văn bản, hình ảnh và video | 6 | 4 |
| [FLOW-086](./flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | Content Ads Studio: sửa bằng AI, tối ưu nội dung và chuyển bản nháp | 6 | 3 |

## Kiểm tra và chọn regression

```powershell
python review-code/Test-Design/tools/design.py check
python review-code/Test-Design/tools/design.py plan --changed apps/api/src/work-management/work-access.ts
python review-code/Test-Design/tools/design.py plan --flow FLOW-011
python review-code/Test-Design/tools/design.py simulate --failed TC-003-001 TC-E04-001
python review-code/Test-Design/tools/test_design.py
```

Các lệnh trên chỉ kiểm tra thiết kế/chọn case/mô phỏng trạng thái, **không gọi web app, database hoặc provider**. READY là có thể chạy, không phải PASSED. Mô phỏng fixture-error là outage fixture giả định toàn loại; lỗi fixture local cần gắn đúng instance/context.

Sửa nguồn thiết kế trong `tools/catalog.py`, `tools/supplements.py`, `tools/fixtures.py` hoặc quy tắc generator, đọc lại tác động rồi chạy `design.py build` và `design.py check`. Không đánh lại ID case cũ. Thêm case bằng ID mới; nếu xóa/đổi ID phải cập nhật mọi dependency/adapter.

## Điều kiện hoàn tất automation sau thiết kế

Hiện toàn bộ case giữ DESIGNED/NOT_IMPLEMENTED; không nhận trạng thái các script cũ làm kết quả mới. Adapter cần payload/oracle và fixture factory đúng mỗi endpoint; runner cần report BLOCKED/root cause, cleanup và namespace theo hợp đồng. Thiết kế API contract là checklist tham số hóa; số dataset không được dùng để tuyên bố đã đạt functional/branch coverage. Impact map chọn bảo thủ theo module và logical dependency, không phải call graph hoàn chỉnh; file không nhận diện sẽ chọn toàn bộ regression.
