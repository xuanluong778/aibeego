# Báo cáo triển khai Prompt 0 và hạng mục 1 — Chuẩn hóa thực thi

Ngày: 15/12/2026, múi giờ Asia/Saigon.

**Kết quả: hoàn tất phạm vi sửa source của Prompt 1.1 → 1.2 → 1.3; các gate cuối PASS và cleanup được xác minh riêng. Chưa deploy production, chưa gọi provider thật.**

## 1. Kết quả theo từng prompt

| Prompt | Công việc | Kết quả |
|---|---|---|
| 0 | Đọc AGENTS/Test Lab, chụp baseline, bảo toàn thay đổi người dùng, không deploy/gửi thật | Áp dụng xuyên suốt |
| 1.1 | Kiểm kê Autopilot, Facebook, email, Messenger/Zalo và quảng cáo; phân biệt queue/draft/provider receipt | 6/6 PASS; cleanup PASS trước khi bắt đầu 1.2 |
| 1.2 | Contract trạng thái, bỏ thành công giả, sửa approval tổng, dry-run và endpoint chưa hỗ trợ | 21/21 PASS, bao gồm typecheck; cleanup PASS trước khi bắt đầu 1.3 |
| 1.3 | Receipt, chống lặp, timeout/lỗi persistence, che log; kiểm đường gửi trực tiếp và PostgreSQL thật | 30/30 source/fixture + 1/1 PostgreSQL PASS; cleanup PASS |

58 lượt kiểm tra trong bốn bộ cuối; không phải 58 ca nghiệp vụ độc lập hoàn toàn, không phải 618/688 case thiết kế. Những lần chạy lại không được cộng thành tính năng đã nghiệm thu thêm.

## 2. Hành vi đã sửa

- Autopilot chỉ tăng `executed` khi dịch vụ xác nhận đúng tài nguyên và trạng thái hoàn tất. Giữ nháp, hoãn Facebook, chưa hỗ trợ quảng cáo/phễu, thiếu entity và xếp lịch đều không được tính là đã gửi/đăng.
- Kết quả có trạng thái chi tiết và reasonCode; giữ các giá trị result/status cũ để client hiện tại xử lý. Xếp lịch/queue có counter riêng; không giả provider/job id cho thao tác nội bộ.
- Approval không còn luôn COMPLETED. Lỗi/bị chặn/chưa hỗ trợ/không rõ kết quả → FAILED; tác vụ chờ xử lý → QUEUED; chỉ nháp/hoãn → APPROVED. COMPLETED chỉ khi các hành động đều hoàn tất có xác nhận. Không khởi động outcome loop nếu chưa có hành động đã thực sự bắt đầu.
- Approval không chứa asset không còn được diễn giải thành cho phép toàn bộ asset.
- Mỗi thao tác Autopilot có operationId theo tổ chức/mission/approval/asset/action, receipt thời gian và nguồn xác nhận. BEFORE/AFTER có mã để đối chiếu.
- Claim lưu bền vững trước hành động; Prisma/PostgreSQL kiểm cạnh tranh bằng điều kiện metadata. Replay dùng receipt cũ; claim dở dang, timeout, thiếu chứng cứ hoặc lỗi lưu kết quả không tự thực hiện lại.
- Lỗi ghi after-log sau khi receipt đã lưu không làm gọi lại hành động hoặc tăng cả executed và failed.
- Metadata/log mới che token, credential, URL, email và SĐT trong dữ liệu lỗi; không ghi raw credential vào receipt.
- Messenger/Zalo dry-run ghi SKIPPED + DRY_RUN, không ghi SENT/sentAt/providerMessageId hoặc lastOutboundAt; mã mô phỏng dùng trường riêng.
- Gửi messaging live thiếu messageId, timeout hoặc 5xx được giữ để đối soát, không tự gửi lại. Đường có messageId vẫn ghi SENT, không suy diễn DELIVERED/READ.
- Email có claim chống worker gửi đồng thời. Timeout, thiếu messageId hoặc mất lưu kết quả giữ dấu cần đối soát và tạm dừng chiến dịch. Provider từ chối rõ ràng vẫn xử lý FAILED. Lỗi follow-up sau khi email SENT không làm mất receipt/gửi lại.
- Facebook đăng ngay, đăng theo lịch và worker giữ PUBLISHING kèm RECONCILIATION_REQUIRED khi kết quả chưa rõ, chặn đăng lại. Lỗi publish log sau khi post receipt đã lưu không làm mất PUBLISHED hoặc đăng lặp.
- `AiAdsManagerService.publishDraft` không còn đổi DB sang PUBLISHED khi chưa có adapter provider. `sendReport` không còn ghi lastSentAt hoặc báo đã enqueue khi chưa có queue/provider thực.

**Thay đổi có chủ đích ở API chưa có thực thi:** hai thao tác Ads trên trả HTTP 400 theo cơ chế lỗi hiện có, với code `ADS_PUBLISH_UNSUPPORTED` / `ADS_EMAIL_REPORT_UNSUPPORTED`, thay cho phản hồi thành công không có hành động thật. Route và DTO không đổi. Không tự nối live Ads/email, tăng ngân sách hoặc gửi thật để làm trạng thái thành công.

## 3. Bảo toàn hệ thống hiện tại

- 759 file trong `apps/web/src`, gồm trang chủ, khớp SHA-256 baseline chụp trước nhiệm vụ. Không sửa bố cục, CSS, component hoặc luồng UI.
- Schema Prisma khớp baseline; không migration hay sửa binaryTargets/client ứng dụng.
- Không chỉnh billing/credit/quota, không thay quyền hoặc mở guardrail gửi tin/quảng cáo.
- Giữ các thay đổi sẵn có của người dùng. Hai file auto-post vốn đã thay đổi được chỉnh thêm theo các hunk riêng, không thay bằng HEAD hoặc reset.
- Không deploy/restart website, không gửi tin/email/đăng bài thật, không restore DB website.

## 4. Bằng chứng kiểm thử cuối

Mở Test Lab: <http://127.0.0.1:4318>, chọn các suite có tiền tố **Chuẩn hóa thực thi**.

| Bộ kiểm thử | Run | Kết quả chức năng | Cleanup | Bằng chứng JSON |
|---|---|---|---|---|
| execution-inventory | 0ca450cf7515 | 6/6 PASS | PASS | [Chi tiết](http://127.0.0.1:4318/api/runs/0ca450cf7515) |
| execution-contract | dd3839bb854b | 21/21 PASS | PASS | [Chi tiết](http://127.0.0.1:4318/api/runs/dd3839bb854b) |
| execution-evidence | 2b92006f8ae2 | 30/30 PASS | PASS | [Chi tiết](http://127.0.0.1:4318/api/runs/2b92006f8ae2) |
| execution-postgres | 69d8272d4c41 | 1/1 PASS | PASS | [Chi tiết](http://127.0.0.1:4318/api/runs/69d8272d4c41) |

Input, expected, actual, assertion, setup/teardown và log lưu tại `tmp/test-lab/<runId>/runner/`. Expected được xác định trước khi chạy. Typecheck không emit output hoặc bỏ diagnostic; đây không phải full production build.

PostgreSQL gate dùng engine TypeScript hiện tại + Prisma delegate thật trên bảng asset trong PostgreSQL16 mới. Hai lần chạy đồng thời chỉ tạo một side effect fixture; replay giữ operationId; claim mô phỏng crash không thực hiện lại. Mission, provider và dịch vụ domain là fixture: không phải toàn bộ tích hợp CRM/Ads/email trên DB thật.

### Lịch sử lỗi được giữ nguyên

- `0168d0253709`: FAILED do adapter chưa phân giải đường dẫn shared/dist; bổ sung ánh xạ tới source thực, không bỏ diagnostic/đổi expected. Cleanup PASS.
- `780d251998ae`: FAILED do adapter chưa phân giải type export subpath của dependency AWS/Smithy khi kiểm thêm email worker; sửa resolver đọc declaration thật. Cleanup PASS.
- `e5c7d02bbd4a`, `c7923f6fe278`: FAILED khi dựng môi trường PG do port internal network và pnpm junction trong backup. Cleanup PASS.
- `d5f4b8f3c39d`: FAILED vì thiếu Windows query engine. Cleanup ban đầu FAILED; đã chạy cleanup-only qua Test Lab, xác minh container/network/temp không còn và ghi cleanup PASS. **Kết quả test vẫn FAILED.** Không chạy lại test để giả cleanup.
- Các lượt source 18/27 case là lịch sử ở thời điểm chưa bổ sung đầy đủ regression cuối; không ghi chúng là đã chạy 30 case.

## 5. Cleanup và baseline

- Fixture source dùng bộ nhớ và thư mục tạm riêng; finally xóa và kiểm tra ngay cả khi assertion lỗi.
- PostgreSQL dùng container/network có label runId riêng, dữ liệu tmpfs, host port chỉ bind 127.0.0.1. Teardown kiểm label trước khi xóa và xác nhận baseline không có tài nguyên thuộc run.
- Kiểm tra cuối không còn container/network mang label `aibeego.execution.run`.
- Test Lab được giữ chạy để người dùng xem báo cáo. Evidence và cache công cụ không phải dữ liệu DB test cần xóa.
- Native Prisma engine Windows đúng commit được tải bằng downloader có checksum, giữ tại `tmp/execution-standardization/engines`; không chứa dữ liệu khách hay thay client/schema ứng dụng.

## 6. File chính

- `apps/api/src/marketing-autopilot/orchestrator/execution-outcome.ts` — contract, receipt và che log mới.
- `apps/api/src/marketing-autopilot/orchestrator/marketing-autopilot-execution-engine.service.ts` — kết quả thực, claim/replay và receipt.
- `apps/api/src/marketing-autopilot/orchestrator/marketing-mission-orchestrator.service.ts` — trạng thái approval/mission/project, outcome loop và log.
- `apps/api/src/marketing-autopilot/compat/domain-stubs.ts` — khai báo rõ chưa hỗ trợ live.
- `apps/api/src/ai-ads-manager/ai-ads-manager.service.ts` — không giả publish/send report.
- `apps/api/src/auto-post/auto-post.service.ts` và `apps/worker/src/processors/auto-post.ts` — giữ receipt/claim khi lỗi log hoặc kết quả chưa rõ.
- `apps/worker/src/processors/messaging-send.ts` — dry-run và kết quả gửi chưa rõ.
- `apps/worker/src/processors/email-campaign-send.ts` — claim, receipt và dừng gửi lại chưa đối soát.
- `scripts/test-lab/execution-standardization*`, `catalog.cjs`, `README.md` — adapter/evidence/recovery và hướng dẫn.

## 7. Giới hạn và phần chưa triển khai

- Chưa kiểm chứng provider thật, quyền Meta/Zalo thực, inbox delivery hoặc production runtime.
- Chưa chạy full app build, toàn bộ regression của dự án hay 618/688 case thiết kế. Không dùng kết quả source/fixture để thay cho các mục này.
- Chưa thêm đối soát provider tự động hoặc giao diện giải quyết UNKNOWN. Cơ chế hiện tại giữ bằng chứng và chặn thử lại cho đến khi kết quả được xác minh.
- Không sửa ngược trạng thái lịch sử trên DB website. Receipt cũ không đủ chứng cứ không tự coi là đã hoàn tất để chạy lại.
- Các adapter Autopilot chưa hỗ trợ live vẫn giữ nguyên giới hạn; hạng mục này chuẩn hóa sự thật, không triển khai các tích hợp live mới.
- Chưa thực hiện hạng mục 2–13 hoặc thay đổi trang chủ.

Tài liệu bổ sung: `01-inventory.md`, `inventory.json`, `02-contract.md`, `03-evidence.md`, `baseline-ui-schema.json`, `changed-source.json` trong cùng thư mục.
