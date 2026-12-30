# Kết quả thực thi audit Builder

Chốt lúc 2026-12-30T08:59:38.469Z. **Tổng thể: FAILED; chưa nghiệm thu toàn bộ Builder.**

45 lượt chạy / 42 suite khác nhau: 23 lượt suite PASS, 22 FAILED. Cleanup **45/45 PASS**, ghi riêng với kết quả chức năng.

Tính theo lượt case/nhóm thực thi (có chạy lại): expected 228; đã bắt đầu 203; PASS 172; FAILED 31; chưa tới 25; 459 assertion. Có 198 case ID khác nhau. Các con số này không phải717/688/618/315 case thiết kế; không dùng làm branch-coverage %.

Các FAILED gồm lỗi sản phẩm đã tái hiện, rủi ro source và oracle/selector cũ. Xem REPORT.md để phân loại; không tự đổi chúng thành PASS trong bảng dưới. Case phía sau lỗi đầu có thể chưa chạy.

| Suite | Run / bằng chứng web | Kết quả | PASS | FAILED | Chưa tới | Cleanup |
| --- | --- | --- | ---: | ---: | ---: | --- |
| landing-page-phase1-p0 | [117b835ed437](http://127.0.0.1:4439/api/runs/117b835ed437/summary) | FAILED | 4 | 2 | 0 | PASS |
| landing-page-phase1-p1 | [92c4287f988e](http://127.0.0.1:4439/api/runs/92c4287f988e/summary) | PASS | 6 | 0 | 0 | PASS |
| landing-page-nested-columns | [1ef33936df16](http://127.0.0.1:4439/api/runs/1ef33936df16/summary) | PASS | 6 | 0 | 0 | PASS |
| landing-page-phase2-subtree-source | [39edbb80e887](http://127.0.0.1:4439/api/runs/39edbb80e887/summary) | FAILED | 1 | 1 | 1 | PASS |
| landing-page-phase2-lock-source | [d6aa5e80382c](http://127.0.0.1:4439/api/runs/d6aa5e80382c/summary) | PASS | 3 | 0 | 0 | PASS |
| landing-page-phase2-interaction-source | [b902a4dfd114](http://127.0.0.1:4439/api/runs/b902a4dfd114/summary) | PASS | 3 | 0 | 0 | PASS |
| landing-page-phase2-history-source | [87fa7bf72065](http://127.0.0.1:4439/api/runs/87fa7bf72065/summary) | PASS | 3 | 0 | 0 | PASS |
| landing-page-phase2-library-source | [3659656d0f92](http://127.0.0.1:4439/api/runs/3659656d0f92/summary) | PASS | 3 | 0 | 0 | PASS |
| landing-page-unit | [8fe58e66e3c0](http://127.0.0.1:4439/api/runs/8fe58e66e3c0/summary) | PASS | 57 | 0 | 0 | PASS |
| lp-rows-directional | [822c219c1f69](http://127.0.0.1:4439/api/runs/822c219c1f69/summary) | PASS | 8 | 0 | 0 | PASS |
| lp-rows-catalog | [0ced439c798c](http://127.0.0.1:4439/api/runs/0ced439c798c/summary) | PASS | 4 | 0 | 0 | PASS |
| lp-flatsome-local-ui | [69aa54a525f0](http://127.0.0.1:4439/api/runs/69aa54a525f0/summary) | PASS | 14 | 0 | 0 | PASS |
| lp-builder-audit-source | [72588b37041f](http://127.0.0.1:4439/api/runs/72588b37041f/summary) | FAILED | 1 | 6 | 0 | PASS |
| landing-page-builder-ux | [872b1ec671ed](http://127.0.0.1:4439/api/runs/872b1ec671ed/summary) | PASS | 4 | 0 | 0 | PASS |
| landing-page-nested-columns-ui | [f6ec118cf563](http://127.0.0.1:4439/api/runs/f6ec118cf563/summary) | FAILED | 2 | 2 | 0 | PASS |
| landing-page-equal-columns | [aa0769a9f93e](http://127.0.0.1:4439/api/runs/aa0769a9f93e/summary) | FAILED | 0 | 1 | 0 | PASS |
| landing-page-text-resize | [256d69eca6ea](http://127.0.0.1:4439/api/runs/256d69eca6ea/summary) | FAILED | 0 | 1 | 0 | PASS |
| landing-page-section-height | [dd393b8b4e80](http://127.0.0.1:4439/api/runs/dd393b8b4e80/summary) | FAILED | 0 | 1 | 0 | PASS |
| landing-page-phase2-interaction-ui | [7c1f0e278c86](http://127.0.0.1:4439/api/runs/7c1f0e278c86/summary) | FAILED | 1 | 1 | 8 | PASS |
| landing-page-phase2-lock-ui | [f0e70cd2446f](http://127.0.0.1:4439/api/runs/f0e70cd2446f/summary) | PASS | 3 | 0 | 0 | PASS |
| landing-page-phase2-history-ui | [e11673915235](http://127.0.0.1:4439/api/runs/e11673915235/summary) | FAILED | 1 | 1 | 4 | PASS |
| landing-page-phase2-save-ui | [d95c17d99b5f](http://127.0.0.1:4439/api/runs/d95c17d99b5f/summary) | FAILED | 0 | 1 | 6 | PASS |
| landing-page-phase2-responsive-ui | [f7ae9c37b371](http://127.0.0.1:4439/api/runs/f7ae9c37b371/summary) | PASS | 5 | 0 | 0 | PASS |
| landing-page-phase2-subtree-ui | [fd285761fdb6](http://127.0.0.1:4439/api/runs/fd285761fdb6/summary) | FAILED | 0 | 1 | 2 | PASS |
| landing-page-phase2-library-ui | [b3435b762fb3](http://127.0.0.1:4439/api/runs/b3435b762fb3/summary) | FAILED | 0 | 1 | 1 | PASS |
| landing-page-phase2-publish-builder-ui | [0f04ce967e91](http://127.0.0.1:4439/api/runs/0f04ce967e91/summary) | PASS | 2 | 0 | 0 | PASS |
| landing-page-phase2-publish-ui | [b31b51adad25](http://127.0.0.1:4439/api/runs/b31b51adad25/summary) | FAILED | 2 | 1 | 1 | PASS |
| lp-builder-audit-ui | [74563c2fcf42](http://127.0.0.1:4439/api/runs/74563c2fcf42/summary) | FAILED | 1 | 3 | 0 | PASS |
| lp-builder-audit-resize | [0cd7187df04c](http://127.0.0.1:4439/api/runs/0cd7187df04c/summary) | FAILED | 0 | 1 | 0 | PASS |
| lp-builder-audit-pack | [3b1140da65d6](http://127.0.0.1:4439/api/runs/3b1140da65d6/summary) | FAILED | 0 | 1 | 0 | PASS |
| lp-rows-layout-ui | [61e828be5c62](http://127.0.0.1:4439/api/runs/61e828be5c62/summary) | PASS | 7 | 0 | 0 | PASS |
| lp-rows-native-ui | [1758581d4095](http://127.0.0.1:4439/api/runs/1758581d4095/summary) | PASS | 4 | 0 | 0 | PASS |
| landing-page-phase2-save-extra-ui | [e4ad8ff0310f](http://127.0.0.1:4439/api/runs/e4ad8ff0310f/summary) | FAILED | 1 | 1 | 1 | PASS |
| landing-page-phase2-interaction-detail-ui | [bd582c5c6ae5](http://127.0.0.1:4439/api/runs/bd582c5c6ae5/summary) | PASS | 1 | 0 | 0 | PASS |
| landing-page-phase2-history-inline-ui | [9305f1be1166](http://127.0.0.1:4439/api/runs/9305f1be1166/summary) | PASS | 1 | 0 | 0 | PASS |
| landing-page-phase2-history-group-ui | [4381ed1851cc](http://127.0.0.1:4439/api/runs/4381ed1851cc/summary) | PASS | 1 | 0 | 0 | PASS |
| landing-page-phase2-publish-http | [06d56dfa7491](http://127.0.0.1:4439/api/runs/06d56dfa7491/summary) | PASS | 7 | 0 | 0 | PASS |
| landing-page-phase2-preflight | [30cc8de27b9e](http://127.0.0.1:4439/api/runs/30cc8de27b9e/summary) | PASS | 4 | 0 | 0 | PASS |
| landing-page-phase2-data-http | [de0cceae43d4](http://127.0.0.1:4439/api/runs/de0cceae43d4/summary) | FAILED | 2 | 1 | 1 | PASS |
| landing-page-phase2-template-http | [12b8c5aa70fb](http://127.0.0.1:4439/api/runs/12b8c5aa70fb/summary) | PASS | 4 | 0 | 0 | PASS |
| landing-page-phase2-save-http | [bee0a2b2e065](http://127.0.0.1:4439/api/runs/bee0a2b2e065/summary) | PASS | 6 | 0 | 0 | PASS |
| lp-builder-audit-drag | [b9ffce42fb6d](http://127.0.0.1:4439/api/runs/b9ffce42fb6d/summary) | FAILED | 0 | 1 | 0 | PASS |
| lp-builder-audit-resize | [8c84fa26eae4](http://127.0.0.1:4439/api/runs/8c84fa26eae4/summary) | FAILED | 0 | 1 | 0 | PASS |
| lp-builder-audit-resize | [4ec49843206c](http://127.0.0.1:4439/api/runs/4ec49843206c/summary) | FAILED | 0 | 1 | 0 | PASS |
| lp-builder-audit-drag | [54e515fa7fa3](http://127.0.0.1:4439/api/runs/54e515fa7fa3/summary) | FAILED | 0 | 1 | 0 | PASS |

## Baseline cuối và cleanup

- Mã nguồn sản phẩm/config so với đầu audit: **UNCHANGED** (hash; không xuất giá trị env).
- 58 service cố định: **UNCHANGED**.
- Cleanup từng suite: **PASS**. Browser/container/network/dữ liệu fixture được xác nhận trong event cleanup của từng run; không restore đè DB website.
- Không có whole-DB digest trước tất cả suite: không tuyên bố DB website bit-for-bit unchanged; bằng chứng an toàn là fixture/DB cô lập và không có đường ghi vào website trong adapter.
- Chỉ giữ server báo cáo Test Lab4439 để người dùng xem.

## Suite đăng ký nhưng chưa gọi

Không có suite chưa gọi trong danh sách audit đã chọn. Điều này không có nghĩa mọi adapter của repository hoặc mọi case thiết kế đã chạy.

[Chi tiết case, input, expected, actual](CASE-LEDGER.json) · [Tổng hợp máy đọc](EXECUTION-SUMMARY.json) · [Inventory nguồn](SOURCE-INVENTORY.json) · [Báo cáo ưu tiên lỗi](REPORT.md)
