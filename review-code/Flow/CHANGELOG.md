# Cập nhật Flow/test design

## 12/12/2026 — Content SEO, website và Content Ads Studio

- Thêm FLOW-078–086, giữ nguyên mã/tên 77 Flow cũ; tách SEO khỏi social và FacebookPolicy legacy. Sửa mô tả FLOW-038 không còn cam kết Meta duyệt, bổ sung cửa nhận nháp cho Auto Post/Ads.
- Đồng bộ toàn bộ danh mục page, HTTP controller, service/tác vụ nền, line link và API contract datasets bằng công cụ inventory hiện hành. Độ phủ danh mục không phải độ phủ nhánh đã chạy.
- Thêm 45 case nghiệp vụ, 9 contract tham số hóa và E15/E16 gồm 16 bước: 688 ID thiết kế, giữ đủ 618 ID trước đợt này. Tất cả case mới DESIGNED/NOT_IMPLEMENTED; không nhập kết quả regression lịch sử thành PASS.
- Ghi rõ lưu URL khác đăng tự động, provider SEO khác ví credit nền tảng, map lưu dạng knowledge document, scheduler SEO nằm ở API, snapshot khác backup DB và risk Ads khác coverage.
- Rà soát chi tiết, trạng thái automation và bằng chứng kiểm tra tài liệu: [REVIEW-2026-12-12](../Test-Design/REVIEW-2026-12-12.md).

## Lịch sử 10/12/2026

## Sau khi sửa bảo mật mục 5–9

Bổ sung chặn phiên khi tổ chức/nhân viên bị ngừng, thu hồi credential cùng transaction với đổi mật khẩu/offboard, từ chối slug LP mơ hồ, bắt buộc quyền sửa chi nhánh và quota Redis dùng chung có TTL/trần lưu trữ. 17 nhóm hồi quy mới, 4 kiểm thử Lua và 11 nhóm cũ đạt cục bộ; không coi đây là PASS của 618 ID thiết kế. Xem [báo cáo 5–9](../SECURITY-FIXES-5-9-2026-12-10.md). Không triển khai hoặc tác động DB thật.

## Sau khi sửa bảo mật mục 1–4

Đóng đăng ký trực tiếp bỏ qua OTP, bảo vệ CSS Landing Page, thu hẹp dữ liệu User/hợp đồng trong hồ sơ nhân sự và chuyển file HR sang API tải có xác thực. Cập nhật mô tả FLOW-003/054; đồng bộ bảng nguồn và contract datasets thành **935 khai báo HTTP / 995 liên kết operation–Flow**. 11 nhóm regression cục bộ đạt; đây là kết quả riêng, không chuyển 618 ID thiết kế sang PASS. Xem [báo cáo sửa 1–4](../SECURITY-FIXES-1-4-2026-12-10.md).

## Đợt rà soát tài liệu ban đầu trong cùng ngày

Giữ nguyên 77 Flow và 514 ID test cũ. Bổ sung 55 case nghiệp vụ cho 42 Flow và 8 scenario E07–E14 gồm 49 bước: tổng 618 mã case, 14 scenario. Thêm mục 9 liên kết test design vào từng Flow, [flow test case](./TEST-CASE-FLOWS.md), [bảng thiết kế](../Test-Design/DESIGN-MATRICES.md), [mẫu kết quả](../Test-Design/TEST-RUN-TEMPLATE.md) và [báo cáo rà soát](../Test-Design/REVIEW-2026-12-10.md).

Hiệu chỉnh mô tả health/ready, template bulk/dedupe/partial result, phạm vi merge customer, giới hạn thu/hoàn POS và quy tắc cent allocation từ source liên quan. Đồng bộ lại line reference/API trace; kiểm kê vẫn 934 khai báo HTTP, không phát sinh Flow nghiệp vụ mới.

Nguồn case bổ sung nằm ở `Test-Design/tools/supplements.py`; từng case có kỹ thuật thiết kế và sourceRefs. Generator và validator kiểm cả tham chiếu source mới, flow test case và các tài liệu bổ sung. Kết quả kiểm tra chi tiết ở [VALIDATION](../Test-Design/VALIDATION.md); chưa chạy API/E2E hay tác động DB/provider.

## Lịch sử: cập nhật Flow ngày 01/12/2026

## Phạm vi rà soát

Đối chiếu tài liệu cũ với working tree hiện tại: Next.js page/API routes, toàn bộ khai báo HTTP trong NestJS controllers, schema Prisma, các service liên quan và processor/scheduler. Bao gồm các file đang sửa hoặc chưa được Git theo dõi; không suy ra phiên bản này đã được triển khai trên máy chủ.

Giữ mã/tên file FLOW-001–062 để không làm hỏng tham chiếu. Bổ sung 15 Flow, tổng cộng 77. Mã Flow là định danh, không phải thứ tự nghiệp vụ bắt buộc.

## Flow mới

| Mã | Nội dung |
| --- | --- |
| 063 | Giới hạn phiên, challenge đăng nhập và thu hồi thiết bị |
| 064 | Workspace, lời mời, sức chứa thành viên, WORK_ONLY |
| 065 | ACL, phụ trách chính, reviewer, chuyển chủ |
| 066 | My Work, lịch, dashboard, inbox nhiều workspace |
| 067 | Tiếp nhận/từ chối, vướng, phụ thuộc, nghiệm thu |
| 068 | Mẫu, lịch lặp, sinh task theo ngày và chống trùng |
| 069 | Automation task, dry-run, điều kiện/cooldown |
| 070 | Chính sách AI, ngân sách, hỗ trợ task dạng bản nháp |
| 071 | Kế hoạch AI: sửa nháp, confirm, tạo nhiều task |
| 072 | Kỹ năng, tải việc, lịch sẵn sàng, phân công |
| 073 | Sự kiện CRM/Sales → task từ mẫu |
| 074 | Báo cáo snapshot, nhận xét AI, lịch gửi theo ACL từng người |
| 075 | Vận hành workspace, durable outbox, công tắc, phục hồi chủ |
| 076 | Nguồn lead, chỉ số quảng cáo nhập tay, Campaign legacy |
| 077 | Public, chính sách, callback Meta deauthorize/data-deletion |

Mục lục liên kết từng file nằm tại [README](./README.md).

## Các mô tả cũ được sửa

- FLOW-002/009: vai trò chuẩn, schema/migration mới, phân biệt RBAC, tenant, entitlement và ACL.
- FLOW-003: verify OTP đã tạo tài khoản/cấp token, không nối thêm bước register; có nhánh đăng ký cộng tác.
- FLOW-004/006: bổ sung quản lý phiên/thiết bị và nhánh challenge.
- FLOW-010/011: giao diện gói hiện tại, scheduled subscription, credit tháng lazy refresh, reserve/commit/release và biên kỳ.
- FLOW-019: phân biệt model/dữ liệu lựa chọn với CRUD chưa tìm thấy trong source.
- FLOW-021/036: xuất lô ưu tiên hạn dùng FEFO; giữ tên file lịch sử để bảo toàn liên kết.
- FLOW-023/024/026/027: quản trị template/version, section/element/inspector, responsive, motion, preview/public/cache và trang QA.
- FLOW-028–037: thêm CRUD/lọc/chi tiết, phân biệt trạng thái lịch hẹn, đơn dịch vụ, đơn bán lẻ, thu/hoàn/trả và idempotency.
- FLOW-032: trạng thái ARRIVED đúng schema; nhắc thủ công/scanner đang có nhánh ghi log simulated.
- FLOW-038–049: bổ sung các thao tác nội dung/quan điểm/tiêu đề, job URL/video, thư viện bài, campaign/audience/suppression, knowledge cũ và RAG, inbox/handoff.
- FLOW-051/052/053: hoa hồng xuất phát từ PaymentOrder billing đủ điều kiện; không mặc định đơn POS sinh hoa hồng hoặc payout tự ghi Expense.
- FLOW-054–058: bổ sung nghiệp vụ HRM, tách task CRUD khỏi vòng đời/ACL/cộng tác và sửa endpoint checklist/comment/file.
- FLOW-059: Finance dashboard và báo cáo Sales có nguồn/phép tính riêng; không mô tả tự hợp nhất mọi thu chi.
- FLOW-060/061: bỏ điều kiện phải có doanh thu/chạy hết các phân hệ mới mô phỏng hoặc xem báo cáo.
- FLOW-062: phân biệt quản trị toàn sàn với vận hành work của chủ workspace.

## Bảng đối chiếu và kiểm tra

[MATRIX-CODE.md](./MATRIX-CODE.md) là danh mục màn hình, API và file xử lý nền với Flow phụ trách. Mục 8 trong từng Flow có method/path đầy đủ và liên kết về khai báo source. Cách cập nhật:

```powershell
python review-code/Flow/tools/sync-coverage.py --check
# Sau khi đã đọc code và điều chỉnh ánh xạ nếu cần:
python review-code/Flow/tools/sync-coverage.py --write
python review-code/Flow/tools/sync-coverage.py --check
```

Kiểm tra tĩnh bao gồm mã Flow liên tục/không trùng, đủ mục 1–8, code fence, liên kết local, đối chiếu bảng với route/controller/processor hiện tại. Các kịch bản nghiệm thu trong Flow mới là checklist đề xuất, chưa được chạy API/E2E trong lần sửa tài liệu này.

Kết quả tại mốc cập nhật: **PASS** cho 77 Flow, 86 page routes, 1 Next API route, 76 file controller với 934 khai báo HTTP và 33 file xử lý nền/điểm vào dùng chung. `git diff --check -- review-code` không báo lỗi. Các endpoint đầy đủ được viết trong phần nội dung cũng được so lại với khai báo controller; số khai báo HTTP không đồng nhất với số endpoint runtime duy nhất.

Lần cập nhật này chỉ sửa tài liệu và công cụ kiểm tra độ phủ; không chạy migration/seed, không sửa code ứng dụng hoặc gọi các API ghi dữ liệu.
