# Đối chiếu mã nguồn với Flow

> Mốc rà soát: 16/12/2026. Tạo bằng `python review-code/Flow/tools/sync-coverage.py --write`.

Kiểm kê tĩnh: **86 Flow**, **91 màn hình**, **1 Next API route**, **82 file controller**, **1089 khai báo HTTP**.

Mỗi đường dẫn được gắn Flow phụ trách và vị trí code. Đây là độ phủ danh mục source; không chứng minh tất cả nhánh đã chạy đúng hoặc đã triển khai trên máy chủ. API NestJS có tiền tố `/api/v1`; trang QA, alias và callback vẫn được liệt kê.

## Màn hình và Next API route

| Route | Flow | Source |
| --- | --- | --- |
| `/admin/affiliate` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/affiliate/page.tsx](../../apps/web/src/app/%28app%29/admin/affiliate/page.tsx) |
| `/admin/audit` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/audit/page.tsx](../../apps/web/src/app/%28app%29/admin/audit/page.tsx) |
| `/admin/billing` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/billing/page.tsx](../../apps/web/src/app/%28app%29/admin/billing/page.tsx) |
| `/admin/credit-costs` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/credit-costs/page.tsx](../../apps/web/src/app/%28app%29/admin/credit-costs/page.tsx) |
| `/admin/credits` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/credits/page.tsx](../../apps/web/src/app/%28app%29/admin/credits/page.tsx) |
| `/admin/integrations` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/integrations/page.tsx](../../apps/web/src/app/%28app%29/admin/integrations/page.tsx) |
| `/admin/jobs` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/jobs/page.tsx](../../apps/web/src/app/%28app%29/admin/jobs/page.tsx) |
| `/admin/organizations` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/organizations/page.tsx](../../apps/web/src/app/%28app%29/admin/organizations/page.tsx) |
| `/admin` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/page.tsx](../../apps/web/src/app/%28app%29/admin/page.tsx) |
| `/admin/subscriptions` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/subscriptions/page.tsx](../../apps/web/src/app/%28app%29/admin/subscriptions/page.tsx) |
| `/admin/usage` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/usage/page.tsx](../../apps/web/src/app/%28app%29/admin/usage/page.tsx) |
| `/admin/users/[id]` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/users/[id]/page.tsx](../../apps/web/src/app/%28app%29/admin/users/%5Bid%5D/page.tsx) |
| `/admin/users` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/web/src/app/(app)/admin/users/page.tsx](../../apps/web/src/app/%28app%29/admin/users/page.tsx) |
| `/ads` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md), [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md), [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/web/src/app/(app)/ads/page.tsx](../../apps/web/src/app/%28app%29/ads/page.tsx) |
| `/advertising` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md), [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md), [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/web/src/app/(app)/advertising/page.tsx](../../apps/web/src/app/%28app%29/advertising/page.tsx) |
| `/affiliate` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md), [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md), [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/web/src/app/(app)/affiliate/page.tsx](../../apps/web/src/app/%28app%29/affiliate/page.tsx) |
| `/ai` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/web/src/app/(app)/ai/page.tsx](../../apps/web/src/app/%28app%29/ai/page.tsx) |
| `/appointments` | [FLOW-019](./FLOW-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md), [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md), [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [apps/web/src/app/(app)/appointments/page.tsx](../../apps/web/src/app/%28app%29/appointments/page.tsx) |
| `/attribution` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/web/src/app/(app)/attribution/page.tsx](../../apps/web/src/app/%28app%29/attribution/page.tsx) |
| `/auto-post` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md), [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/web/src/app/(app)/auto-post/page.tsx](../../apps/web/src/app/%28app%29/auto-post/page.tsx) |
| `/automation` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/web/src/app/(app)/automation/page.tsx](../../apps/web/src/app/%28app%29/automation/page.tsx) |
| `/business-goals` | [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [apps/web/src/app/(app)/business-goals/page.tsx](../../apps/web/src/app/%28app%29/business-goals/page.tsx) |
| `/chatbot-cskh` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md), [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/web/src/app/(app)/chatbot-cskh/page.tsx](../../apps/web/src/app/%28app%29/chatbot-cskh/page.tsx) |
| `/content` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md), [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md), [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md), [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/web/src/app/(app)/content/page.tsx](../../apps/web/src/app/%28app%29/content/page.tsx) |
| `/content-marketing` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md), [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md), [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md), [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/web/src/app/(app)/content-marketing/page.tsx](../../apps/web/src/app/%28app%29/content-marketing/page.tsx) |
| `/content-seo` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md), [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md), [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/web/src/app/(app)/content-seo/page.tsx](../../apps/web/src/app/%28app%29/content-seo/page.tsx) |
| `/credits` | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [apps/web/src/app/(app)/credits/page.tsx](../../apps/web/src/app/%28app%29/credits/page.tsx) |
| `/crm` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/web/src/app/(app)/crm/page.tsx](../../apps/web/src/app/%28app%29/crm/page.tsx) |
| `/customers/[id]` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/web/src/app/(app)/customers/[id]/page.tsx](../../apps/web/src/app/%28app%29/customers/%5Bid%5D/page.tsx) |
| `/customers` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/web/src/app/(app)/customers/page.tsx](../../apps/web/src/app/%28app%29/customers/page.tsx) |
| `/email-marketing` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md), [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/web/src/app/(app)/email-marketing/page.tsx](../../apps/web/src/app/%28app%29/email-marketing/page.tsx) |
| `/employees` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/web/src/app/(app)/employees/page.tsx](../../apps/web/src/app/%28app%29/employees/page.tsx) |
| `/finance` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md), [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/web/src/app/(app)/finance/page.tsx](../../apps/web/src/app/%28app%29/finance/page.tsx) |
| `/finance-billing` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md), [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [apps/web/src/app/(app)/finance-billing/page.tsx](../../apps/web/src/app/%28app%29/finance-billing/page.tsx) |
| `/funnel` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/web/src/app/(app)/funnel/page.tsx](../../apps/web/src/app/%28app%29/funnel/page.tsx) |
| `/funnel/preview/[id]` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/web/src/app/(app)/funnel/preview/[id]/page.tsx](../../apps/web/src/app/%28app%29/funnel/preview/%5Bid%5D/page.tsx) |
| `/hrm/attendance` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/web/src/app/(app)/hrm/attendance/page.tsx](../../apps/web/src/app/%28app%29/hrm/attendance/page.tsx) |
| `/hrm/employees/[id]` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/web/src/app/(app)/hrm/employees/[id]/page.tsx](../../apps/web/src/app/%28app%29/hrm/employees/%5Bid%5D/page.tsx) |
| `/hrm/employees` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/web/src/app/(app)/hrm/employees/page.tsx](../../apps/web/src/app/%28app%29/hrm/employees/page.tsx) |
| `/hrm/leave` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/web/src/app/(app)/hrm/leave/page.tsx](../../apps/web/src/app/%28app%29/hrm/leave/page.tsx) |
| `/hrm` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md), [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/web/src/app/(app)/hrm/page.tsx](../../apps/web/src/app/%28app%29/hrm/page.tsx) |
| `/hrm/shifts` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/web/src/app/(app)/hrm/shifts/page.tsx](../../apps/web/src/app/%28app%29/hrm/shifts/page.tsx) |
| `/knowledge-base` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/web/src/app/(app)/knowledge-base/page.tsx](../../apps/web/src/app/%28app%29/knowledge-base/page.tsx) |
| `/landing-pages/analytics` | [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/web/src/app/(app)/landing-pages/analytics/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/analytics/page.tsx) |
| `/landing-pages/builder/[id]` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/web/src/app/(app)/landing-pages/builder/[id]/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/builder/%5Bid%5D/page.tsx) |
| `/landing-pages/create` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/web/src/app/(app)/landing-pages/create/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/create/page.tsx) |
| `/landing-pages/domain` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/web/src/app/(app)/landing-pages/domain/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/domain/page.tsx) |
| `/landing-pages/manage-templates` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/web/src/app/(app)/landing-pages/manage-templates/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/manage-templates/page.tsx) |
| `/landing-pages` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/web/src/app/(app)/landing-pages/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/page.tsx) |
| `/landing-pages/pages` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/web/src/app/(app)/landing-pages/pages/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/pages/page.tsx) |
| `/landing-pages/templates` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/web/src/app/(app)/landing-pages/templates/page.tsx](../../apps/web/src/app/%28app%29/landing-pages/templates/page.tsx) |
| `/leads` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/web/src/app/(app)/leads/page.tsx](../../apps/web/src/app/%28app%29/leads/page.tsx) |
| `/marketing-autopilot` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/web/src/app/(app)/marketing-autopilot/page.tsx](../../apps/web/src/app/%28app%29/marketing-autopilot/page.tsx) |
| `/messages` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md), [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/web/src/app/(app)/messages/page.tsx](../../apps/web/src/app/%28app%29/messages/page.tsx) |
| `/messaging` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md), [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/web/src/app/(app)/messaging/page.tsx](../../apps/web/src/app/%28app%29/messaging/page.tsx) |
| `/overview` | [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/web/src/app/(app)/overview/page.tsx](../../apps/web/src/app/%28app%29/overview/page.tsx) |
| `/pricing` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md), [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [apps/web/src/app/(app)/pricing/page.tsx](../../apps/web/src/app/%28app%29/pricing/page.tsx) |
| `/reports` | [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/web/src/app/(app)/reports/page.tsx](../../apps/web/src/app/%28app%29/reports/page.tsx) |
| `/sales/inventory` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md), [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/web/src/app/(app)/sales/inventory/page.tsx](../../apps/web/src/app/%28app%29/sales/inventory/page.tsx) |
| `/sales/orders` | [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md), [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md), [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md), [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [apps/web/src/app/(app)/sales/orders/page.tsx](../../apps/web/src/app/%28app%29/sales/orders/page.tsx) |
| `/sales` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md), [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md), [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md), [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md), [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md), [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md), [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md), [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md), [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md), [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/web/src/app/(app)/sales/page.tsx](../../apps/web/src/app/%28app%29/sales/page.tsx) |
| `/sales/products` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md), [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/web/src/app/(app)/sales/products/page.tsx](../../apps/web/src/app/%28app%29/sales/products/page.tsx) |
| `/sales/purchases` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [apps/web/src/app/(app)/sales/purchases/page.tsx](../../apps/web/src/app/%28app%29/sales/purchases/page.tsx) |
| `/sales/reports` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/web/src/app/(app)/sales/reports/page.tsx](../../apps/web/src/app/%28app%29/sales/reports/page.tsx) |
| `/sales/stock-movements` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md), [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | [apps/web/src/app/(app)/sales/stock-movements/page.tsx](../../apps/web/src/app/%28app%29/sales/stock-movements/page.tsx) |
| `/sales/stocktake` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/web/src/app/(app)/sales/stocktake/page.tsx](../../apps/web/src/app/%28app%29/sales/stocktake/page.tsx) |
| `/settings` | [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md), [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md), [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md), [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md), [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md), [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/web/src/app/(app)/settings/page.tsx](../../apps/web/src/app/%28app%29/settings/page.tsx) |
| `/teleprompter` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/web/src/app/(app)/teleprompter/page.tsx](../../apps/web/src/app/%28app%29/teleprompter/page.tsx) |
| `/work-management/calendar` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/web/src/app/(app)/work-management/calendar/page.tsx](../../apps/web/src/app/%28app%29/work-management/calendar/page.tsx) |
| `/work-management/dashboard` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md), [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/web/src/app/(app)/work-management/dashboard/page.tsx](../../apps/web/src/app/%28app%29/work-management/dashboard/page.tsx) |
| `/work-management/my` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/web/src/app/(app)/work-management/my/page.tsx](../../apps/web/src/app/%28app%29/work-management/my/page.tsx) |
| `/work-management` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md), [FLOW-065](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md), [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md), [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md), [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md), [FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md), [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md), [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md), [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md), [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/web/src/app/(app)/work-management/page.tsx](../../apps/web/src/app/%28app%29/work-management/page.tsx) |
| `/zalo-marketing` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/web/src/app/(app)/zalo-marketing/page.tsx](../../apps/web/src/app/%28app%29/zalo-marketing/page.tsx) |
| `/login` | [FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md), [FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | [apps/web/src/app/(auth)/login/page.tsx](../../apps/web/src/app/%28auth%29/login/page.tsx) |
| `/register` | [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md), [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/web/src/app/(auth)/register/page.tsx](../../apps/web/src/app/%28auth%29/register/page.tsx) |
| `/data-deletion` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/data-deletion/page.tsx](../../apps/web/src/app/data-deletion/page.tsx) |
| `/email-unsubscribe` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/web/src/app/email-unsubscribe/page.tsx](../../apps/web/src/app/email-unsubscribe/page.tsx) |
| `/f/[id]` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md), [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/web/src/app/f/[id]/page.tsx](../../apps/web/src/app/f/%5Bid%5D/page.tsx) |
| `/facebook/data-deletion` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/facebook/data-deletion/page.tsx](../../apps/web/src/app/facebook/data-deletion/page.tsx) |
| `/facebook/data-deletion/status/[code]` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/facebook/data-deletion/status/[code]/page.tsx](../../apps/web/src/app/facebook/data-deletion/status/%5Bcode%5D/page.tsx) |
| `/facebook-integration` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/facebook-integration/page.tsx](../../apps/web/src/app/facebook-integration/page.tsx) |
| `/lp-agency-pilot` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/web/src/app/lp-agency-pilot/page.tsx](../../apps/web/src/app/lp-agency-pilot/page.tsx) |
| `/lp-template-shot/[slug]` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/web/src/app/lp-template-shot/[slug]/page.tsx](../../apps/web/src/app/lp-template-shot/%5Bslug%5D/page.tsx) |
| `/p/[slug]` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md), [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/web/src/app/p/[slug]/page.tsx](../../apps/web/src/app/p/%5Bslug%5D/page.tsx) |
| `/p/preview/[token]` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md), [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/web/src/app/p/preview/[token]/page.tsx](../../apps/web/src/app/p/preview/%5Btoken%5D/page.tsx) |
| `/` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/page.tsx](../../apps/web/src/app/page.tsx) |
| `/payment-policy` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md), [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/payment-policy/page.tsx](../../apps/web/src/app/payment-policy/page.tsx) |
| `/privacy` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/privacy/page.tsx](../../apps/web/src/app/privacy/page.tsx) |
| `/privacy-policy` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/privacy-policy/page.tsx](../../apps/web/src/app/privacy-policy/page.tsx) |
| `/refund-policy` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md), [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/refund-policy/page.tsx](../../apps/web/src/app/refund-policy/page.tsx) |
| `/terms` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [apps/web/src/app/terms/page.tsx](../../apps/web/src/app/terms/page.tsx) |
| `/api/landing-pages/revalidate (POST)` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/web/src/app/api/landing-pages/revalidate/route.ts](../../apps/web/src/app/api/landing-pages/revalidate/route.ts) |

## Tác vụ nền, scheduler và điểm vào dùng chung

Danh mục file xử lý nền không phải cam kết tác vụ nào cũng gửi provider thật; xem lưu ý FLOW-032/076.

| Source | Flow |
| --- | --- |
| [apps/worker/src/processors/ad-url-analyze.ts](../../apps/worker/src/processors/ad-url-analyze.ts) | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) |
| [apps/worker/src/processors/ads-action.ts](../../apps/worker/src/processors/ads-action.ts) | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) |
| [apps/worker/src/processors/ads-auto-sync-scan.ts](../../apps/worker/src/processors/ads-auto-sync-scan.ts) | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) |
| [apps/worker/src/processors/ads-autopilot.ts](../../apps/worker/src/processors/ads-autopilot.ts) | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) |
| [apps/worker/src/processors/ads-campaign-deploy.ts](../../apps/worker/src/processors/ads-campaign-deploy.ts) | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) |
| [apps/worker/src/processors/ads-sync.ts](../../apps/worker/src/processors/ads-sync.ts) | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) |
| [apps/worker/src/processors/affiliate-hold.ts](../../apps/worker/src/processors/affiliate-hold.ts) | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) |
| [apps/worker/src/processors/auto-post.ts](../../apps/worker/src/processors/auto-post.ts) | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) |
| [apps/worker/src/processors/automation-run.ts](../../apps/worker/src/processors/automation-run.ts) | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) |
| [apps/worker/src/processors/customer-360-sync.ts](../../apps/worker/src/processors/customer-360-sync.ts) | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) |
| [apps/worker/src/processors/email-campaign-plan.ts](../../apps/worker/src/processors/email-campaign-plan.ts) | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) |
| [apps/worker/src/processors/email-campaign-scheduled-scan.ts](../../apps/worker/src/processors/email-campaign-scheduled-scan.ts) | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) |
| [apps/worker/src/processors/email-campaign-send.ts](../../apps/worker/src/processors/email-campaign-send.ts) | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) |
| [apps/worker/src/processors/hrm-attendance.ts](../../apps/worker/src/processors/hrm-attendance.ts) | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) |
| [apps/worker/src/processors/jobs.ts](../../apps/worker/src/processors/jobs.ts) | [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md), [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md), [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) |
| [apps/worker/src/processors/marketing-autopilot-mission.ts](../../apps/worker/src/processors/marketing-autopilot-mission.ts) | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) |
| [apps/worker/src/processors/marketing-autopilot-outcome-scan.ts](../../apps/worker/src/processors/marketing-autopilot-outcome-scan.ts) | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) |
| [apps/worker/src/processors/messaging-campaign-dispatch.ts](../../apps/worker/src/processors/messaging-campaign-dispatch.ts) | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) |
| [apps/worker/src/processors/messaging-campaign-plan.ts](../../apps/worker/src/processors/messaging-campaign-plan.ts) | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) |
| [apps/worker/src/processors/messaging-campaign-scheduled-scan.ts](../../apps/worker/src/processors/messaging-campaign-scheduled-scan.ts) | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) |
| [apps/worker/src/processors/messaging-send.ts](../../apps/worker/src/processors/messaging-send.ts) | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) |
| [apps/worker/src/processors/messaging-webhook.ts](../../apps/worker/src/processors/messaging-webhook.ts) | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) |
| [apps/worker/src/processors/offline-conversion.ts](../../apps/worker/src/processors/offline-conversion.ts) | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) |
| [apps/worker/src/processors/rag-source-sync.ts](../../apps/worker/src/processors/rag-source-sync.ts) | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) |
| [apps/worker/src/processors/rag-website-summary.ts](../../apps/worker/src/processors/rag-website-summary.ts) | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) |
| [apps/worker/src/processors/video-transcription.ts](../../apps/worker/src/processors/video-transcription.ts) | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) |
| [apps/worker/src/processors/zalo-oa-token-refresh.ts](../../apps/worker/src/processors/zalo-oa-token-refresh.ts) | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) |
| [apps/worker/src/index.ts](../../apps/worker/src/index.ts) | [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) |
| [apps/worker/src/schedulers/register-jobs.ts](../../apps/worker/src/schedulers/register-jobs.ts) | [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md), [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md), [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md), [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md), [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md), [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md), [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md), [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md), [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) |
| [apps/api/src/work-management/work-scheduler.service.ts](../../apps/api/src/work-management/work-scheduler.service.ts) | [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md), [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md), [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md), [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md), [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) |
| [apps/api/src/work-management/work-outbox.service.ts](../../apps/api/src/work-management/work-outbox.service.ts) | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md), [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md), [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md), [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md), [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md), [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md), [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) |
| [apps/api/src/main.ts](../../apps/api/src/main.ts) | [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md), [FLOW-009](./FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) |
| [apps/api/src/events/events.gateway.ts](../../apps/api/src/events/events.gateway.ts) | [FLOW-009](./FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md), [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md), [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md), [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) |
| [apps/api/src/content-ai/content-ai.service.ts](../../apps/api/src/content-ai/content-ai.service.ts) | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md), [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md), [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) |
| [apps/api/src/content-ai/content-ai-llm.service.ts](../../apps/api/src/content-ai/content-ai-llm.service.ts) | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md), [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md), [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md), [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) |
| [apps/api/src/content-ai/content-ai-knowledge.service.ts](../../apps/api/src/content-ai/content-ai-knowledge.service.ts) | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md), [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) |
| [apps/api/src/content-ai/content-ai-skills.service.ts](../../apps/api/src/content-ai/content-ai-skills.service.ts) | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md), [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) |
| [apps/api/src/content-marketing/content-ads-studio/studio.service.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.service.ts) | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md), [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) |
| [apps/api/src/content-marketing/content-ads-studio/studio.video.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.video.ts) | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) |
| [packages/database/src/customer-identity-contract.ts](../../packages/database/src/customer-identity-contract.ts) | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) |
| [packages/database/src/gift-credit.ts](../../packages/database/src/gift-credit.ts) | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) |
| [packages/database/src/gift-entitlements.ts](../../packages/database/src/gift-entitlements.ts) | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) |
| [packages/database/src/quote-followup-runtime.ts](../../packages/database/src/quote-followup-runtime.ts) | [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) |
| [apps/api/src/platform-admin/admin-gifts.service.ts](../../apps/api/src/platform-admin/admin-gifts.service.ts) | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) |
| [apps/api/src/organizations/workspace-readiness.service.ts](../../apps/api/src/organizations/workspace-readiness.service.ts) | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md), [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) |
| [apps/api/src/organizations/vertical-template-pack.service.ts](../../apps/api/src/organizations/vertical-template-pack.service.ts) | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md), [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) |
| [apps/api/src/customers/customer-classification.service.ts](../../apps/api/src/customers/customer-classification.service.ts) | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) |
| [apps/api/src/automation/quote-followup.service.ts](../../apps/api/src/automation/quote-followup.service.ts) | [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) |
| [apps/api/src/automation/post-purchase-care.service.ts](../../apps/api/src/automation/post-purchase-care.service.ts) | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) |
| [apps/api/src/finance/transaction-events.service.ts](../../apps/api/src/finance/transaction-events.service.ts) | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md), [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) |
| [apps/api/src/finance/reporting-contract.service.ts](../../apps/api/src/finance/reporting-contract.service.ts) | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) |
| [apps/api/src/attribution/source-attribution.service.ts](../../apps/api/src/attribution/source-attribution.service.ts) | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) |
| [apps/api/src/content-marketing/content-context.service.ts](../../apps/api/src/content-marketing/content-context.service.ts) | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) |
| [apps/api/src/content-marketing/content-demand.service.ts](../../apps/api/src/content-marketing/content-demand.service.ts) | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) |
| [apps/api/src/content-marketing/content-publish-tracking.service.ts](../../apps/api/src/content-marketing/content-publish-tracking.service.ts) | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md), [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md), [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) |
| [apps/api/src/marketing-autopilot/marketing-autopilot-autofill.service.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot-autofill.service.ts) | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) |
| [apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts](../../apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts) | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md), [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) |

## ad-performance/facebook-ads/facebook-ads.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/ad-performance/facebook/oauth/start` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L18) |
| `GET /api/v1/ad-performance/facebook/oauth/callback` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L24) |
| `GET /api/v1/ad-performance/facebook/status` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L35) |
| `GET /api/v1/ad-performance/facebook/ad-accounts` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L41) |
| `POST /api/v1/ad-performance/facebook/ad-account` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L47) |
| `POST /api/v1/ad-performance/facebook/sync` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L53) |
| `GET /api/v1/ad-performance/facebook/campaigns` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L59) |
| `GET /api/v1/ad-performance/facebook/sync-logs` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L65) |
| `DELETE /api/v1/ad-performance/facebook/disconnect` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts](../../apps/api/src/ad-performance/facebook-ads/facebook-ads.controller.ts#L71) |

## ad-performance/google-ads/google-ads.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/ad-performance/google/oauth/start` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L20) |
| `GET /api/v1/ad-performance/google/oauth/callback` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L27) |
| `GET /api/v1/ad-performance/google/status` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L38) |
| `GET /api/v1/ad-performance/google/customers` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L45) |
| `GET /api/v1/ad-performance/google/accounts` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L52) |
| `POST /api/v1/ad-performance/google/customer` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L59) |
| `POST /api/v1/ad-performance/google/accounts` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L66) |
| `POST /api/v1/ad-performance/google/sync` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L73) |
| `GET /api/v1/ad-performance/google/sync-jobs/:jobId` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L80) |
| `DELETE /api/v1/ad-performance/google/disconnect` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/ad-performance/google-ads/google-ads.controller.ts](../../apps/api/src/ad-performance/google-ads/google-ads.controller.ts#L87) |

## ads-actions/ads-action.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/ads-actions` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L16) |
| `GET /api/v1/ads-actions/:id` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L26) |
| `POST /api/v1/ads-actions/propose` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L32) |
| `POST /api/v1/ads-actions/:id/submit` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L38) |
| `POST /api/v1/ads-actions/:id/approve` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L44) |
| `POST /api/v1/ads-actions/:id/reject` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ads-actions/ads-action.controller.ts](../../apps/api/src/ads-actions/ads-action.controller.ts#L54) |

## affiliate/affiliate-admin.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/admin/affiliate/overview` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L23) |
| `GET /api/v1/admin/affiliate/partners` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L28) |
| `PATCH /api/v1/admin/affiliate/partners/:id/status` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L33) |
| `PATCH /api/v1/admin/affiliate/partners/:id/rate` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L43) |
| `GET /api/v1/admin/affiliate/referrals` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L53) |
| `GET /api/v1/admin/affiliate/commissions` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L58) |
| `POST /api/v1/admin/affiliate/commissions/:id/approve` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L63) |
| `POST /api/v1/admin/affiliate/commissions/:id/reverse` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L73) |
| `GET /api/v1/admin/affiliate/payouts` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L83) |
| `POST /api/v1/admin/affiliate/payouts/:id/approve` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L88) |
| `POST /api/v1/admin/affiliate/payouts/:id/reject` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L98) |
| `POST /api/v1/admin/affiliate/payouts/:id/mark-paid` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L108) |
| `GET /api/v1/admin/affiliate/fraud` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L118) |
| `GET /api/v1/admin/affiliate/settings` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L123) |
| `PATCH /api/v1/admin/affiliate/settings` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L128) |
| `GET /api/v1/admin/affiliate/audit-logs` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate-admin.controller.ts](../../apps/api/src/affiliate/affiliate-admin.controller.ts#L137) |

## affiliate/affiliate.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/affiliate/track` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L16) |
| `GET /api/v1/affiliate/me` | [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L24) |
| `GET /api/v1/affiliate/referrals` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L30) |
| `GET /api/v1/affiliate/commissions` | [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L44) |
| `POST /api/v1/affiliate/payout-method` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L60) |
| `POST /api/v1/affiliate/payouts` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L66) |
| `GET /api/v1/affiliate/payouts` | [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [apps/api/src/affiliate/affiliate.controller.ts](../../apps/api/src/affiliate/affiliate.controller.ts#L72) |

## ai-ads-manager/ai-ads-manager.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/ai-ads-manager/dashboard` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L61) |
| `GET /api/v1/ai-ads-manager/connections` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L67) |
| `GET /api/v1/ai-ads-manager/meta/oauth/start` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L73) |
| `GET /api/v1/ai-ads-manager/google/oauth/start` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L79) |
| `GET /api/v1/ai-ads-manager/google/customers` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L85) |
| `POST /api/v1/ai-ads-manager/google/customer` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L91) |
| `GET /api/v1/ai-ads-manager/google/accounts` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L101) |
| `POST /api/v1/ai-ads-manager/google/accounts` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L107) |
| `POST /api/v1/ai-ads-manager/google/sync` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L113) |
| `POST /api/v1/ai-ads-manager/connections/google` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L120) |
| `POST /api/v1/ai-ads-manager/connections/gmail` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L126) |
| `DELETE /api/v1/ai-ads-manager/connections/:provider` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L132) |
| `POST /api/v1/ai-ads-manager/sync` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L138) |
| `GET /api/v1/ai-ads-manager/sync-jobs` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L144) |
| `GET /api/v1/ai-ads-manager/sync-jobs/:jobId` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L150) |
| `GET /api/v1/ai-ads-manager/campaigns` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L156) |
| `GET /api/v1/ai-ads-manager/settings` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L166) |
| `PATCH /api/v1/ai-ads-manager/settings/auto-mode` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L172) |
| `PATCH /api/v1/ai-ads-manager/settings/emergency-stop` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L178) |
| `GET /api/v1/ai-ads-manager/rules` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L184) |
| `POST /api/v1/ai-ads-manager/rules` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L190) |
| `PATCH /api/v1/ai-ads-manager/rules/:id` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L196) |
| `DELETE /api/v1/ai-ads-manager/rules/:id` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L206) |
| `POST /api/v1/ai-ads-manager/campaigns/pause` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L212) |
| `POST /api/v1/ai-ads-manager/campaigns/enable` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L218) |
| `POST /api/v1/ai-ads-manager/campaigns/optimize` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L224) |
| `GET /api/v1/ai-ads-manager/logs` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L230) |
| `GET /api/v1/ai-ads-manager/drafts` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L236) |
| `POST /api/v1/ai-ads-manager/drafts/generate` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L243) |
| `POST /api/v1/ai-ads-manager/drafts/publish` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L249) |
| `GET /api/v1/ai-ads-manager/google/campaign-builder/drafts` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L255) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L261) |
| `GET /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L270) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/preview` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L276) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/preflight` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L282) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/approve` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L288) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/drafts/:id/deploy` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L298) |
| `GET /api/v1/ai-ads-manager/google/campaign-builder/deployments/:id` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L304) |
| `POST /api/v1/ai-ads-manager/google/campaign-builder/deployments/:id/retry` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L310) |
| `GET /api/v1/ai-ads-manager/google/autopilot/config` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L316) |
| `POST /api/v1/ai-ads-manager/google/autopilot/config` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L325) |
| `GET /api/v1/ai-ads-manager/google/autopilot/proposals` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L334) |
| `GET /api/v1/ai-ads-manager/google/autopilot/actions` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L344) |
| `POST /api/v1/ai-ads-manager/google/autopilot/proposals/:id/approve` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L350) |
| `POST /api/v1/ai-ads-manager/google/autopilot/proposals/:id/reject` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L360) |
| `POST /api/v1/ai-ads-manager/google/autopilot/scan` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L370) |
| `POST /api/v1/ai-ads-manager/google/optimization/analyze` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L377) |
| `POST /api/v1/ai-ads-manager/google/optimization/explain` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L384) |
| `GET /api/v1/ai-ads-manager/email-reports` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L395) |
| `POST /api/v1/ai-ads-manager/email-reports` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L401) |
| `POST /api/v1/ai-ads-manager/email-reports/send` | [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts](../../apps/api/src/ai-ads-manager/ai-ads-manager.controller.ts#L407) |

## appointments/appointments.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/appointments` | [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L31) |
| `GET /api/v1/appointments/calendar` | [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L36) |
| `GET /api/v1/appointments/services` | [FLOW-019](./FLOW-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L41) |
| `GET /api/v1/appointments/:id` | [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L46) |
| `POST /api/v1/appointments` | [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L51) |
| `PATCH /api/v1/appointments/:id` | [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L56) |
| `PATCH /api/v1/appointments/:id/status` | [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L65) |
| `POST /api/v1/appointments/:id/reschedule` | [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L74) |
| `POST /api/v1/appointments/:id/remind` | [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L83) |
| `DELETE /api/v1/appointments/:id` | [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [apps/api/src/appointments/appointments.controller.ts](../../apps/api/src/appointments/appointments.controller.ts#L88) |

## assistant/assistant.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/assistant/status` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L60) |
| `GET /api/v1/assistant/tools` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L74) |
| `GET /api/v1/assistant/sessions` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L87) |
| `POST /api/v1/assistant/sessions` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L95) |
| `GET /api/v1/assistant/sessions/:id` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L117) |
| `DELETE /api/v1/assistant/sessions/:id` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L131) |
| `POST /api/v1/assistant/chat` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L139) |
| `POST /api/v1/assistant/actions/confirm` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L174) |
| `POST /api/v1/assistant/actions/cancel` | [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [apps/api/src/assistant/assistant.controller.ts](../../apps/api/src/assistant/assistant.controller.ts#L198) |

## attribution/attribution.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/attribution/source-rules` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L38) |
| `PUT /api/v1/attribution/source-rules` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L43) |
| `POST /api/v1/attribution/link-source` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L48) |
| `GET /api/v1/attribution/source-summary` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L53) |
| `GET /api/v1/attribution/metrics-contract` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L61) |
| `GET /api/v1/attribution/dashboard` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L72) |
| `GET /api/v1/attribution/leads/:leadId` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L77) |
| `POST /api/v1/attribution/leads/:leadId` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L92) |
| `GET /api/v1/attribution/offline-jobs` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L101) |
| `POST /api/v1/attribution/offline-jobs/:id/retry` | [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [apps/api/src/attribution/attribution.controller.ts](../../apps/api/src/attribution/attribution.controller.ts#L110) |

## auth/auth.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/auth/register` | [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L94) |
| `POST /api/v1/auth/register/send-otp` | [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md), [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L100) |
| `POST /api/v1/auth/register/resend-otp` | [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md), [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L106) |
| `POST /api/v1/auth/register/verify-otp` | [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md), [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L116) |
| `POST /api/v1/auth/login` | [FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L131) |
| `POST /api/v1/auth/google` | [FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L142) |
| `GET /api/v1/auth/sessions` | [FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L156) |
| `DELETE /api/v1/auth/sessions/:id` | [FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L161) |
| `POST /api/v1/auth/sessions/complete-login` | [FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L166) |
| `POST /api/v1/auth/refresh` | [FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L177) |
| `POST /api/v1/auth/logout` | [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L199) |
| `POST /api/v1/auth/logout-all` | [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L213) |
| `POST /api/v1/auth/forgot-password` | [FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L225) |
| `POST /api/v1/auth/reset-password` | [FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L230) |
| `POST /api/v1/auth/verify-email` | [FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L235) |
| `POST /api/v1/auth/resend-verification` | [FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L240) |
| `POST /api/v1/auth/change-password` | [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L246) |
| `GET /api/v1/auth/me` | [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L262) |
| `PATCH /api/v1/auth/locale` | [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [apps/api/src/auth/auth.controller.ts](../../apps/api/src/auth/auth.controller.ts#L268) |

## auto-post/auto-post.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/auto-post/status` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L57) |
| `POST /api/v1/auto-post/ai/generate` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L63) |
| `POST /api/v1/auto-post/ai/rewrite` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L69) |
| `POST /api/v1/auto-post/media/upload` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L75) |
| `POST /api/v1/auto-post/drafts` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L86) |
| `PUT /api/v1/auto-post/posts/:id` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L92) |
| `GET /api/v1/auto-post/posts` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L102) |
| `GET /api/v1/auto-post/posts/:id` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L111) |
| `DELETE /api/v1/auto-post/posts/:id` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L117) |
| `POST /api/v1/auto-post/publish` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L123) |
| `POST /api/v1/auto-post/schedule` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L129) |
| `POST /api/v1/auto-post/schedule/:id/cancel` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L135) |
| `POST /api/v1/auto-post/posts/:id/retry` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L141) |
| `GET /api/v1/auto-post/facebook/status` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L147) |
| `GET /api/v1/auto-post/facebook/meta-metrics` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L155) |
| `GET /api/v1/auto-post/facebook/permissions-diagnostics` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L166) |
| `GET /api/v1/auto-post/facebook/oauth/start` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L173) |
| `POST /api/v1/auto-post/facebook/connect/server-env` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L181) |
| `GET /api/v1/auto-post/facebook/oauth/callback` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L188) |
| `POST /api/v1/auto-post/facebook/disconnect` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L199) |
| `GET /api/v1/auto-post/facebook/pages/:fanpageId/details` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L210) |
| `POST /api/v1/auto-post/facebook/pages/:fanpageId/sync` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L228) |
| `DELETE /api/v1/auto-post/facebook/pages/:fanpageId` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L236) |
| `POST /api/v1/auto-post/facebook/pages/refresh` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L243) |
| `GET /api/v1/auto-post/facebook/oauth/pages` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L251) |
| `POST /api/v1/auto-post/facebook/oauth/select` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L258) |
| `POST /api/v1/auto-post/facebook/deauthorize` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md), [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L283) |
| `POST /api/v1/auto-post/facebook/data-deletion` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md), [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L299) |
| `GET /api/v1/auto-post/facebook/data-deletion/status/:code` | [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md), [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [apps/api/src/auto-post/auto-post.controller.ts](../../apps/api/src/auto-post/auto-post.controller.ts#L312) |

## automation/automation.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/automation/variables` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L55) |
| `GET /api/v1/automation/quote-followup/contract` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L61) |
| `POST /api/v1/automation/quote-followup/draft` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L67) |
| `POST /api/v1/automation/quote-followup/evaluate-preview` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L76) |
| `GET /api/v1/automation/quote-followup/drafts` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L82) |
| `POST /api/v1/automation/quote-followup/drafts/:id/approve-and-send` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L88) |
| `POST /api/v1/automation/quote-followup/drafts/:id/dismiss` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L94) |
| `POST /api/v1/automation/quote-followup/quote-event` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L104) |
| `GET /api/v1/automation/templates` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L124) |
| `POST /api/v1/automation/templates` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L130) |
| `PATCH /api/v1/automation/templates/:id` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L136) |
| `POST /api/v1/automation/templates/:id/preview` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L146) |
| `DELETE /api/v1/automation/templates/:id` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L156) |
| `GET /api/v1/automation/funnels` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L162) |
| `GET /api/v1/automation/flows` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L168) |
| `POST /api/v1/automation/flows` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L174) |
| `PATCH /api/v1/automation/flows/:id` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L180) |
| `POST /api/v1/automation/flows/:id/approve` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L190) |
| `DELETE /api/v1/automation/flows/:id` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L196) |
| `PATCH /api/v1/automation/flows/:id/pause` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L202) |
| `POST /api/v1/automation/flows/:id/simulate` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L212) |
| `GET /api/v1/automation/logs` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L222) |
| `POST /api/v1/automation/quote-followup/process-transaction-event` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L229) |
| `GET /api/v1/automation/quote-followup/stop-reasons` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L245) |
| `GET /api/v1/automation/post-purchase/contract` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L252) |
| `POST /api/v1/automation/post-purchase/draft-flow` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L259) |
| `POST /api/v1/automation/post-purchase/drafts-from-transaction` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L269) |
| `POST /api/v1/automation/post-purchase/adjust-for-event` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L279) |
| `GET /api/v1/automation/post-purchase/drafts` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L286) |
| `POST /api/v1/automation/post-purchase/drafts/:id/approve-send` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/automation/automation.controller.ts](../../apps/api/src/automation/automation.controller.ts#L293) |

## billing/billing.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/billing/plans` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L41) |
| `GET /api/v1/billing/subscription` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L46) |
| `GET /api/v1/billing/entitlements` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L63) |
| `GET /api/v1/billing/trial/status` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L71) |
| `POST /api/v1/billing/trial/activate` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L89) |
| `POST /api/v1/billing/orders` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L100) |
| `POST /api/v1/billing/credit-orders` | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md), [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L106) |
| `GET /api/v1/billing/orders` | [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L112) |
| `GET /api/v1/billing/orders/:idOrCode` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L118) |
| `POST /api/v1/billing/orders/:id/cancel` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L124) |
| `POST /api/v1/payments/sepay/webhook` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L131) |
| `GET /api/v1/admin/billing/orders` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L142) |
| `GET /api/v1/admin/billing/transactions` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L148) |
| `POST /api/v1/admin/billing/transactions/:id/reprocess` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L154) |
| `GET /api/v1/admin/billing/subscriptions` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L165) |
| `POST /api/v1/admin/billing/orders/review` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L179) |
| `GET /api/v1/admin/billing/trial-settings` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L195) |
| `POST /api/v1/admin/billing/trial-settings` | [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md), [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/billing/billing.controller.ts](../../apps/api/src/billing/billing.controller.ts#L201) |

## business-goals/business-goals.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/business-goals` | [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L18) |
| `POST /api/v1/business-goals/calculate` | [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L23) |
| `POST /api/v1/business-goals` | [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L28) |
| `GET /api/v1/business-goals/:id` | [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L33) |
| `DELETE /api/v1/business-goals/:id` | [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [apps/api/src/business-goals/business-goals.controller.ts](../../apps/api/src/business-goals/business-goals.controller.ts#L38) |

## campaigns/campaigns.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/campaigns` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L14) |
| `GET /api/v1/campaigns/:id` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L19) |
| `POST /api/v1/campaigns` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L24) |
| `POST /api/v1/campaigns/:id/send` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/campaigns/campaigns.controller.ts](../../apps/api/src/campaigns/campaigns.controller.ts#L29) |

## chatbot-cskh/chatbot-cskh-public.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `OPTIONS /api/v1/chatbot-cskh/public/config` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L26) |
| `OPTIONS /api/v1/chatbot-cskh/public/message` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L27) |
| `OPTIONS /api/v1/chatbot-cskh/public/lead` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L28) |
| `GET /api/v1/chatbot-cskh/public/config` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L35) |
| `POST /api/v1/chatbot-cskh/public/message` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L47) |
| `POST /api/v1/chatbot-cskh/public/lead` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts#L60) |

## chatbot-cskh/chatbot-cskh.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/chatbot-cskh/options` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L52) |
| `POST /api/v1/chatbot-cskh/suggest` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L57) |
| `GET /api/v1/chatbot-cskh/overview` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L62) |
| `GET /api/v1/chatbot-cskh/bots` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L67) |
| `POST /api/v1/chatbot-cskh/bots` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L72) |
| `GET /api/v1/chatbot-cskh/bots/:id` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L77) |
| `PATCH /api/v1/chatbot-cskh/bots/:id` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L82) |
| `DELETE /api/v1/chatbot-cskh/bots/:id` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L91) |
| `GET /api/v1/chatbot-cskh/bots/:id/embed` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L96) |
| `GET /api/v1/chatbot-cskh/knowledge` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L101) |
| `POST /api/v1/chatbot-cskh/knowledge` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L106) |
| `POST /api/v1/chatbot-cskh/knowledge/diagram` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L111) |
| `POST /api/v1/chatbot-cskh/knowledge/crawl` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L138) |
| `DELETE /api/v1/chatbot-cskh/knowledge/:id` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L143) |
| `GET /api/v1/chatbot-cskh/channels` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L148) |
| `POST /api/v1/chatbot-cskh/channels` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L153) |
| `DELETE /api/v1/chatbot-cskh/channels/:id` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L158) |
| `GET /api/v1/chatbot-cskh/inbox/channel-options` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L163) |
| `POST /api/v1/chatbot-cskh/zalo-oa/attach` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L169) |
| `GET /api/v1/chatbot-cskh/inbox` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L174) |
| `GET /api/v1/chatbot-cskh/inbox/unread-summary` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L197) |
| `GET /api/v1/chatbot-cskh/inbox/:id` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L212) |
| `POST /api/v1/chatbot-cskh/inbox/:id/read` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L217) |
| `POST /api/v1/chatbot-cskh/inbox/:id/takeover` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L222) |
| `POST /api/v1/chatbot-cskh/inbox/:id/reply` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L231) |
| `GET /api/v1/chatbot-cskh/leads` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L240) |
| `GET /api/v1/chatbot-cskh/settings` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L245) |
| `GET /api/v1/chatbot-cskh/openai/status` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L250) |
| `PATCH /api/v1/chatbot-cskh/settings` | [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L255) |
| `GET /api/v1/chatbot-cskh/facebook/pages` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L260) |
| `GET /api/v1/chatbot-cskh/facebook/webhook-status` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L267) |
| `POST /api/v1/chatbot-cskh/facebook/pages` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L278) |
| `POST /api/v1/chatbot-cskh/facebook/pages/sync-messaging` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L285) |
| `PATCH /api/v1/chatbot-cskh/facebook/pages/:id` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L292) |
| `DELETE /api/v1/chatbot-cskh/facebook/pages/:id` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts#L303) |

## chatbot-cskh/chatbot-facebook-webhook.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/chatbot-cskh/facebook/webhook/info` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L37) |
| `GET /api/v1/chatbot-cskh/facebook/webhook` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L51) |
| `POST /api/v1/chatbot-cskh/facebook/webhook` | [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md), [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts#L61) |

## content-ai/content-ai.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/content-ai/health` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L65) |
| `GET /api/v1/content-ai/bootstrap` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L70) |
| `GET /api/v1/content-ai/knowledge/options` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L76) |
| `POST /api/v1/content-ai/knowledge/preview` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L82) |
| `GET /api/v1/content-ai/topical-maps/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L88) |
| `POST /api/v1/content-ai/topical-maps/generate` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L94) |
| `POST /api/v1/content-ai/topical-maps` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L100) |
| `DELETE /api/v1/content-ai/topical-maps/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L106) |
| `GET /api/v1/content-ai/skills` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L116) |
| `POST /api/v1/content-ai/skills` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L122) |
| `POST /api/v1/content-ai/skills/ai-generate` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L128) |
| `POST /api/v1/content-ai/skills/import-markdown` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L134) |
| `POST /api/v1/content-ai/skills/default` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L140) |
| `POST /api/v1/content-ai/skills/presets/:presetSlug/install` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L146) |
| `GET /api/v1/content-ai/skills/:id/export` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L152) |
| `POST /api/v1/content-ai/skills/:id/clone` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L158) |
| `GET /api/v1/content-ai/skills/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L164) |
| `PATCH /api/v1/content-ai/skills/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L170) |
| `DELETE /api/v1/content-ai/skills/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L180) |
| `GET /api/v1/content-ai/projects` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L186) |
| `GET /api/v1/content-ai/projects/:id` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L205) |
| `POST /api/v1/content-ai/projects` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L211) |
| `DELETE /api/v1/content-ai/projects/:id` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L217) |
| `POST /api/v1/content-ai/duplicate-check` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L223) |
| `POST /api/v1/content-ai/suggest` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L229) |
| `POST /api/v1/content-ai/outline-reference` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L235) |
| `POST /api/v1/content-ai/generate` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L241) |
| `GET /api/v1/content-ai/jobs/:id` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L247) |
| `POST /api/v1/content-ai/jobs/:id/cancel` | [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md), [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L253) |
| `POST /api/v1/content-ai/seo-score` | [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L259) |
| `POST /api/v1/content-ai/seo-autofix` | [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L265) |
| `POST /api/v1/content-ai/internal-links/suggest` | [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L271) |
| `POST /api/v1/content-ai/internal-links/apply` | [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L277) |
| `POST /api/v1/content-ai/web-images/search` | [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L283) |
| `POST /api/v1/content-ai/publish-wordpress` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md), [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L289) |
| `GET /api/v1/content-ai/bulk/board` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L299) |
| `POST /api/v1/content-ai/bulk/add-keywords` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L305) |
| `POST /api/v1/content-ai/bulk/import-file` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L311) |
| `POST /api/v1/content-ai/bulk/write` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L327) |
| `POST /api/v1/content-ai/bulk/fetch-images` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L333) |
| `POST /api/v1/content-ai/bulk/delete` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L339) |
| `POST /api/v1/content-ai/bulk/publish` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L345) |
| `GET /api/v1/content-ai/bulk/schedules` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L351) |
| `POST /api/v1/content-ai/bulk/schedule` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L357) |
| `POST /api/v1/content-ai/bulk/cancel-schedule` | [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L363) |
| `POST /api/v1/content-ai/auto-update/scan-posts` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L373) |
| `POST /api/v1/content-ai/auto-update/fetch-url` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L379) |
| `POST /api/v1/content-ai/auto-update/generate` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L385) |
| `PATCH /api/v1/content-ai/auto-update/snapshots/:id` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L391) |
| `POST /api/v1/content-ai/auto-update/publish` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L401) |
| `POST /api/v1/content-ai/auto-update/restore` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L407) |
| `GET /api/v1/content-ai/auto-update/history` | [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [apps/api/src/content-ai/content-ai.controller.ts](../../apps/api/src/content-ai/content-ai.controller.ts#L413) |

## content-marketing/content-ads-studio/studio.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/content-marketing/content-ads-studio/capabilities` | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L52) |
| `POST /api/v1/content-marketing/content-ads-studio/assets` | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L55) |
| `GET /api/v1/content-marketing/content-ads-studio/assets/:id` | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L66) |
| `POST /api/v1/content-marketing/content-ads-studio/check` | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L69) |
| `GET /api/v1/content-marketing/content-ads-studio/checks/:id` | [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L74) |
| `POST /api/v1/content-marketing/content-ads-studio/optimize` | [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L77) |
| `POST /api/v1/content-marketing/content-ads-studio/creative` | [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L87) |
| `POST /api/v1/content-marketing/content-ads-studio/handoff` | [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L92) |
| `POST /api/v1/content-marketing/content-ads-studio/versions` | [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L101) |
| `GET /api/v1/content-marketing/content-ads-studio/versions/:id` | [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts#L104) |

## content-marketing/content-marketing.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/content-marketing/status` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L91) |
| `GET /api/v1/content-marketing/industries` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L96) |
| `POST /api/v1/content-marketing/industry-suggestions` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L101) |
| `GET /api/v1/content-marketing/industry-preference` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L106) |
| `PUT /api/v1/content-marketing/industry-preference` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L111) |
| `GET /api/v1/content-marketing/admin/industries` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L119) |
| `POST /api/v1/content-marketing/admin/industries` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L125) |
| `PATCH /api/v1/content-marketing/admin/industries/:id` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L131) |
| `POST /api/v1/content-marketing/admin/industries/:id/hide` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L137) |
| `POST /api/v1/content-marketing/generate-advanced` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L144) |
| `POST /api/v1/content-marketing/advanced/rewrite` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L150) |
| `POST /api/v1/content-marketing/advanced/optimize-cta` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L156) |
| `POST /api/v1/content-marketing/advanced/titles` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L162) |
| `POST /api/v1/content-marketing/advanced/suggest-field` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L168) |
| `POST /api/v1/content-marketing/generate` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L174) |
| `POST /api/v1/content-marketing/analyze-video` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L180) |
| `POST /api/v1/content-marketing/check-policy` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L186) |
| `POST /api/v1/content-marketing/score` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L192) |
| `POST /api/v1/content-marketing/rewrite` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L198) |
| `POST /api/v1/content-marketing/suggest-insights` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L204) |
| `POST /api/v1/content-marketing/suggest-cta` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L210) |
| `POST /api/v1/content-marketing/ad-url-analyze` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L216) |
| `GET /api/v1/content-marketing/ad-url-analyze/:id` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L221) |
| `POST /api/v1/content-marketing/ad-url-analyze/:id/cancel` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L226) |
| `POST /api/v1/content-marketing/suggest-personal-ideas` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L232) |
| `POST /api/v1/content-marketing/suggest-personal-titles` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L238) |
| `POST /api/v1/content-marketing/analyze-opinion-story` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L244) |
| `POST /api/v1/content-marketing/opinion/analyze` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L250) |
| `POST /api/v1/content-marketing/opinion/generate` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L256) |
| `POST /api/v1/content-marketing/opinion/rewrite` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L262) |
| `POST /api/v1/content-marketing/opinion/score-naturalness` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L267) |
| `POST /api/v1/content-marketing/opinion/suggest-field` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L272) |
| `GET /api/v1/content-marketing/opinion/voice-profile` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L277) |
| `PUT /api/v1/content-marketing/opinion/voice-profile` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L282) |
| `POST /api/v1/content-marketing/teleprompter/rewrite` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L290) |
| `POST /api/v1/content-marketing/teleprompter-source` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L295) |
| `GET /api/v1/content-marketing/teleprompter-source/:id` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L303) |
| `POST /api/v1/content-marketing/facebook-policy/check` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L309) |
| `POST /api/v1/content-marketing/facebook-policy/rewrite` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L315) |
| `POST /api/v1/content-marketing/facebook-policy/import-url` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L320) |
| `POST /api/v1/content-marketing/facebook-policy/analyze-media` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L326) |
| `GET /api/v1/content-marketing/context/resource/:resourceType/:resourceId` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L351) |
| `PUT /api/v1/content-marketing/context/resource/:resourceType/:resourceId` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L361) |
| `POST /api/v1/content-marketing/context/campaign-link` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L376) |
| `GET /api/v1/content-marketing/context/campaigns/:campaignKey` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L382) |
| `POST /api/v1/content-marketing/demand/suggestions` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L391) |
| `POST /api/v1/content-marketing/demand/generate-draft` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L397) |
| `POST /api/v1/content-marketing/publish-tracking/link` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L403) |
| `POST /api/v1/content-marketing/publish-tracking/execute` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L409) |
| `POST /api/v1/content-marketing/publish-tracking/receipt` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L415) |
| `GET /api/v1/content-marketing/publish-tracking/campaign/:campaignKey` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L421) |
| `GET /api/v1/content-marketing/publish-tracking/:trackingId/reconcile` | [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [apps/api/src/content-marketing/content-marketing.controller.ts](../../apps/api/src/content-marketing/content-marketing.controller.ts#L430) |

## content-marketing/teleprompter-signed-download.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/content-marketing/teleprompter-signed/:id` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/content-marketing/teleprompter-signed-download.controller.ts](../../apps/api/src/content-marketing/teleprompter-signed-download.controller.ts#L11) |

## credit/credit.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/credits/balance` | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L16) |
| `GET /api/v1/credits/packages` | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L21) |
| `GET /api/v1/credits/pricing` | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L26) |
| `GET /api/v1/credits/history` | [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [apps/api/src/credit/credit.controller.ts](../../apps/api/src/credit/credit.controller.ts#L31) |

## crm/crm.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/crm/pipeline` | [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L189) |
| `GET /api/v1/crm/pipelines` | [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L195) |
| `POST /api/v1/crm/pipeline/stages` | [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L201) |
| `PATCH /api/v1/crm/pipeline/stages/:id/deactivate` | [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L207) |
| `GET /api/v1/crm/assignment-rules` | [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L213) |
| `POST /api/v1/crm/assignment-rules` | [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L219) |
| `DELETE /api/v1/crm/assignment-rules/:id` | [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L225) |
| `POST /api/v1/crm/leads/:id/claim` | [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L231) |
| `GET /api/v1/crm/customers/:id/360` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L237) |
| `GET /api/v1/crm/customers/:id/duplicates` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L243) |
| `POST /api/v1/crm/customers/merge` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L249) |
| `GET /api/v1/crm/customers/:id/merge-logs` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L260) |
| `POST /api/v1/crm/customers/merge-logs/:logId/unmerge` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L266) |
| `GET /api/v1/crm/customers/:id/classification` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L272) |
| `POST /api/v1/crm/customers/:id/classification/override` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L278) |
| `DELETE /api/v1/crm/customers/:id/classification/override` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L294) |
| `GET /api/v1/crm/leads/:leadId/journey` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/crm/crm.controller.ts](../../apps/api/src/crm/crm.controller.ts#L304) |

## customers/customers.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/customers/sources` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L27) |
| `GET /api/v1/customers/classification-options` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L33) |
| `GET /api/v1/customers` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L39) |
| `GET /api/v1/customers/:id/history` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L45) |
| `POST /api/v1/customers/:id/notes` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L51) |
| `GET /api/v1/customers/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L61) |
| `POST /api/v1/customers` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L67) |
| `PATCH /api/v1/customers/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L73) |
| `DELETE /api/v1/customers/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L79) |
| `GET /api/v1/contacts` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L92) |
| `POST /api/v1/contacts` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/customers/customers.controller.ts](../../apps/api/src/customers/customers.controller.ts#L97) |

## email-marketing/email-marketing-public.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/email-marketing/public/unsubscribe` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L32) |
| `GET /api/v1/email-marketing/public/open/:rid` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L37) |
| `GET /api/v1/email-marketing/public/click/:rid` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L46) |
| `POST /api/v1/email-marketing/public/ses-events` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing-public.controller.ts](../../apps/api/src/email-marketing/email-marketing-public.controller.ts#L57) |

## email-marketing/email-marketing.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/email-marketing/overview` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L59) |
| `GET /api/v1/email-marketing/audience-preview` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L65) |
| `GET /api/v1/email-marketing/audience-members` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L71) |
| `GET /api/v1/email-marketing/reports` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L77) |
| `GET /api/v1/email-marketing/templates` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L83) |
| `POST /api/v1/email-marketing/templates` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L89) |
| `POST /api/v1/email-marketing/generate` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L95) |
| `POST /api/v1/email-marketing/ai/suggest-text` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L101) |
| `POST /api/v1/email-marketing/ai/rewrite-text` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L107) |
| `POST /api/v1/email-marketing/ai/suggest-subject` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L113) |
| `POST /api/v1/email-marketing/ai/deliverability-check` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L119) |
| `POST /api/v1/email-marketing/send-test` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L125) |
| `PATCH /api/v1/email-marketing/templates/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L131) |
| `DELETE /api/v1/email-marketing/templates/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L141) |
| `GET /api/v1/email-marketing/contacts` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L147) |
| `GET /api/v1/email-marketing/contacts/facets` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L153) |
| `POST /api/v1/email-marketing/contacts` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L159) |
| `POST /api/v1/email-marketing/contacts/import-customers` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L165) |
| `POST /api/v1/email-marketing/contacts/sync-crm` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L171) |
| `POST /api/v1/email-marketing/contacts/import-file` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L177) |
| `PATCH /api/v1/email-marketing/contacts/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L188) |
| `DELETE /api/v1/email-marketing/contacts/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L198) |
| `GET /api/v1/email-marketing/lists` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L204) |
| `POST /api/v1/email-marketing/lists` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L210) |
| `PATCH /api/v1/email-marketing/lists/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L216) |
| `DELETE /api/v1/email-marketing/lists/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L226) |
| `GET /api/v1/email-marketing/lists/:id/members` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L232) |
| `POST /api/v1/email-marketing/lists/:id/members` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L242) |
| `DELETE /api/v1/email-marketing/lists/:id/members/:contactId` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L248) |
| `GET /api/v1/email-marketing/segments` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L258) |
| `POST /api/v1/email-marketing/segments` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L264) |
| `PATCH /api/v1/email-marketing/segments/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L270) |
| `DELETE /api/v1/email-marketing/segments/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L280) |
| `GET /api/v1/email-marketing/campaigns` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L286) |
| `POST /api/v1/email-marketing/campaigns` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L292) |
| `GET /api/v1/email-marketing/campaigns/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L298) |
| `PATCH /api/v1/email-marketing/campaigns/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L304) |
| `DELETE /api/v1/email-marketing/campaigns/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L314) |
| `POST /api/v1/email-marketing/campaigns/:id/send` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L320) |
| `POST /api/v1/email-marketing/campaigns/:id/schedule` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L326) |
| `POST /api/v1/email-marketing/campaigns/:id/pause` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L336) |
| `POST /api/v1/email-marketing/campaigns/:id/cancel` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L342) |
| `GET /api/v1/email-marketing/campaigns/:id/recipients` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L348) |
| `GET /api/v1/email-marketing/suppressions` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L358) |
| `POST /api/v1/email-marketing/suppressions` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L364) |
| `DELETE /api/v1/email-marketing/suppressions/:id` | [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L370) |
| `GET /api/v1/email-marketing/domains` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L376) |
| `POST /api/v1/email-marketing/domains` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L382) |
| `PATCH /api/v1/email-marketing/domains/:id` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L388) |
| `POST /api/v1/email-marketing/domains/:id/verify` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L398) |
| `POST /api/v1/email-marketing/domains/:id/check` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L404) |
| `DELETE /api/v1/email-marketing/domains/:id` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L410) |
| `GET /api/v1/email-marketing/automations/recipes` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L416) |
| `GET /api/v1/email-marketing/automations/crm-stages` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L422) |
| `GET /api/v1/email-marketing/automations` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L428) |
| `POST /api/v1/email-marketing/automations/from-recipe` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L434) |
| `POST /api/v1/email-marketing/automations` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L443) |
| `PATCH /api/v1/email-marketing/automations/:id` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L449) |
| `DELETE /api/v1/email-marketing/automations/:id` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L459) |
| `POST /api/v1/email-marketing/automations/:id/run` | [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/email-marketing/email-marketing.controller.ts](../../apps/api/src/email-marketing/email-marketing.controller.ts#L465) |

## employees/employees.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/employees` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L31) |
| `GET /api/v1/employees/:id/performance` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L37) |
| `GET /api/v1/employees/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L47) |
| `POST /api/v1/employees` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L53) |
| `PATCH /api/v1/employees/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L66) |
| `DELETE /api/v1/employees/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/employees/employees.controller.ts](../../apps/api/src/employees/employees.controller.ts#L81) |

## finance/finance.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/finance/dashboard` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L50) |
| `GET /api/v1/finance/orders` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L57) |
| `POST /api/v1/finance/orders` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L64) |
| `POST /api/v1/finance/orders/:id/cancel` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L71) |
| `GET /api/v1/finance/payments` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L78) |
| `POST /api/v1/finance/payments` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L85) |
| `POST /api/v1/finance/payments/:id/refund` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L92) |
| `GET /api/v1/finance/expenses` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L99) |
| `POST /api/v1/finance/expenses` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L106) |
| `PATCH /api/v1/finance/expenses/:id` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L113) |
| `DELETE /api/v1/finance/expenses/:id` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L124) |
| `GET /api/v1/finance/transaction-events/contract` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md), [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L132) |
| `GET /api/v1/finance/transaction-events` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md), [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L140) |
| `POST /api/v1/finance/transaction-events/normalize` | [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md), [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L148) |
| `GET /api/v1/finance/metrics-contract` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L159) |
| `GET /api/v1/finance/metrics-contract/evaluate` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/finance/finance.controller.ts](../../apps/api/src/finance/finance.controller.ts#L167) |

## funnel-builder/funnel-builder.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/funnel-builder/generate-recommendations` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L80) |
| `GET /api/v1/funnel-builder/recommendations` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L89) |
| `GET /api/v1/funnel-builder/quota` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L95) |
| `GET /api/v1/funnel-builder/recommendations/:id` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L101) |
| `POST /api/v1/funnel-builder/recommendations/:id/select` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L107) |
| `POST /api/v1/funnel-builder/recommendations/:id/generate-complete` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L117) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/complete-draft` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L123) |
| `GET /api/v1/funnel-builder/recommendations/:id/preview-form` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L133) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/inline-content` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L139) |
| `POST /api/v1/funnel-builder/recommendations/:id/publish-live-update` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L149) |
| `GET /api/v1/funnel-builder/recommendations/:id/form` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L159) |
| `POST /api/v1/funnel-builder/recommendations/:id/bind-chatbot` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L165) |
| `GET /api/v1/funnel-builder/recommendations/:id/validate` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L175) |
| `POST /api/v1/funnel-builder/validate` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L198) |
| `POST /api/v1/funnel-builder/recommendations/:id/consultant/propose` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L215) |
| `POST /api/v1/funnel-builder/recommendations/:id/consultant/apply` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L225) |
| `POST /api/v1/funnel-builder/recommendations/:id/prepare-publish` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L235) |
| `POST /api/v1/funnel-builder/recommendations/:id/publish` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L241) |
| `POST /api/v1/funnel-builder/recommendations/:id/pause` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L251) |
| `POST /api/v1/funnel-builder/recommendations/:id/archive` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L257) |
| `DELETE /api/v1/funnel-builder/recommendations/:id` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L263) |
| `POST /api/v1/funnel-builder/recommendations/:id/clone` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L269) |
| `GET /api/v1/funnel-builder/recommendations/:id/versions` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L275) |
| `GET /api/v1/funnel-builder/recommendations/:id/versions/:versionId/diff` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L281) |
| `POST /api/v1/funnel-builder/recommendations/:id/versions/:versionId/restore` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L291) |
| `GET /api/v1/funnel-builder/recommendations/:id/runtime` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L301) |
| `GET /api/v1/funnel-builder/recommendations/:id/scoring` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L311) |
| `POST /api/v1/funnel-builder/recommendations/:id/scoring/propose` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L317) |
| `POST /api/v1/funnel-builder/recommendations/:id/scoring/apply-proposal` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L323) |
| `PATCH /api/v1/funnel-builder/recommendations/:id/scoring` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L329) |
| `GET /api/v1/funnel-builder/templates` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L341) |
| `POST /api/v1/funnel-builder/templates/sync` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L347) |
| `GET /api/v1/funnel-builder/templates/:idOrSlug` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L353) |
| `POST /api/v1/funnel-builder/templates/:idOrSlug/clone` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L359) |
| `PATCH /api/v1/funnel-builder/templates/:id` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L369) |
| `POST /api/v1/funnel-builder/templates/:idOrSlug/apply` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L379) |
| `PATCH /api/v1/funnel-builder/templates/:id/discard` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L389) |
| `GET /api/v1/funnel-builder/blueprints` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L397) |
| `GET /api/v1/funnel-builder/blueprints/:id` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L403) |
| `POST /api/v1/funnel-builder/generate` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L409) |
| `POST /api/v1/funnel-builder/apply` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L415) |
| `GET /api/v1/funnel-builder/recommendations/:id/journey` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L421) |
| `PATCH /api/v1/funnel-builder/blueprints/:id/discard` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-builder.controller.ts](../../apps/api/src/funnel-builder/funnel-builder.controller.ts#L431) |

## funnel-builder/funnel-public.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/funnel-builder/public/:id/form` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L19) |
| `POST /api/v1/funnel-builder/public/:id/lead` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L24) |
| `POST /api/v1/funnel-builder/public/:id/cta` | [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [apps/api/src/funnel-builder/funnel-public.controller.ts](../../apps/api/src/funnel-builder/funnel-public.controller.ts#L29) |

## health/health.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/health` | [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | [apps/api/src/health/health.controller.ts](../../apps/api/src/health/health.controller.ts#L10) |
| `GET /api/v1/ready` | [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | [apps/api/src/health/health.controller.ts](../../apps/api/src/health/health.controller.ts#L21) |

## hrm/hrm-attendance.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/attendance/days/export` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L25) |
| `GET /api/v1/hrm/attendance/days` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L38) |
| `GET /api/v1/hrm/attendance/today` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L44) |
| `POST /api/v1/hrm/attendance/punch` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L50) |
| `POST /api/v1/hrm/attendance/days/:id/correct` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L65) |
| `POST /api/v1/hrm/attendance/adjustments` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L81) |
| `GET /api/v1/hrm/attendance/qr-tokens` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L96) |
| `POST /api/v1/hrm/attendance/qr-tokens` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-attendance.controller.ts](../../apps/api/src/hrm/hrm-attendance.controller.ts#L102) |

## hrm/hrm-audit.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/audit` | [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/hrm/hrm-audit.controller.ts](../../apps/api/src/hrm/hrm-audit.controller.ts#L15) |

## hrm/hrm-contracts.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `PATCH /api/v1/hrm/contracts/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-contracts.controller.ts](../../apps/api/src/hrm/hrm-contracts.controller.ts#L17) |

## hrm/hrm-departments.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/departments` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-departments.controller.ts](../../apps/api/src/hrm/hrm-departments.controller.ts#L17) |
| `POST /api/v1/hrm/departments` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-departments.controller.ts](../../apps/api/src/hrm/hrm-departments.controller.ts#L23) |

## hrm/hrm-documents.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/documents/:id/download` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-documents.controller.ts](../../apps/api/src/hrm/hrm-documents.controller.ts#L17) |
| `DELETE /api/v1/hrm/documents/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-documents.controller.ts](../../apps/api/src/hrm/hrm-documents.controller.ts#L34) |

## hrm/hrm-employees.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/employees` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L46) |
| `POST /api/v1/hrm/employees` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L52) |
| `POST /api/v1/hrm/employees/:id/deactivate` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L65) |
| `POST /api/v1/hrm/employees/:id/account` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L79) |
| `POST /api/v1/hrm/employees/:id/account/reset-password` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L94) |
| `GET /api/v1/hrm/employees/:id/contracts` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L109) |
| `POST /api/v1/hrm/employees/:id/contracts` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L115) |
| `GET /api/v1/hrm/employees/:id/documents` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L129) |
| `POST /api/v1/hrm/employees/:id/documents/upload` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L135) |
| `POST /api/v1/hrm/employees/:id/documents` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L159) |
| `PATCH /api/v1/hrm/employees/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L174) |
| `GET /api/v1/hrm/employees/:id` | [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [apps/api/src/hrm/hrm-employees.controller.ts](../../apps/api/src/hrm/hrm-employees.controller.ts#L189) |

## hrm/hrm-leave.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/leave-requests` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L40) |
| `GET /api/v1/hrm/leave-requests/balance` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L46) |
| `POST /api/v1/hrm/leave-requests` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L52) |
| `GET /api/v1/hrm/leave-requests/:id/attachment` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L77) |
| `POST /api/v1/hrm/leave-requests/:id/approve` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L94) |
| `POST /api/v1/hrm/leave-requests/:id/reject` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L110) |
| `POST /api/v1/hrm/leave-requests/:id/cancel` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L126) |
| `GET /api/v1/hrm/overtime-requests` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L148) |
| `POST /api/v1/hrm/overtime-requests` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L154) |
| `POST /api/v1/hrm/overtime-requests/:id/approve` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L169) |
| `POST /api/v1/hrm/overtime-requests/:id/reject` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L185) |
| `POST /api/v1/hrm/overtime-requests/:id/cancel` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-leave.controller.ts](../../apps/api/src/hrm/hrm-leave.controller.ts#L201) |

## hrm/hrm-shift-assignments.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/shift-assignments/calendar` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L33) |
| `GET /api/v1/hrm/shift-assignments` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L39) |
| `POST /api/v1/hrm/shift-assignments` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L45) |
| `POST /api/v1/hrm/shift-assignments/bulk` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L60) |
| `PATCH /api/v1/hrm/shift-assignments/:id` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L75) |
| `DELETE /api/v1/hrm/shift-assignments/:id` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../apps/api/src/hrm/hrm-shift-assignments.controller.ts#L91) |

## hrm/hrm-shift-policies.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/shift-policies` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L27) |
| `POST /api/v1/hrm/shift-policies` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L40) |
| `GET /api/v1/hrm/shift-policies/:id` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L55) |
| `PATCH /api/v1/hrm/shift-policies/:id` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L61) |
| `POST /api/v1/hrm/shift-policies/:id/deactivate` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L77) |
| `POST /api/v1/hrm/shift-policies/:id/activate` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L92) |
| `DELETE /api/v1/hrm/shift-policies/:id` | [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../apps/api/src/hrm/hrm-shift-policies.controller.ts#L103) |

## hrm/hrm-timesheet.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/hrm/timesheet-periods` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L21) |
| `POST /api/v1/hrm/timesheet-periods` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L27) |
| `POST /api/v1/hrm/timesheet-periods/:id/lock` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L40) |
| `POST /api/v1/hrm/timesheet-periods/:id/unlock` | [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [apps/api/src/hrm/hrm-timesheet.controller.ts](../../apps/api/src/hrm/hrm-timesheet.controller.ts#L49) |

## integrations/integrations.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/integrations` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L17) |
| `POST /api/v1/integrations/:provider/connect` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L23) |
| `POST /api/v1/integrations/:provider/test` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L33) |
| `DELETE /api/v1/integrations/:provider` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L39) |
| `GET /api/v1/integrations/:provider/campaigns` | [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [apps/api/src/integrations/integrations.controller.ts](../../apps/api/src/integrations/integrations.controller.ts#L45) |

## landing-pages/landing-pages-public.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/landing-pages/public/domains/resolve` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L38) |
| `GET /api/v1/landing-pages/public/domains/allow-certificate` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L48) |
| `GET /api/v1/landing-pages/public/template-html/:templateId` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L57) |
| `GET /api/v1/landing-pages/public/template-assets/:templateId/:file` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L70) |
| `GET /api/v1/landing-pages/public/preview/:token` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L82) |
| `GET /api/v1/landing-pages/public/:slug/cache-scope` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L87) |
| `GET /api/v1/landing-pages/public/:slug` | [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L102) |
| `POST /api/v1/landing-pages/public/:slug/lead` | [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L116) |
| `GET /api/v1/landing-pages/public/:slug/chatbot/config` | [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L127) |
| `POST /api/v1/landing-pages/public/:slug/chatbot/message` | [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L139) |
| `POST /api/v1/landing-pages/public/:slug/chatbot/lead` | [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L160) |
| `POST /api/v1/landing-pages/public/:slug/events` | [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../apps/api/src/landing-pages/landing-pages-public.controller.ts#L188) |

## landing-pages/landing-pages.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/landing-pages/overview` | [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L76) |
| `GET /api/v1/landing-pages/business-profile` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L82) |
| `PATCH /api/v1/landing-pages/business-profile` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L88) |
| `GET /api/v1/landing-pages/analytics` | [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L94) |
| `GET /api/v1/landing-pages/domains` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L100) |
| `POST /api/v1/landing-pages/generate` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L107) |
| `POST /api/v1/landing-pages/ai-suggest-brief` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L114) |
| `POST /api/v1/landing-pages/:id/ai-template-content` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L121) |
| `POST /api/v1/landing-pages/:id/ai-template-content/validate-images` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L131) |
| `POST /api/v1/landing-pages/:id/ai-template-content/read-url` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L141) |
| `POST /api/v1/landing-pages/:id/ai-template-content/import-url-image` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L151) |
| `POST /api/v1/landing-pages/crawl-url` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L161) |
| `GET /api/v1/landing-pages/templates` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L167) |
| `POST /api/v1/landing-pages/templates/packs` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L173) |
| `POST /api/v1/landing-pages/templates/packs/bulk` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L184) |
| `GET /api/v1/landing-pages/templates/packs/export-all` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L195) |
| `GET /api/v1/landing-pages/templates/:idOrSlug/pack` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L207) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/pack` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L222) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/publish` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L234) |
| `GET /api/v1/landing-pages/templates/:idOrSlug/versions` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L241) |
| `POST /api/v1/landing-pages/templates/:idOrSlug/versions/:version/restore` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L248) |
| `GET /api/v1/landing-pages/templates/:idOrSlug` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L261) |
| `GET /api/v1/landing-pages` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L267) |
| `POST /api/v1/landing-pages` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L273) |
| `GET /api/v1/landing-pages/:id` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L279) |
| `PATCH /api/v1/landing-pages/:id` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L285) |
| `POST /api/v1/landing-pages/:id/apply-business-profile` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L295) |
| `POST /api/v1/landing-pages/:id/ai-suggest-field` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L306) |
| `POST /api/v1/landing-pages/:id/page-doctor` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L317) |
| `POST /api/v1/landing-pages/:id/page-doctor/apply` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L323) |
| `GET /api/v1/landing-pages/:id/versions` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L333) |
| `GET /api/v1/landing-pages/:id/versions/:version` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L339) |
| `POST /api/v1/landing-pages/:id/versions/:version/restore` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L353) |
| `GET /api/v1/landing-pages/:id/preview-token` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L368) |
| `POST /api/v1/landing-pages/:id/preview-token` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L374) |
| `POST /api/v1/landing-pages/:id/preview-token/revoke` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L386) |
| `POST /api/v1/landing-pages/:id/recover-draft` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L392) |
| `POST /api/v1/landing-pages/:id/autosave` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L402) |
| `POST /api/v1/landing-pages/:id/upload-image` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L412) |
| `POST /api/v1/landing-pages/:id/upload-background` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L423) |
| `GET /api/v1/landing-pages/:id/media` | [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L434) |
| `GET /api/v1/landing-pages/:id/publication-options` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L445) |
| `GET /api/v1/landing-pages/:id/subdomain-availability` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L451) |
| `POST /api/v1/landing-pages/:id/publish` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L461) |
| `POST /api/v1/landing-pages/:id/unpublish` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L471) |
| `POST /api/v1/landing-pages/:id/refresh-public-cache` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L477) |
| `POST /api/v1/landing-pages/actions/retry-public-cache` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L483) |
| `POST /api/v1/landing-pages/:id/duplicate` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L489) |
| `POST /api/v1/landing-pages/:id/archive` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L495) |
| `POST /api/v1/landing-pages/bulk-delete` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L501) |
| `DELETE /api/v1/landing-pages/:id` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L507) |
| `POST /api/v1/landing-pages/:id/delete` | [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L513) |
| `POST /api/v1/landing-pages/:id/domain` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L519) |
| `POST /api/v1/landing-pages/:id/domain/verify` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L529) |
| `DELETE /api/v1/landing-pages/:id/domain` | [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [apps/api/src/landing-pages/landing-pages.controller.ts](../../apps/api/src/landing-pages/landing-pages.controller.ts#L534) |

## leads/leads.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/leads` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L46) |
| `GET /api/v1/leads/kanban` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L52) |
| `GET /api/v1/leads/kanban/:status` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L58) |
| `GET /api/v1/leads/alerts/stale` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L68) |
| `GET /api/v1/leads/funnel/stats` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L74) |
| `GET /api/v1/leads/pipeline-counts` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L80) |
| `GET /api/v1/leads/funnel/analytics` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L86) |
| `GET /api/v1/leads/:id/journey` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L92) |
| `GET /api/v1/leads/saved-views` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L98) |
| `POST /api/v1/leads/saved-views` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L104) |
| `PATCH /api/v1/leads/saved-views/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L110) |
| `DELETE /api/v1/leads/saved-views/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L120) |
| `POST /api/v1/leads/bulk` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L126) |
| `GET /api/v1/leads/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L132) |
| `POST /api/v1/leads` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L138) |
| `PATCH /api/v1/leads/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L144) |
| `PATCH /api/v1/leads/:id/status` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L150) |
| `PATCH /api/v1/leads/:id/assign` | [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L160) |
| `POST /api/v1/leads/:id/convert-customer` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L166) |
| `GET /api/v1/leads/:id/activity` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L172) |
| `POST /api/v1/leads/:id/notes` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L178) |
| `DELETE /api/v1/leads/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md), [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [apps/api/src/leads/leads.controller.ts](../../apps/api/src/leads/leads.controller.ts#L188) |

## marketing/marketing.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/marketing/lead-sources` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L25) |
| `POST /api/v1/marketing/lead-sources` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L30) |
| `PATCH /api/v1/marketing/lead-sources/:id` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L35) |
| `GET /api/v1/marketing/ad-accounts` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L44) |
| `POST /api/v1/marketing/ad-accounts` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L49) |
| `GET /api/v1/marketing/ad-campaigns` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L54) |
| `POST /api/v1/marketing/ad-campaigns` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L59) |
| `POST /api/v1/marketing/ad-daily-stats` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L64) |
| `GET /api/v1/marketing/reports` | [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [apps/api/src/marketing/marketing.controller.ts](../../apps/api/src/marketing/marketing.controller.ts#L69) |

## marketing-autopilot/marketing-autopilot.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/marketing-autopilot/context` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L47) |
| `POST /api/v1/marketing-autopilot/context/refresh` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L52) |
| `GET /api/v1/marketing-autopilot/status` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L57) |
| `GET /api/v1/marketing-autopilot/form-options` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L62) |
| `POST /api/v1/marketing-autopilot/autofill` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L68) |
| `GET /api/v1/marketing-autopilot/projects/filter-options` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L73) |
| `GET /api/v1/marketing-autopilot/projects` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L78) |
| `GET /api/v1/marketing-autopilot/projects/:id` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L83) |
| `POST /api/v1/marketing-autopilot/projects` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L88) |
| `PATCH /api/v1/marketing-autopilot/projects/:id` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L93) |
| `DELETE /api/v1/marketing-autopilot/projects/:id` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L102) |
| `GET /api/v1/marketing-autopilot/projects/:id/plan` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L107) |
| `POST /api/v1/marketing-autopilot/projects/:id/content-ideas/regenerate` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L113) |
| `POST /api/v1/marketing-autopilot/projects/:id/content-ideas/:ideaIndex/save-studio` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L122) |
| `GET /api/v1/marketing-autopilot/projects/:id/content-ideas` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L131) |
| `POST /api/v1/marketing-autopilot/projects/:id/confirm` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L136) |
| `GET /api/v1/marketing-autopilot/projects/:id/mission` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L148) |
| `GET /api/v1/marketing-autopilot/missions/:missionId` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L153) |
| `POST /api/v1/marketing-autopilot/missions/:missionId/resume` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L158) |
| `POST /api/v1/marketing-autopilot/missions/:missionId/approve` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L164) |
| `POST /api/v1/marketing-autopilot/missions/:missionId/revoke` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L176) |
| `POST /api/v1/marketing-autopilot/missions/:missionId/stop-remaining` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L186) |
| `GET /api/v1/marketing-autopilot/business-learnings` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L195) |
| `GET /api/v1/marketing-autopilot/outcome-tracks` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L200) |
| `POST /api/v1/marketing-autopilot/outcome-tracks/evaluate-due` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L205) |
| `GET /api/v1/marketing-autopilot/missions/:missionId/outcome-loop` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L211) |
| `GET /api/v1/marketing-autopilot/missions/:missionId/optimization-proposals` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L216) |
| `POST /api/v1/marketing-autopilot/optimization-proposals/:proposalId/approve` | [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts#L222) |

## messaging/channel-connections.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/automation/channel-connections` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L22) |
| `POST /api/v1/automation/channel-connections/messenger` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L28) |
| `POST /api/v1/automation/channel-connections/zalo` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L34) |
| `POST /api/v1/automation/channel-connections/zbs` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L40) |
| `POST /api/v1/automation/channel-connections/:id/test` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L46) |
| `POST /api/v1/automation/channel-connections/:id/reconnect` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L52) |
| `PATCH /api/v1/automation/channel-connections/:id/pause` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L62) |
| `DELETE /api/v1/automation/channel-connections/:id` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/channel-connections.controller.ts](../../apps/api/src/messaging/channel-connections.controller.ts#L68) |

## messaging/messaging-eligibility.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/automation/eligibility/check` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/messaging-eligibility.controller.ts](../../apps/api/src/messaging/messaging-eligibility.controller.ts#L16) |

## messaging/messaging-org-policy.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/automation/messaging-policy` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../apps/api/src/messaging/messaging-org-policy.controller.ts#L16) |
| `PATCH /api/v1/automation/messaging-policy` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../apps/api/src/messaging/messaging-org-policy.controller.ts#L22) |

## messaging/messaging-webhook.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/messaging/webhooks/messenger` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md), [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L26) |
| `POST /api/v1/messaging/webhooks/messenger` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md), [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L36) |
| `POST /api/v1/messaging/webhooks/zalo` | [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md), [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/messaging/messaging-webhook.controller.ts](../../apps/api/src/messaging/messaging-webhook.controller.ts#L51) |

## messaging/meta-messenger-oauth.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/messaging/facebook/oauth/start` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md), [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging/meta-messenger-oauth.controller.ts](../../apps/api/src/messaging/meta-messenger-oauth.controller.ts#L15) |

## messaging-campaign/messaging-campaign.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/automation/messaging-campaigns` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L35) |
| `POST /api/v1/automation/messaging-campaigns` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L41) |
| `GET /api/v1/automation/messaging-campaigns/:id/dashboard` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L47) |
| `GET /api/v1/automation/messaging-campaigns/:id/export` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L53) |
| `GET /api/v1/automation/messaging-campaigns/:id` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L74) |
| `PATCH /api/v1/automation/messaging-campaigns/:id` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L80) |
| `POST /api/v1/automation/messaging-campaigns/:id/preview-segment` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L90) |
| `POST /api/v1/automation/messaging-campaigns/:id/preview-eligibility` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L96) |
| `POST /api/v1/automation/messaging-campaigns/:id/test-send` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L106) |
| `POST /api/v1/automation/messaging-campaigns/:id/schedule` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L116) |
| `POST /api/v1/automation/messaging-campaigns/:id/start` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L126) |
| `POST /api/v1/automation/messaging-campaigns/:id/pause` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L132) |
| `POST /api/v1/automation/messaging-campaigns/:id/resume` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L138) |
| `POST /api/v1/automation/messaging-campaigns/:id/cancel` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L144) |
| `POST /api/v1/automation/messaging-campaigns/:id/duplicate` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L150) |
| `DELETE /api/v1/automation/messaging-campaigns/:id` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts#L156) |

## messaging-identity/messaging-identity.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/messaging-identities` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L21) |
| `GET /api/v1/messaging-identities/merge-logs` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L27) |
| `GET /api/v1/messaging-identities/:id` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L36) |
| `GET /api/v1/messaging-identities/:id/suggest-links` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L42) |
| `POST /api/v1/messaging-identities/upsert` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L48) |
| `PATCH /api/v1/messaging-identities/:id/link` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L54) |
| `POST /api/v1/messaging-identities/:id/link-verified-phone` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L60) |
| `POST /api/v1/messaging-identities/merge` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L66) |
| `POST /api/v1/messaging-identities/merge-logs/:logId/undo` | [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../apps/api/src/messaging-identity/messaging-identity.controller.ts#L72) |

## meta-fanpage/meta-fanpage.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/meta-fanpage/status` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/meta-fanpage/meta-fanpage.controller.ts](../../apps/api/src/meta-fanpage/meta-fanpage.controller.ts#L16) |
| `POST /api/v1/meta-fanpage/posts` | [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [apps/api/src/meta-fanpage/meta-fanpage.controller.ts](../../apps/api/src/meta-fanpage/meta-fanpage.controller.ts#L22) |

## organizations/organizations.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/organizations/readiness` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md), [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L26) |
| `GET /api/v1/organizations/vertical-templates` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md), [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L31) |
| `POST /api/v1/organizations/vertical-templates/apply` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md), [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md), [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L36) |
| `GET /api/v1/organizations/current` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L43) |
| `PATCH /api/v1/organizations/current` | [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L48) |
| `GET /api/v1/organizations/branches` | [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L55) |
| `POST /api/v1/organizations/branches` | [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L60) |
| `PATCH /api/v1/organizations/branches/:id` | [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L67) |
| `DELETE /api/v1/organizations/branches/:id` | [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | [apps/api/src/organizations/organizations.controller.ts](../../apps/api/src/organizations/organizations.controller.ts#L78) |

## platform-admin/admin-gifts.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/admin/organizations/:organizationId/gifts` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L12) |
| `POST /api/v1/admin/organizations/:organizationId/gifts/preview` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L15) |
| `POST /api/v1/admin/organizations/:organizationId/gifts/confirm` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L24) |
| `POST /api/v1/admin/organizations/:organizationId/gifts/:giftId/revoke` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/admin-gifts.controller.ts](../../apps/api/src/platform-admin/admin-gifts.controller.ts#L33) |

## platform-admin/credit-costs-admin.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/admin/credit-costs` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/credit-costs-admin.controller.ts](../../apps/api/src/platform-admin/credit-costs-admin.controller.ts#L15) |
| `PATCH /api/v1/admin/credit-costs/:featureCode` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/credit-costs-admin.controller.ts](../../apps/api/src/platform-admin/credit-costs-admin.controller.ts#L20) |

## platform-admin/platform-admin.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/admin/overview` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L39) |
| `GET /api/v1/admin/organizations` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L44) |
| `GET /api/v1/admin/organizations/:id` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L49) |
| `PATCH /api/v1/admin/organizations/:id/status` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L54) |
| `GET /api/v1/admin/users` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L64) |
| `GET /api/v1/admin/users/:id` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L69) |
| `PATCH /api/v1/admin/users/:id/status` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L74) |
| `POST /api/v1/admin/users/:id/force-logout` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L84) |
| `POST /api/v1/admin/users/:id/soft-delete` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L95) |
| `POST /api/v1/admin/users/:id/gift-time` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L107) |
| `GET /api/v1/admin/subscriptions` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L118) |
| `GET /api/v1/admin/subscriptions/:id` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L123) |
| `POST /api/v1/admin/subscriptions/:id/extend` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L128) |
| `POST /api/v1/admin/subscriptions/:id/upgrade-12m` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L138) |
| `GET /api/v1/admin/usage` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L148) |
| `GET /api/v1/admin/integrations/health` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L153) |
| `GET /api/v1/admin/jobs/failed` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L158) |
| `POST /api/v1/admin/jobs/:type/:id/retry` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L163) |
| `GET /api/v1/admin/audit-logs` | [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [apps/api/src/platform-admin/platform-admin.controller.ts](../../apps/api/src/platform-admin/platform-admin.controller.ts#L174) |

## rag-kb/rag-kb.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/rag-kb/facebook-pages` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L43) |
| `GET /api/v1/rag-kb/:id/export.md` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L48) |
| `GET /api/v1/rag-kb/:id/sources` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L61) |
| `POST /api/v1/rag-kb/:id/sources` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L66) |
| `POST /api/v1/rag-kb/:id/sources/:sourceId/sync` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L75) |
| `PATCH /api/v1/rag-kb/:id/sources/:sourceId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L84) |
| `DELETE /api/v1/rag-kb/:id/sources/:sourceId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L94) |
| `GET /api/v1/rag-kb` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L103) |
| `POST /api/v1/rag-kb` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L108) |
| `POST /api/v1/rag-kb/search` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L113) |
| `GET /api/v1/rag-kb/chatbots` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L118) |
| `GET /api/v1/rag-kb/zalo-oas` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L123) |
| `PATCH /api/v1/rag-kb/chatbots/:botId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L128) |
| `POST /api/v1/rag-kb/chatbots/:botId/consolidate` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L137) |
| `PATCH /api/v1/rag-kb/zalo-oas/:connectionId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L142) |
| `GET /api/v1/rag-kb/:id` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L151) |
| `PATCH /api/v1/rag-kb/:id` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L156) |
| `DELETE /api/v1/rag-kb/:id` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L161) |
| `POST /api/v1/rag-kb/:id/reindex` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L166) |
| `POST /api/v1/rag-kb/:id/import/text` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L171) |
| `POST /api/v1/rag-kb/:id/import/url` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L180) |
| `POST /api/v1/rag-kb/:id/import/file` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L189) |
| `GET /api/v1/rag-kb/:id/documents/:docId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L200) |
| `PATCH /api/v1/rag-kb/:id/documents/:docId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L209) |
| `GET /api/v1/rag-kb/:id/documents/:docId/download` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L219) |
| `DELETE /api/v1/rag-kb/:id/documents/:docId` | [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [apps/api/src/rag-kb/rag-kb.controller.ts](../../apps/api/src/rag-kb/rag-kb.controller.ts#L232) |

## sales/product-import.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/sales/product-imports/template` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L42) |
| `GET /api/v1/sales/product-imports` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L64) |
| `POST /api/v1/sales/product-imports` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L69) |
| `GET /api/v1/sales/product-imports/:id` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L90) |
| `GET /api/v1/sales/product-imports/:id/rows` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L95) |
| `GET /api/v1/sales/product-imports/:id/report.csv` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L104) |
| `POST /api/v1/sales/product-imports/:id/preview` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L115) |
| `POST /api/v1/sales/product-imports/:id/confirm` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L124) |
| `POST /api/v1/sales/product-imports/:id/process` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L133) |
| `POST /api/v1/sales/product-imports/:id/retry` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/product-import.controller.ts](../../apps/api/src/sales/product-import.controller.ts#L138) |

## sales/sales.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/sales/reports/summary` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L85) |
| `GET /api/v1/sales/reports/export.csv` | [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md), [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L92) |
| `GET /api/v1/sales/orders` | [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L108) |
| `GET /api/v1/sales/orders/:id` | [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L115) |
| `POST /api/v1/sales/orders` | [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L122) |
| `PATCH /api/v1/sales/orders/:id` | [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L129) |
| `POST /api/v1/sales/orders/:id/status` | [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L140) |
| `POST /api/v1/sales/orders/:id/export` | [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L151) |
| `GET /api/v1/sales/orders/:id/payments` | [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L158) |
| `POST /api/v1/sales/orders/:id/payments` | [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L165) |
| `POST /api/v1/sales/orders/:id/refunds` | [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L176) |
| `POST /api/v1/sales/returns/preview` | [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L187) |
| `POST /api/v1/sales/returns` | [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L194) |
| `GET /api/v1/sales/returns` | [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L201) |
| `GET /api/v1/sales/returns/:id` | [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L208) |
| `GET /api/v1/sales/products/lookup` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L215) |
| `GET /api/v1/sales/products` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L222) |
| `POST /api/v1/sales/products` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L229) |
| `GET /api/v1/sales/products/:id` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L235) |
| `PATCH /api/v1/sales/products/:id` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L242) |
| `GET /api/v1/sales/categories` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L253) |
| `POST /api/v1/sales/categories` | [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L260) |
| `GET /api/v1/sales/suppliers` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L267) |
| `POST /api/v1/sales/suppliers` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L274) |
| `GET /api/v1/sales/purchase-orders` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L281) |
| `GET /api/v1/sales/purchase-orders/:id` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L288) |
| `POST /api/v1/sales/purchase-orders` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L295) |
| `POST /api/v1/sales/purchase-orders/:id/receive` | [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md), [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L302) |
| `GET /api/v1/sales/stock/batches` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L313) |
| `GET /api/v1/sales/stock/movements` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L320) |
| `GET /api/v1/sales/stock/alerts` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L330) |
| `GET /api/v1/sales/stock/reconcile` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L337) |
| `POST /api/v1/sales/stock/reconcile/fix` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L344) |
| `POST /api/v1/sales/stock/inbound` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L354) |
| `POST /api/v1/sales/stock/outbound` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L361) |
| `POST /api/v1/sales/stock/adjust` | [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L368) |
| `GET /api/v1/sales/stocktakes` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L375) |
| `GET /api/v1/sales/stocktakes/:id` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L382) |
| `POST /api/v1/sales/stocktakes` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L389) |
| `PATCH /api/v1/sales/stocktakes/:id/lines` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L396) |
| `POST /api/v1/sales/stocktakes/:id/confirm` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L407) |
| `POST /api/v1/sales/stocktakes/:id/cancel` | [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [apps/api/src/sales/sales.controller.ts](../../apps/api/src/sales/sales.controller.ts#L414) |

## sales/woocommerce.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/sales/woocommerce` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L34) |
| `POST /api/v1/sales/woocommerce` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L38) |
| `GET /api/v1/sales/woocommerce/:id/categories` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L42) |
| `POST /api/v1/sales/woocommerce/:id/category-url` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L49) |
| `GET /api/v1/sales/woocommerce/:id/products` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L57) |
| `POST /api/v1/sales/woocommerce/:id/import` | [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [apps/api/src/sales/woocommerce.controller.ts](../../apps/api/src/sales/woocommerce.controller.ts#L65) |

## seo-settings/seo-settings.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/seo-settings/health` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L27) |
| `GET /api/v1/seo-settings/bootstrap` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md), [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L32) |
| `POST /api/v1/seo-settings/api-keys/verify` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L38) |
| `POST /api/v1/seo-settings/api-keys` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L44) |
| `PATCH /api/v1/seo-settings/api-keys/:id` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L50) |
| `DELETE /api/v1/seo-settings/api-keys/:id` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L60) |
| `POST /api/v1/seo-settings/api-keys/:id/test` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L66) |
| `PATCH /api/v1/seo-settings/ai-provider` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L72) |
| `POST /api/v1/seo-settings/knowledge-bases` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L78) |
| `PATCH /api/v1/seo-settings/knowledge-bases/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L84) |
| `DELETE /api/v1/seo-settings/knowledge-bases/:id` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L94) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/clone` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L100) |
| `GET /api/v1/seo-settings/knowledge-bases/:id/documents` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L110) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/import-text` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L116) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/import-url` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L126) |
| `DELETE /api/v1/seo-settings/knowledge-bases/:id/documents/:docId` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L132) |
| `POST /api/v1/seo-settings/knowledge-bases/:id/search` | [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L142) |
| `POST /api/v1/seo-settings/publishing-sites/test-connection` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L148) |
| `POST /api/v1/seo-settings/publishing-sites` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L154) |
| `PATCH /api/v1/seo-settings/publishing-sites/:id` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L160) |
| `DELETE /api/v1/seo-settings/publishing-sites/:id` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L170) |
| `POST /api/v1/seo-settings/publishing-sites/:id/verify` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L176) |
| `PATCH /api/v1/seo-settings/preferences` | [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [apps/api/src/seo-settings/seo-settings.controller.ts](../../apps/api/src/seo-settings/seo-settings.controller.ts#L182) |

## seo-settings/wordpress-plugin.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/wordpress-plugin/download` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L15) |
| `POST /api/v1/wordpress-plugin/pairing-code` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L46) |
| `POST /api/v1/wordpress-plugin/pair` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L52) |
| `GET /api/v1/wordpress-plugin/entitlement` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L62) |
| `POST /api/v1/wordpress-plugin/updates/check` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L67) |
| `POST /api/v1/wordpress-plugin/publish-guard/intent-checks` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L73) |
| `GET /api/v1/wordpress-plugin/publish-guard/intent-checks/:jobId` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L79) |
| `POST /api/v1/wordpress-plugin/disconnect` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L83) |
| `POST /api/v1/wordpress-plugin/connections/:siteId/revoke` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L89) |
| `POST /api/v1/wordpress-plugin/ai-seo/suggestions` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L96) |
| `GET /api/v1/wordpress-plugin/ai-seo/suggestions/:jobId` | [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../apps/api/src/seo-settings/wordpress-plugin.controller.ts#L102) |

## video-transcription/video-transcription.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/video-transcriptions` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L45) |
| `POST /api/v1/video-transcriptions/probe-url` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L76) |
| `GET /api/v1/video-transcriptions/glossary` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L81) |
| `GET /api/v1/video-transcriptions/:id` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L86) |
| `GET /api/v1/video-transcriptions/:id/download-video` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L91) |
| `GET /api/v1/video-transcriptions/:id/download-transcript` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L100) |
| `PATCH /api/v1/video-transcriptions/:id` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L110) |
| `POST /api/v1/video-transcriptions/:id/retry` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L119) |
| `POST /api/v1/video-transcriptions/:id/cancel` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L124) |
| `POST /api/v1/video-transcriptions/:id/retry-chunk` | [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [apps/api/src/video-transcription/video-transcription.controller.ts](../../apps/api/src/video-transcription/video-transcription.controller.ts#L129) |

## webhooks/brevo-webhook.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/webhooks/brevo` | [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [apps/api/src/webhooks/brevo-webhook.controller.ts](../../apps/api/src/webhooks/brevo-webhook.controller.ts#L30) |

## webhooks/zalo-webhook.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `POST /api/v1/webhooks/zalo` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/webhooks/zalo-webhook.controller.ts](../../apps/api/src/webhooks/zalo-webhook.controller.ts#L27) |

## work-management/work-ai.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/ai/policy` | [FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | [apps/api/src/work-management/work-ai.controller.ts](../../apps/api/src/work-management/work-ai.controller.ts#L35) |
| `PATCH /api/v1/work-management/ai/policy` | [FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | [apps/api/src/work-management/work-ai.controller.ts](../../apps/api/src/work-management/work-ai.controller.ts#L38) |
| `POST /api/v1/work-management/ai/assist` | [FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | [apps/api/src/work-management/work-ai.controller.ts](../../apps/api/src/work-management/work-ai.controller.ts#L41) |

## work-management/work-assignment.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/assignment/settings` | [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L48) |
| `PATCH /api/v1/work-management/assignment/profile` | [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L51) |
| `PATCH /api/v1/work-management/assignment/policy` | [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L54) |
| `GET /api/v1/work-management/assignment/tasks/:id` | [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L57) |
| `POST /api/v1/work-management/assignment/tasks/:id` | [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [apps/api/src/work-management/work-assignment.controller.ts](../../apps/api/src/work-management/work-assignment.controller.ts#L60) |

## work-management/work-automation.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/automation` | [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | [apps/api/src/work-management/work-automation.controller.ts](../../apps/api/src/work-management/work-automation.controller.ts#L34) |
| `POST /api/v1/work-management/automation` | [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | [apps/api/src/work-management/work-automation.controller.ts](../../apps/api/src/work-management/work-automation.controller.ts#L37) |
| `POST /api/v1/work-management/automation/dry-run` | [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | [apps/api/src/work-management/work-automation.controller.ts](../../apps/api/src/work-management/work-automation.controller.ts#L40) |

## work-management/work-integration.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/integrations` | [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L47) |
| `GET /api/v1/work-management/integrations/events` | [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L50) |
| `POST /api/v1/work-management/integrations` | [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L53) |
| `POST /api/v1/work-management/integrations/dry-run` | [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L56) |
| `GET /api/v1/work-management/integrations/tasks/:id` | [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [apps/api/src/work-management/work-integration.controller.ts](../../apps/api/src/work-management/work-integration.controller.ts#L59) |

## work-management/work-management.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/tasks/:id/template` | [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L68) |
| `PATCH /api/v1/work-management/tasks/:id/template` | [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L77) |
| `POST /api/v1/work-management/tasks/:id/template/instantiate` | [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L86) |
| `PATCH /api/v1/work-management/tasks/:id/responsibility` | [FLOW-065](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L96) |
| `GET /api/v1/work-management/tasks/:id/workflow` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L106) |
| `PATCH /api/v1/work-management/tasks/:id/workflow` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L111) |
| `GET /api/v1/work-management/projects` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L123) |
| `GET /api/v1/work-management/projects/:id` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L133) |
| `POST /api/v1/work-management/projects` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L139) |
| `PATCH /api/v1/work-management/projects/:id` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L145) |
| `GET /api/v1/work-management/projects/:id/documents` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L155) |
| `POST /api/v1/work-management/projects/:id/documents` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L161) |
| `GET /api/v1/work-management/tasks` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L172) |
| `GET /api/v1/work-management/tasks/:id` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L178) |
| `GET /api/v1/work-management/task-pages` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L184) |
| `POST /api/v1/work-management/tasks` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L190) |
| `PATCH /api/v1/work-management/tasks/:id` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L196) |
| `POST /api/v1/work-management/tasks/:id/move` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L206) |
| `POST /api/v1/work-management/tasks/:id/copy` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L212) |
| `POST /api/v1/work-management/tasks/:id/archive` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L218) |
| `POST /api/v1/work-management/tasks/:id/unarchive` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L224) |
| `DELETE /api/v1/work-management/tasks/:id` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L230) |
| `PATCH /api/v1/work-management/tasks/:id/access` | [FLOW-065](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L238) |
| `PATCH /api/v1/work-management/tasks/:id/checklist/:itemId` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L248) |
| `POST /api/v1/work-management/tasks/:id/submit-review` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L259) |
| `POST /api/v1/work-management/tasks/:id/approve` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L269) |
| `POST /api/v1/work-management/tasks/:id/request-fix` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L275) |
| `GET /api/v1/work-management/tasks/:id/status-history` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L285) |
| `GET /api/v1/work-management/tasks/:id/review-events` | [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L291) |
| `GET /api/v1/work-management/tasks/:id/comments` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L299) |
| `POST /api/v1/work-management/tasks/:id/comments` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L305) |
| `PATCH /api/v1/work-management/comments/:id` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L315) |
| `DELETE /api/v1/work-management/comments/:id` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L325) |
| `GET /api/v1/work-management/tasks/:id/files` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L333) |
| `POST /api/v1/work-management/tasks/:id/files` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L339) |
| `GET /api/v1/work-management/files/:id/download` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L354) |
| `DELETE /api/v1/work-management/files/:id` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L369) |
| `GET /api/v1/work-management/notifications` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L377) |
| `POST /api/v1/work-management/notifications/:id/read` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L387) |
| `POST /api/v1/work-management/notifications/read-all` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L393) |
| `PATCH /api/v1/work-management/columns/:id` | [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L401) |
| `GET /api/v1/work-management/my-work` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L413) |
| `GET /api/v1/work-management/calendar` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L421) |
| `GET /api/v1/work-management/dashboard` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L429) |
| `GET /api/v1/work-management/employees/:employeeId/stats` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L436) |
| `GET /api/v1/work-management/export-report` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L444) |
| `GET /api/v1/work-management/reports/export` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L445) |
| `GET /api/v1/work-management/tasks/:id/time-logs` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L463) |
| `POST /api/v1/work-management/tasks/:id/time/start` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L469) |
| `POST /api/v1/work-management/tasks/:id/time/pause` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L475) |
| `POST /api/v1/work-management/tasks/:id/time/stop` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L481) |
| `POST /api/v1/work-management/tasks/:id/time/manual` | [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L487) |
| `GET /api/v1/work-management/audit-logs` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-management.controller.ts](../../apps/api/src/work-management/work-management.controller.ts#L498) |

## work-management/work-operations.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/operations` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L48) |
| `PATCH /api/v1/work-management/operations/flags` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L51) |
| `GET /api/v1/work-management/operations/jobs` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L54) |
| `POST /api/v1/work-management/operations/jobs/:id/retry` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L57) |
| `GET /api/v1/work-management/operations/orphans` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L64) |
| `POST /api/v1/work-management/operations/tasks/:id/recover-owner` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L67) |
| `POST /api/v1/work-management/operations/projects/:id/recover-owner` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L74) |
| `GET /api/v1/work-management/operations/export` | [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [apps/api/src/work-management/work-operations.controller.ts](../../apps/api/src/work-management/work-operations.controller.ts#L81) |

## work-management/work-plan.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/plans` | [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L24) |
| `POST /api/v1/work-management/plans` | [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L27) |
| `GET /api/v1/work-management/plans/:id` | [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L30) |
| `PATCH /api/v1/work-management/plans/:id` | [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L33) |
| `POST /api/v1/work-management/plans/:id/confirm` | [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L40) |
| `POST /api/v1/work-management/plans/:id/cancel` | [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [apps/api/src/work-management/work-plan.controller.ts](../../apps/api/src/work-management/work-plan.controller.ts#L47) |

## work-management/work-report.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-management/reports` | [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L46) |
| `GET /api/v1/work-management/reports/facts` | [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L49) |
| `GET /api/v1/work-management/reports/schedules` | [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L56) |
| `POST /api/v1/work-management/reports/schedules` | [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L59) |
| `POST /api/v1/work-management/reports` | [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L62) |
| `GET /api/v1/work-management/reports/:id` | [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [apps/api/src/work-management/work-report.controller.ts](../../apps/api/src/work-management/work-report.controller.ts#L70) |

## work-management/work-workspace.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/work-workspaces/roster` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L38) |
| `GET /api/v1/work-workspaces/projects` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L44) |
| `GET /api/v1/work-workspaces/my-work` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L67) |
| `GET /api/v1/work-workspaces/inbox` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L106) |
| `PATCH /api/v1/work-workspaces/inbox/:id/read` | [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L118) |
| `GET /api/v1/work-workspaces` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L124) |
| `GET /api/v1/work-workspaces/invitations` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L127) |
| `POST /api/v1/work-workspaces/invitations/:id/accept` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L130) |
| `POST /api/v1/work-workspaces/invitations` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L136) |
| `DELETE /api/v1/work-workspaces/invitations/:id` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L141) |
| `PATCH /api/v1/work-workspaces/members/:userId/restore` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L147) |
| `DELETE /api/v1/work-workspaces/members/:userId` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L153) |
| `GET /api/v1/work-workspaces/capacity` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L159) |
| `POST /api/v1/work-workspaces/invitations/:id/decline` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L165) |
| `GET /api/v1/work-workspaces/context` | [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [apps/api/src/work-management/work-workspace.controller.ts](../../apps/api/src/work-management/work-workspace.controller.ts#L170) |

## zalo/zalo-connections.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/zalo/connections` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L16) |
| `POST /api/v1/zalo/connections` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L22) |
| `POST /api/v1/zalo/connections/:id/test` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L28) |
| `POST /api/v1/zalo/connections/:id/refresh-token` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L34) |
| `POST /api/v1/zalo/connections/:id/messages` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L40) |
| `DELETE /api/v1/zalo/connections/:id` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-connections.controller.ts](../../apps/api/src/zalo/zalo-connections.controller.ts#L50) |

## zalo/zalo-health.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/zalo/health` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-health.controller.ts](../../apps/api/src/zalo/zalo-health.controller.ts#L13) |
| `GET /api/v1/zalo/health/org` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo/zalo-health.controller.ts](../../apps/api/src/zalo/zalo-health.controller.ts#L19) |

## zalo-marketing/zalo-marketing-public.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/zalo-marketing/public/oauth/callback` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts#L15) |
| `GET /api/v1/zalo-marketing/public/oauth/config` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing-public.controller.ts#L62) |

## zalo-marketing/zalo-marketing.controller.ts

| Method / URL | Flow | Source |
| --- | --- | --- |
| `GET /api/v1/zalo-marketing/overview` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L44) |
| `GET /api/v1/zalo-marketing/reports` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L50) |
| `GET /api/v1/zalo-marketing/oa` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L56) |
| `GET /api/v1/zalo-marketing/oa/:id` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L62) |
| `POST /api/v1/zalo-marketing/oa/:id/disconnect` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L68) |
| `POST /api/v1/zalo-marketing/oa/:id/refresh` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L74) |
| `POST /api/v1/zalo-marketing/oauth/start` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L80) |
| `POST /api/v1/zalo-marketing/oa/zbs` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L103) |
| `POST /api/v1/zalo-marketing/templates/sync` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L109) |
| `GET /api/v1/zalo-marketing/templates` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L115) |
| `GET /api/v1/zalo-marketing/campaigns` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L121) |
| `POST /api/v1/zalo-marketing/campaigns` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L127) |
| `GET /api/v1/zalo-marketing/campaigns/:id` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L133) |
| `PATCH /api/v1/zalo-marketing/campaigns/:id` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L139) |
| `DELETE /api/v1/zalo-marketing/campaigns/:id` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L149) |
| `POST /api/v1/zalo-marketing/campaigns/:id/preview-segment` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L155) |
| `POST /api/v1/zalo-marketing/campaigns/:id/preview-eligibility` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L161) |
| `POST /api/v1/zalo-marketing/campaigns/:id/preview` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L171) |
| `POST /api/v1/zalo-marketing/audience/preview` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L181) |
| `POST /api/v1/zalo-marketing/audience/import` | [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L187) |
| `POST /api/v1/zalo-marketing/test/zbs` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L198) |
| `POST /api/v1/zalo-marketing/campaigns/:id/schedule` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L204) |
| `POST /api/v1/zalo-marketing/campaigns/:id/start` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L214) |
| `POST /api/v1/zalo-marketing/campaigns/:id/pause` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L220) |
| `GET /api/v1/zalo-marketing/campaigns/:id/dashboard` | [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts#L226) |
