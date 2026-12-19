# Flow test case cho 86 Flow nghiệp vụ

> Rà soát 17/12/2026. DESIGNED / NOT_IMPLEMENTED; chưa chạy các case sản phẩm.

Đọc điều kiện Flow → chọn case độc lập hoặc scenario → dựng fixture → thực hiện → đối chiếu oracle → lưu evidence → cleanup. Số Flow không phải thứ tự bắt buộc; chỉ requiresPass trong scenario tạo quan hệ thực thi.

```mermaid
flowchart TD
  S[Chọn case và phạm vi] --> F[Dựng fixture riêng]
  F --> R{assertReady đạt?}
  R -->|Không| B[BLOCKED và lỗi setup]
  R -->|Có| A[Thực hiện hành động]
  A --> O{Response và side effect đúng?}
  O -->|Có| P[PASSED với evidence]
  O -->|Không| E[FAILED với evidence]
  P --> C[Cleanup đúng namespace]
  E --> C
  B --> C
```

## Chuỗi E2E được thiết kế

| Scenario | Flow nghiệp vụ theo chuỗi | Số bước |
| --- | --- | --- |
| [E01: Đăng ký → đăng nhập → phiên thiết bị](../Test-Design/SCENARIOS.md#scenario-e01) | 003 → 004 → 063 → 006 | 4 |
| [E02: LP → lead → đơn POS → thu/xuất/trả](../Test-Design/SCENARIOS.md#scenario-e02) | 023 → 024 → 026 → 027 → 030 → 034 → 035 → 036 → 037 | 9 |
| [E03: Mua gói → SePAY → credit theo kỳ](../Test-Design/SCENARIOS.md#scenario-e03) | 010 → 012 → 011 → 012 | 4 |
| [E04: Giao việc → lời mời → nhận → checklist → duyệt → báo cáo](../Test-Design/SCENARIOS.md#scenario-e04) | 057 → 064 → 064 → 065 → 067 → 058 → 067 → 067 → 074 | 9 |
| [E05: Assistant xác nhận → outbox phục hồi → task → inbox](../Test-Design/SCENARIOS.md#scenario-e05) | 050 → 050 → 075 → 066 | 4 |
| [E06: CRM event → mẫu task → outbox → task/inbox](../Test-Design/SCENARIOS.md#scenario-e06) | 068 → 073 → 075 → 073 → 066 | 5 |
| [E07: PO → nhận lô → xuất FEFO → kiểm kê → đối soát](../Test-Design/SCENARIOS.md#scenario-e07) | 017 → 020 → 021 → 021 → 022 → 022 | 6 |
| [E08: DNS email → audience → gửi → unsubscribe → gửi lần sau](../Test-Design/SCENARIOS.md#scenario-e08) | 016 → 016 → 044 → 044 → 044 → 044 | 6 |
| [E09: Eligibility messaging → quiet hours → opt-out → dispatch](../Test-Design/SCENARIOS.md#scenario-e09) | 015 → 046 → 046 → 046 → 015 → 046 | 6 |
| [E10: KB → bot → tin nhắn → takeover → hồ sơ CRM](../Test-Design/SCENARIOS.md#scenario-e10) | 047 → 047 → 048 → 049 → 049 → 028 | 6 |
| [E11: Nhân sự → phân ca → QR → công → khóa kỳ](../Test-Design/SCENARIOS.md#scenario-e11) | 054 → 055 → 056 → 056 → 056 → 056 | 6 |
| [E12: Referral → mua gói → commission → hold → payout](../Test-Design/SCENARIOS.md#scenario-e12) | 051 → 003 → 010 → 012 → 052 → 053 → 053 | 7 |
| [E13: AI plan → sửa → duyệt → lỗi giữa chừng → retry → phụ thuộc](../Test-Design/SCENARIOS.md#scenario-e13) | 070 → 071 → 071 → 071 → 075 → 067 | 6 |
| [E14: Template bulk → builder → preview → live → unpublish](../Test-Design/SCENARIOS.md#scenario-e14) | 023 → 023 → 024 → 026 → 026 → 026 | 6 |
| [E15: SEO cấu hình → viết → tối ưu → WordPress → snapshot → restore](../Test-Design/SCENARIOS.md#scenario-e15) | 078 → 079 → 084 → 080 → 081 → 079 → 083 → 083 | 8 |
| [E16: Ads nhập → media → kiểm tra → AI → kiểm tra lại → nhận nháp](../Test-Design/SCENARIOS.md#scenario-e16) | 085 → 085 → 085 → 086 → 086 → 085 → 086 → 041 | 8 |

## Tra cứu từng Flow

Cột bổ sung chỉ đếm case mới đợt 10/12; cột case độc lập gồm cả nghiệp vụ và contract tham số hóa. Một case contract có nhiều dataset, không được cộng dataset thành số case sản phẩm đã chạy.

| Flow nguồn | Test design | Case độc lập | Case mới đợt này | Scenario liên quan |
| --- | --- | --- | --- | --- |
| [FLOW-001](./FLOW-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | [TD-001](../Test-Design/flows/TD-001-khoi-dong-ha-tang-docker-cau-hinh-moi-truong-microservices.md) | 8 | 2 | Case độc lập |
| [FLOW-002](./FLOW-002-migration-database-schema-seed-du-lieu-he-thong-goc.md) | [TD-002](../Test-Design/flows/TD-002-migration-database-schema-seed-du-lieu-he-thong-goc.md) | 6 | 1 | Case độc lập |
| [FLOW-003](./FLOW-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) | [TD-003](../Test-Design/flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md) | 8 | 2 | [E01](../Test-Design/SCENARIOS.md#scenario-e01), [E12](../Test-Design/SCENARIOS.md#scenario-e12) |
| [FLOW-004](./FLOW-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | [TD-004](../Test-Design/flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md) | 6 | 0 | [E01](../Test-Design/SCENARIOS.md#scenario-e01) |
| [FLOW-005](./FLOW-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | [TD-005](../Test-Design/flows/TD-005-quen-mat-khau-xac-minh-email-dat-lai-mat-khau.md) | 7 | 1 | Case độc lập |
| [FLOW-006](./FLOW-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | [TD-006](../Test-Design/flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md) | 7 | 1 | [E01](../Test-Design/SCENARIOS.md#scenario-e01) |
| [FLOW-007](./FLOW-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | [TD-007](../Test-Design/flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md) | 7 | 1 | Case độc lập |
| [FLOW-008](./FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | [TD-008](../Test-Design/flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) | 6 | 0 | Case độc lập |
| [FLOW-009](./FLOW-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) | [TD-009](../Test-Design/flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md) | 6 | 1 | Case độc lập |
| [FLOW-010](./FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | [TD-010](../Test-Design/flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) | 7 | 1 | [E03](../Test-Design/SCENARIOS.md#scenario-e03), [E12](../Test-Design/SCENARIOS.md#scenario-e12) |
| [FLOW-011](./FLOW-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | [TD-011](../Test-Design/flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md) | 8 | 1 | [E03](../Test-Design/SCENARIOS.md#scenario-e03) |
| [FLOW-012](./FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | [TD-012](../Test-Design/flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) | 7 | 1 | [E03](../Test-Design/SCENARIOS.md#scenario-e03), [E12](../Test-Design/SCENARIOS.md#scenario-e12) |
| [FLOW-013](./FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | [TD-013](../Test-Design/flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) | 6 | 0 | Case độc lập |
| [FLOW-014](./FLOW-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | [TD-014](../Test-Design/flows/TD-014-ket-noi-tai-khoan-quang-cao-meta-ads-google-ads.md) | 6 | 0 | Case độc lập |
| [FLOW-015](./FLOW-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | [TD-015](../Test-Design/flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md) | 8 | 2 | [E09](../Test-Design/SCENARIOS.md#scenario-e09) |
| [FLOW-016](./FLOW-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | [TD-016](../Test-Design/flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md) | 7 | 1 | [E08](../Test-Design/SCENARIOS.md#scenario-e08) |
| [FLOW-017](./FLOW-017-quan-ly-danh-muc-san-pham-ban-le.md) | [TD-017](../Test-Design/flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md) | 6 | 0 | [E07](../Test-Design/SCENARIOS.md#scenario-e07) |
| [FLOW-018](./FLOW-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | [TD-018](../Test-Design/flows/TD-018-nhap-san-pham-hang-loat-tu-excel-dong-bo-cua-hang-woocommerce.md) | 6 | 0 | Case độc lập |
| [FLOW-019](./FLOW-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md) | [TD-019](../Test-Design/flows/TD-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md) | 6 | 0 | Case độc lập |
| [FLOW-020](./FLOW-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | [TD-020](../Test-Design/flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md) | 7 | 1 | [E07](../Test-Design/SCENARIOS.md#scenario-e07) |
| [FLOW-021](./FLOW-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | [TD-021](../Test-Design/flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md) | 7 | 1 | [E07](../Test-Design/SCENARIOS.md#scenario-e07) |
| [FLOW-022](./FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | [TD-022](../Test-Design/flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) | 6 | 0 | [E07](../Test-Design/SCENARIOS.md#scenario-e07) |
| [FLOW-023](./FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | [TD-023](../Test-Design/flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) | 17 | 11 | [E02](../Test-Design/SCENARIOS.md#scenario-e02), [E14](../Test-Design/SCENARIOS.md#scenario-e14) |
| [FLOW-024](./FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | [TD-024](../Test-Design/flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) | 10 | 3 | [E02](../Test-Design/SCENARIOS.md#scenario-e02), [E14](../Test-Design/SCENARIOS.md#scenario-e14) |
| [FLOW-025](./FLOW-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | [TD-025](../Test-Design/flows/TD-025-xay-dung-pheu-chuyen-doi-da-buoc-luat-cham-diem.md) | 7 | 1 | Case độc lập |
| [FLOW-026](./FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | [TD-026](../Test-Design/flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) | 10 | 4 | [E02](../Test-Design/SCENARIOS.md#scenario-e02), [E14](../Test-Design/SCENARIOS.md#scenario-e14) |
| [FLOW-027](./FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | [TD-027](../Test-Design/flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) | 9 | 3 | [E02](../Test-Design/SCENARIOS.md#scenario-e02) |
| [FLOW-028](./FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | [TD-028](../Test-Design/flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) | 8 | 2 | [E10](../Test-Design/SCENARIOS.md#scenario-e10) |
| [FLOW-029](./FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | [TD-029](../Test-Design/flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) | 6 | 0 | Case độc lập |
| [FLOW-030](./FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | [TD-030](../Test-Design/flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) | 7 | 1 | [E02](../Test-Design/SCENARIOS.md#scenario-e02) |
| [FLOW-031](./FLOW-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | [TD-031](../Test-Design/flows/TD-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md) | 7 | 1 | Case độc lập |
| [FLOW-032](./FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | [TD-032](../Test-Design/flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) | 6 | 0 | Case độc lập |
| [FLOW-033](./FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | [TD-033](../Test-Design/flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) | 7 | 1 | Case độc lập |
| [FLOW-034](./FLOW-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | [TD-034](../Test-Design/flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md) | 7 | 1 | [E02](../Test-Design/SCENARIOS.md#scenario-e02) |
| [FLOW-035](./FLOW-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | [TD-035](../Test-Design/flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md) | 8 | 2 | [E02](../Test-Design/SCENARIOS.md#scenario-e02) |
| [FLOW-036](./FLOW-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | [TD-036](../Test-Design/flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md) | 6 | 0 | [E02](../Test-Design/SCENARIOS.md#scenario-e02) |
| [FLOW-037](./FLOW-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | [TD-037](../Test-Design/flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md) | 7 | 1 | [E02](../Test-Design/SCENARIOS.md#scenario-e02) |
| [FLOW-038](./FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | [TD-038](../Test-Design/flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) | 10 | 3 | Case độc lập |
| [FLOW-039](./FLOW-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | [TD-039](../Test-Design/flows/TD-039-quay-video-voi-teleprompter-boc-bang-giong-noi-ai.md) | 6 | 0 | Case độc lập |
| [FLOW-040](./FLOW-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | [TD-040](../Test-Design/flows/TD-040-len-lich-tu-dong-dang-bai-len-meta-fanpage.md) | 7 | 1 | Case độc lập |
| [FLOW-041](./FLOW-041-quan-ly-quang-cao-ai.md) | [TD-041](../Test-Design/flows/TD-041-quan-ly-quang-cao-ai.md) | 6 | 0 | [E16](../Test-Design/SCENARIOS.md#scenario-e16) |
| [FLOW-042](./FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | [TD-042](../Test-Design/flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) | 9 | 2 | Case độc lập |
| [FLOW-043](./FLOW-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | [TD-043](../Test-Design/flows/TD-043-do-luong-nguon-goc-chuyen-doi-ban-nguoc-offline-conversion-cap.md) | 8 | 2 | Case độc lập |
| [FLOW-044](./FLOW-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | [TD-044](../Test-Design/flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md) | 9 | 2 | [E08](../Test-Design/SCENARIOS.md#scenario-e08) |
| [FLOW-045](./FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | [TD-045](../Test-Design/flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) | 8 | 2 | Case độc lập |
| [FLOW-046](./FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | [TD-046](../Test-Design/flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) | 8 | 2 | [E09](../Test-Design/SCENARIOS.md#scenario-e09) |
| [FLOW-047](./FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | [TD-047](../Test-Design/flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) | 7 | 1 | [E10](../Test-Design/SCENARIOS.md#scenario-e10) |
| [FLOW-048](./FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | [TD-048](../Test-Design/flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) | 6 | 0 | [E10](../Test-Design/SCENARIOS.md#scenario-e10) |
| [FLOW-049](./FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | [TD-049](../Test-Design/flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) | 7 | 1 | [E10](../Test-Design/SCENARIOS.md#scenario-e10) |
| [FLOW-050](./FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | [TD-050](../Test-Design/flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) | 7 | 0 | [E05](../Test-Design/SCENARIOS.md#scenario-e05) |
| [FLOW-051](./FLOW-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | [TD-051](../Test-Design/flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md) | 6 | 0 | [E12](../Test-Design/SCENARIOS.md#scenario-e12) |
| [FLOW-052](./FLOW-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | [TD-052](../Test-Design/flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md) | 7 | 1 | [E12](../Test-Design/SCENARIOS.md#scenario-e12) |
| [FLOW-053](./FLOW-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | [TD-053](../Test-Design/flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md) | 6 | 0 | [E12](../Test-Design/SCENARIOS.md#scenario-e12) |
| [FLOW-054](./FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | [TD-054](../Test-Design/flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) | 6 | 0 | [E11](../Test-Design/SCENARIOS.md#scenario-e11) |
| [FLOW-055](./FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | [TD-055](../Test-Design/flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) | 6 | 0 | [E11](../Test-Design/SCENARIOS.md#scenario-e11) |
| [FLOW-056](./FLOW-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | [TD-056](../Test-Design/flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md) | 8 | 1 | [E11](../Test-Design/SCENARIOS.md#scenario-e11) |
| [FLOW-057](./FLOW-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | [TD-057](../Test-Design/flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md) | 7 | 0 | [E04](../Test-Design/SCENARIOS.md#scenario-e04) |
| [FLOW-058](./FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | [TD-058](../Test-Design/flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) | 8 | 1 | [E04](../Test-Design/SCENARIOS.md#scenario-e04) |
| [FLOW-059](./FLOW-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | [TD-059](../Test-Design/flows/TD-059-quan-ly-thu-chi-tong-hop-so-quy-dong-tien.md) | 8 | 2 | Case độc lập |
| [FLOW-060](./FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | [TD-060](../Test-Design/flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) | 6 | 0 | Case độc lập |
| [FLOW-061](./FLOW-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | [TD-061](../Test-Design/flows/TD-061-bao-cao-tong-quan-dieu-hanh-ai-report-nhat-ky-kiem-toan.md) | 7 | 1 | Case độc lập |
| [FLOW-062](./FLOW-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | [TD-062](../Test-Design/flows/TD-062-quan-tri-sieu-cap-toan-san-tenant-billing-credit-costs-jobs.md) | 8 | 2 | Case độc lập |
| [FLOW-063](./FLOW-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | [TD-063](../Test-Design/flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md) | 7 | 1 | [E01](../Test-Design/SCENARIOS.md#scenario-e01) |
| [FLOW-064](./FLOW-064-workspace-loi-moi-thanh-vien-work-only.md) | [TD-064](../Test-Design/flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md) | 8 | 1 | [E04](../Test-Design/SCENARIOS.md#scenario-e04) |
| [FLOW-065](./FLOW-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | [TD-065](../Test-Design/flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md) | 8 | 1 | [E04](../Test-Design/SCENARIOS.md#scenario-e04) |
| [FLOW-066](./FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | [TD-066](../Test-Design/flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) | 7 | 1 | [E05](../Test-Design/SCENARIOS.md#scenario-e05), [E06](../Test-Design/SCENARIOS.md#scenario-e06) |
| [FLOW-067](./FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | [TD-067](../Test-Design/flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) | 9 | 1 | [E04](../Test-Design/SCENARIOS.md#scenario-e04), [E13](../Test-Design/SCENARIOS.md#scenario-e13) |
| [FLOW-068](./FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | [TD-068](../Test-Design/flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) | 7 | 1 | [E06](../Test-Design/SCENARIOS.md#scenario-e06) |
| [FLOW-069](./FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | [TD-069](../Test-Design/flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) | 7 | 0 | Case độc lập |
| [FLOW-070](./FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | [TD-070](../Test-Design/flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) | 8 | 1 | [E13](../Test-Design/SCENARIOS.md#scenario-e13) |
| [FLOW-071](./FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | [TD-071](../Test-Design/flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) | 8 | 1 | [E13](../Test-Design/SCENARIOS.md#scenario-e13) |
| [FLOW-072](./FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | [TD-072](../Test-Design/flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) | 7 | 1 | Case độc lập |
| [FLOW-073](./FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | [TD-073](../Test-Design/flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) | 7 | 1 | [E06](../Test-Design/SCENARIOS.md#scenario-e06) |
| [FLOW-074](./FLOW-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | [TD-074](../Test-Design/flows/TD-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md) | 7 | 0 | [E04](../Test-Design/SCENARIOS.md#scenario-e04) |
| [FLOW-075](./FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | [TD-075](../Test-Design/flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) | 9 | 1 | [E05](../Test-Design/SCENARIOS.md#scenario-e05), [E06](../Test-Design/SCENARIOS.md#scenario-e06), [E13](../Test-Design/SCENARIOS.md#scenario-e13) |
| [FLOW-076](./FLOW-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | [TD-076](../Test-Design/flows/TD-076-nguon-lead-chi-so-quang-cao-thu-cong-campaign-legacy.md) | 6 | 0 | Case độc lập |
| [FLOW-077](./FLOW-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | [TD-077](../Test-Design/flows/TD-077-trang-cong-khai-chinh-sach-meta-xoa-du-lieu.md) | 6 | 0 | Case độc lập |
| [FLOW-078](./FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | [TD-078](../Test-Design/flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) | 6 | 0 | [E15](../Test-Design/SCENARIOS.md#scenario-e15) |
| [FLOW-079](./FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | [TD-079](../Test-Design/flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) | 7 | 1 | [E15](../Test-Design/SCENARIOS.md#scenario-e15) |
| [FLOW-080](./FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) | [TD-080](../Test-Design/flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md) | 6 | 0 | [E15](../Test-Design/SCENARIOS.md#scenario-e15) |
| [FLOW-081](./FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) | [TD-081](../Test-Design/flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md) | 6 | 0 | [E15](../Test-Design/SCENARIOS.md#scenario-e15) |
| [FLOW-082](./FLOW-082-content-seo-hang-loat-import-lich-dang.md) | [TD-082](../Test-Design/flows/TD-082-content-seo-hang-loat-import-lich-dang.md) | 6 | 0 | Case độc lập |
| [FLOW-083](./FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) | [TD-083](../Test-Design/flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md) | 6 | 0 | [E15](../Test-Design/SCENARIOS.md#scenario-e15) |
| [FLOW-084](./FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) | [TD-084](../Test-Design/flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md) | 6 | 0 | [E15](../Test-Design/SCENARIOS.md#scenario-e15) |
| [FLOW-085](./FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) | [TD-085](../Test-Design/flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md) | 6 | 0 | [E16](../Test-Design/SCENARIOS.md#scenario-e16) |
| [FLOW-086](./FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | [TD-086](../Test-Design/flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) | 6 | 0 | [E16](../Test-Design/SCENARIOS.md#scenario-e16) |

[Bảng quyết định và dữ liệu biên](../Test-Design/DESIGN-MATRICES.md) · [Rà soát và phần bổ sung](../Test-Design/REVIEW-2026-12-10.md) · [Mẫu ghi kết quả](../Test-Design/TEST-RUN-TEMPLATE.md)

Không có scenario riêng không đồng nghĩa đã phủ E2E hoặc không cần E2E; các case độc lập vẫn là regression chính. Lỗi assertion thật giữ FAILED; chỉ hậu duệ requiresPass mất điều kiện mới BLOCKED.
