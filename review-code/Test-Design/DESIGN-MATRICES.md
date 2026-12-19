# Kỹ thuật test design, bảng quyết định và bộ dữ liệu

Rà soát ngày **10/12/2026**. Dùng cùng [case từng Flow](./README.md), [chuỗi test](./SCENARIOS.md) và [fixture/isolation](./EXECUTION-POLICY.md). Các bảng dưới là thiết kế; chưa có kết quả chạy sản phẩm.

## Bổ sung 12/12/2026: Content SEO và Content Ads Studio

Áp dụng FLOW-078–086; [case chi tiết](./REVIEW-2026-12-12.md) vẫn DESIGNED/NOT_IMPLEMENTED.

| Website / thông tin | Lưu site | Đăng tự động | Expected cần kiểm tra |
| --- | --- | --- | --- |
| WordPress mới, thiếu Application Password | Không qua create bằng credential | Không | Lỗi validation/service; không tạo site giả connected |
| WordPress có credential hoặc ghép nối hợp lệ | Theo kiểm tra kết nối | Có nhánh REST/HMAC | Owner, remote ID/status và lỗi provider đúng contract |
| Shopify/Haravan/Webcake/Wix/Webflow/Sapo/other | Có, URL hợp lệ | Chưa có connector | Không yêu cầu secret; warning/đăng thủ công, không Verified giả |
| Site/snapshot/project thuộc user khác | Không đọc/sửa ngoài quyền | Không | Không side effect và không lộ credential/content |
| Lịch WP chưa đến hạn hoặc đã hủy | Đã lưu schedule riêng | Không gửi tại thời điểm đó | Clock cố định, provider call count 0 |

| Điều kiện handoff Ads Studio | Expected |
| --- | --- |
| Check hết hạn hoặc input/asset hash đổi | Chặn, yêu cầu check lại |
| Target ads nhưng mode facebook_post | Chặn, yêu cầu kiểm ở mode meta_ads |
| High/prohibited | Chặn dù người dùng confirmed |
| Coverage chưa đủ | Chặn, không xem text không lỗi là media đã đạt |
| Review + đủ coverage + chưa xác nhận | Chặn, yêu cầu xem/xác nhận cảnh báo |
| Review + đủ coverage + xác nhận hoặc no_findings đủ coverage | Được chuyển nháp nếu các điều kiện còn lại đạt; không tự publish |
| Apply bản sửa hoặc sửa điều kiện ưu đãi | Check cũ stale hoặc mất xác nhận offer; phải kiểm lại/xác nhận lại |

Biên theo source Studio: tối đa 6 assets, chữ 20.000 ký tự, ảnh 10 MiB, file/video 25 MiB, video 180 giây, tối đa 24 frame; thử sát biên dưới/đúng/trên với namespace riêng. Redis TTL 86.400 giây: clock ngay trước/đúng/sau hạn. Không dùng mẫu video chỉ có một frame để suy ra đã kiểm thử đủ sampling/âm thanh. API Content SEO import multipart có trần 10 MiB; parser file và dữ liệu dòng cần fixture riêng.

## 1. Chuyển yêu cầu thành case kiểm chứng được

1. Đọc điều kiện, tác nhân, bước và ngoại lệ của Flow; kiểm tra DTO, guard, service và worker liên quan.
2. Chọn một hành động chính, actor, prestate và lớp kiểm thử. Phân biệt contract source hiện có với yêu cầu an toàn cần kiểm chứng. Một yêu cầu an toàn có thể phát hiện bug; không mặc định implementation đã đáp ứng.
3. Tách dữ liệu hợp lệ, không hợp lệ, rỗng, trùng, sai tenant, sai quyền và từng biên. Mỗi biến thể có context riêng.
4. Viết oracle trước khi gọi ứng dụng: response/status, số bản ghi, state/version, số tiền, ledger, movement, queue, file, cache hoặc external call tương ứng. Không dùng lại hàm implementation để tính expected.
5. Với UI kiểm tra dữ liệu hiển thị sau reload; với async kiểm tra trạng thái terminal và side effect. Một HTTP 2xx hoặc toast thành công chưa đủ để PASS.
6. Ghi evidence, thực hiện cleanup và báo lỗi setup/cleanup riêng. Adapter còn thiếu payload/status cụ thể phải giữ NOT_IMPLEMENTED.

Mỗi case bổ sung trong `tools/supplements.py` có `designTechniques`, `sourceRefs`, `layer`, `priority`, `reviewDate`. Manifest giữ ID cũ; kỹ thuật được gắn rõ cho case mới. Các case cũ vẫn cần chi tiết hóa adapter theo handler khi triển khai.

| Kỹ thuật | Cách dùng | Ví dụ case bổ sung |
| --- | --- | --- |
| EP | Một đại diện mỗi nhóm dữ liệu có hành vi khác nhau | TC-005-101: token đúng/sai mục đích; TC-023-102: folder/ZIP/gallery |
| BVA | n−1, n, n+1 với đơn vị rõ ràng | TC-003-101: millisecond; TC-035-102: VND; TC-023-105: số mẫu |
| DT | Kết hợp các điều kiện có thứ tự ưu tiên | TC-001-101, TC-065-101, TC-046-101 |
| ST | Chuyển hợp lệ, chuyển cấm, lặp và trạng thái terminal | TC-067-101, TC-068-101 |
| CONC | Hai actor/job cùng ghi một tài nguyên | TC-012-101, TC-035-101, TC-070-101 |
| FI | Dừng/lỗi tại điểm commit, lease hoặc worker xác định | TC-020-101, TC-071-101, TC-075-101 |
| SEC | Quyền, dữ liệu không tin cậy và truy cập chéo context | TC-009-101, TC-016-101, TC-047-101 |
| UI | Tương tác, focus, lỗi, cache và dữ liệu sau reload | TC-006-101, TC-023-108, TC-024-101, TC-066-101 |
| RECON | Tính expected từ bảng dữ kiện độc lập | TC-021-101, TC-037-101, TC-052-101 |

## 2. Bảng quyết định health/readiness

Nguồn: [HealthController](../../apps/api/src/health/health.controller.ts), [HealthService](../../apps/api/src/health/health.service.ts). Case TC-001-101/102. Giả định process API còn sống; tắt process thuộc test kết nối/hạ tầng khác.

| PostgreSQL | Redis | Heartbeat worker | GET health | GET ready |
| --- | --- | --- | --- | --- |
| Up | Up | Còn mới | 200, status=ok | 200, status=ready; worker=true |
| Up | Up | Thiếu/cũ/sai số | 200, status=ok | 200, status=ready; worker=false |
| Down | Up | Bất kỳ | 200, status=ok | 503, status=not_ready; postgres=false |
| Up | Down | Không đọc được | 200, status=ok | 503, status=not_ready; redis=false, worker=false |
| Down | Down | Không đọc được | 200, status=ok | 503, status=not_ready |

Heartbeat age 119999ms còn mới; age 120000ms và 120001ms là cũ do điều kiện `<120000`. Worker không nằm trong biểu thức quyết định readiness. Liveness xanh không chứng minh DB/queue sẵn sàng.

## 3. Bảng quyền nội dung WorkTask

Nguồn: [work-access.ts](../../apps/api/src/work-management/work-access.ts). Case TC-065-001/002/003/101. Actor đã xác thực, workspace/gói hợp lệ, role SALE hoặc WORK_MEMBER, không có quyền đọc rộng OWNER/HR/SUPER_ADMIN; các quan hệ không nêu trong hàng là không có.

| Actor/quan hệ | MANUAL | Read | Edit/tick | Review | Delete file | Quản lý checklist/members/ACL, archive/delete task |
| --- | --- | --- | --- | --- | --- | --- |
| Chủ task | NONE hoặc thiếu | Có | Có | Có | Có | Có |
| Assignee hoặc project EDIT | Thiếu | Có | Có | Không | Không | Không |
| Assignee hoặc project EDIT | VIEW | Có | Không | Không | Không | Không |
| Assignee hoặc project EDIT | NONE | Không | Không | Không | Không | Không |
| Người được chia sẻ, canDeleteFiles=false | EDIT | Có | Có | Không | Không | Không |
| Người được chia sẻ, canDeleteFiles=true | EDIT | Có | Có | Không | Có | Không |
| Watcher đơn thuần | Thiếu | Có | Không | Không | Không | Không |
| Reviewer được chỉ định | VIEW | Có | Không | Có | Không | Không |
| Reviewer được chỉ định | NONE | Không | Không | Không | Không | Không |
| Không quan hệ | Thiếu | Không | Không | Không | Không | Không |

Capability cho phép chưa đủ để chuyển trạng thái: lifecycle còn kiểm tra version, trạng thái, checklist, acceptance và dependency. Test bằng cả response capabilities và thao tác API thật; không chỉ so việc nút được ẩn.

## 4. Giá trị biên xác thực, credit và thu tiền

| Case | Fixture cố định | Dữ liệu từng invocation | Expected |
| --- | --- | --- | --- |
| TC-003-101 | OTP expiresAt=E, code đúng, chưa dùng | E−1ms / E / E+1ms | Hợp lệ / từ chối / từ chối; hai lần từ chối không tạo user/session |
| TC-003-102 | maxAttempts=5, code sai | attemptCount trước=3 / 4 | Sau=4 còn lượt / sau=5 invalidated; code đúng sau đó vẫn không dùng được |
| TC-010-101 | ACTIVE duy nhất, không gói kế tiếp, expiresAt=E | E−1ms / E / E+1ms | Còn hiệu lực / hết hạn / hết hạn |
| TC-011-101 | cost20, reserved0 | balance20 / 19 | Commit còn0 / từ chối trước provider |
| TC-035-102 | total200000, netPaid150000 | collect49999 / 50000 / 50001 | net199999 / net200000 / reject, không payment mới |

Nguồn: [AuthService](../../apps/api/src/auth/auth.service.ts), [BillingService](../../apps/api/src/billing/billing.service.ts), [SalesPaymentService](../../apps/api/src/sales/payment.service.ts). Đồng hồ được inject/process riêng; không đổi giờ máy. Các biên khác nhau có toán tử khác nhau: không suy quy tắc OTP cho mọi expiry trong hệ thống.

`amountPaid` POS là net sau các REFUND. API collect chặn vượt tổng đơn; API refund chặn vượt net đã thu. Trường `amountRefundable` ở serializer chi tiết đơn hiện tính phần vượt tổng đơn, nên không dùng nó làm oracle duy nhất của endpoint refund.

## 5. Phân bổ tiền và tồn kho bằng bảng tính tay

TC-037-101 dùng đơn vị tiền thập phân của utility, không gắn giả định mọi giá đều là số nguyên VND. Với ba dòng L1/L2/L3 giá1, discount1, ship0, return toàn bộ theo thứ tự này:

| Dòng | Merchandise | Discount share | Revenue reversal |
| --- | --- | --- | --- |
| L1 | 1.00 | 0.34 | 0.66 |
| L2 | 1.00 | 0.33 | 0.67 |
| L3 | 1.00 | 0.33 | 0.67 |
| Tổng | 3.00 | 1.00 | 2.00 |

[Utility hiện tại](../../apps/api/src/sales/sales-return-allocation.util.ts) phân phối cent theo phần lẻ lớn nhất; trường hợp bằng nhau giữ thứ tự dòng. Không lấy mô tả comment “dòng cuối” làm expected khi implementation đã có quy tắc khác. Preview không phải hoàn tiền hoặc nhập kho.

TC-021-101: A/B mỗi lô2 cùng hạn còn hiệu lực, A nhập trước B; C2 không hạn, D2 hết hạn. Xuất5 phải lấy A2+B2+C1, còn C1+D2. Đối chiếu cả tổng batch, movement và summary; không chỉ kiểm tra tồn cuối bằng3.

## 6. Messaging: window, quota, quiet hours và opt-out

Nguồn: [eligibility](../../packages/shared/src/messaging-eligibility.ts), [quiet hours](../../packages/shared/src/messaging-quiet-hours.ts). Đây là contract đang có trong repository; bảng không xác nhận chính sách mới nhất của Meta/Zalo.

| Dữ kiện | Trước biên | Đúng biên | Sau biên |
| --- | --- | --- | --- |
| Messenger từ inbound T, window24h, không utility fallback | T+24h−1ms: còn window | T+24h: còn window | +1ms: ngoài window |
| Zalo consult, window48h, không template/broadcast mode | T+48h−1ms: còn window | T+48h: còn window | +1ms: ngoài window |
| Quiet22:00–08:00 Việt Nam | 21:59: không quiet | 22:00: quiet | 08:00 ngày sau: không quiet |
| Flow daily limit L | count=L−1: chưa chạm | count=L: đã chạm | count=L+1: đã chạm |

Tách mỗi biên khỏi các điều kiện chặn khác. Sau đó dùng bảng kết hợp dưới cho TC-015-101/102, TC-046-101/102 và E09:

| Channel/token hợp lệ | Opt-out | Quiet | Window/mode/quota hợp lệ | Hành vi cần kiểm tra |
| --- | --- | --- | --- | --- |
| Có | Không | Không | Có | Cho phép đúng mode |
| Có | Có | Bất kỳ | Bất kỳ | Không gửi dù đã preview/queue trước đó |
| Có | Không | Có | Có | Không gửi trong quiet; defer/nextEligibleAt đúng ngày |
| Có | Không | Không | Không | Không gửi standard/consult vượt window; chỉ dùng fallback nếu đủ điều kiện của mode đó |
| Không | Không | Không | Có | Không gọi provider với connection/token không hợp lệ |

Nếu có nhiều điều kiện sai cùng lúc, khóa reason ưu tiên từ thứ tự kiểm tra của helper trước khi hiện thực adapter. Không nhận mọi reason tùy ý là PASS.

## 7. Template bulk: các tầng giới hạn và lỗi từng phần

Nguồn: [controller](../../apps/api/src/landing-pages/landing-pages.controller.ts), [pack parser](../../apps/api/src/landing-pages/template-pack.ts), [bulk parser](../../apps/api/src/landing-pages/template-pack-bulk.ts), [service](../../apps/api/src/landing-pages/landing-page-template-pack.service.ts). Case TC-023-101–108.

| Tầng | Giới hạn source | Bộ dữ liệu thiết kế |
| --- | --- | --- |
| Multipart bulk | Tối đa300 file, mỗi file256MiB | 299/300/301 file; file ở limit−1/limit/limit+1 bytes |
| ZIP collection | 16000 entries, tổng giải nén400MiB | Count/bytes ở n−1/n/n+1; không dùng ZIP hỏng để thử biên dung lượng |
| Logical templates sau dedupe | Tối đa300 | 299/300/301 slug; hơn300 bản vật lý **bên trong collection**, chỉ300 slug |
| Single pack ZIP | 20MiB, 40 entries, giải nén40MiB | Mỗi dimension n−1/n/n+1, giữ các dimension khác hợp lệ |
| Một asset | 8MiB | n−1/n/n+1 bytes, format hợp lệ |
| File HTML/HTM | 1500000 bytes | 1499999/1500000/1500001 bytes |

`MiB=1024×1024 bytes`; HTML dùng byte thập phân như source. Không kỳ vọng upload301 multipart file thành công chỉ vì dedupe ra ít mẫu hơn. Collection expand lỗi có thể trở thành một hàng error trong results; lỗi queue tổng có thể là BadRequest: adapter phải phân biệt hai đường này.

| Input | Expected logical/response |
| --- | --- |
| Folder S và ZIP S trong collection | Ưu tiên folder; một mẫu S |
| Hai pack cùng loại, cùng slug, fingerprint giống | Dedupe thành một |
| Hai pack cùng loại, cùng slug, fingerprint khác, không preference | Báo conflict trước khi ghi queue chưa giải quyết |
| Hai pack khác nội dung, preference chọn B | Chọn B theo alias hợp lệ |
| Hai pack tốt, một manifest JSON sai | Hai kết quả tốt và một error; total=created+updated+failed=3 |
| Tất cả file lỗi | UI báo thất bại, không thông báo hoàn tất thành công |

Không suy `results.total` luôn bằng số file upload, ZIP con hay thư mục. Đếm logical template và lỗi expansion theo từng đường thực tế.

## 8. State transition và kiểm thử tranh chấp

Work lifecycle: NEW → IN_PROGRESS → PENDING_REVIEW → DONE; từ PENDING_REVIEW có REQUEST_FIX → NEEDS_FIX → SUBMIT_REVIEW → PENDING_REVIEW. Mọi mũi tên còn cần ACL/version/gates; không có quyền chuyển tùy ý chỉ vì trạng thái xuất hiện trong sơ đồ.

TC-067-101 đối chiếu revisionCount/history qua một vòng yêu cầu sửa. TC-071-101 kiểm tra hash đã duyệt trước khi tạo task. TC-075-101 kiểm tra worker hết lease không được ack/fail token mới.

| Điểm tranh chấp | Cách điều khiển | Oracle tối thiểu |
| --- | --- | --- |
| Cancel order và webhook | Barrier trước hai transaction, thử hai thứ tự commit | PaymentTransaction không mất; không kích hoạt hai lần/activate sau cancel ngoài state guard |
| Collect và refund POS | Hai request/key riêng vào cùng order lock | Net bằng tổng PAYMENT−REFUND; amountDue đúng; status theo hành động commit cuối |
| Hai request AI, budget chỉ đủ một | Giữ provider stub bằng barrier | Tính cả khoản giữ/RUNNING; không hai lần tiêu cùng phần budget |
| Worker A hết lease, B đã claim | Virtual clock + tokenA/tokenB, response A trả muộn | A không ack/fail hoặc ghi đè lease B; idempotency nghiệp vụ vẫn phải kiểm riêng |
| Takeover trong lúc AI đang gọi | Giữ AI response, chuyển HUMAN, rồi trả response | AI cũ không gửi chồng; audit/message/cost phản ánh thực tế |

Không dùng sleep tùy ý để “tạo đồng thời”. Gắn correlationId vào request, outbox và stub calls; chỉ chờ điều kiện hữu hạn. DB idempotency không tự chứng minh exactly-once external delivery.

## 9. UI, tương thích và dữ liệu lớn

Ma trận smoke ban đầu dưới đây không tuyên bố phủ mọi cặp cấu hình. Ghi chính xác browser/OS/build trong kết quả; giả lập viewport không chứng minh trình duyệt mobile thật.

| Nhóm case | Cấu hình cần chạy | Điểm đối chiếu |
| --- | --- | --- |
| TC-023-108 | Desktop1440×900 và mobile viewport390×844 | Fail/partial/success, chi tiết lỗi, nút thao tác |
| TC-024-101 | Desktop bàn phím và mobile viewport | Focus, Escape, nhập màu alpha, lưu/reload |
| TC-006-101 | Hai tài khoản nối tiếp trong cùng profile | Dữ liệu/cache/cookie sau logout, back/forward |
| TC-066-101 | Hai session và hai workspace | Revoke trong lúc đang mở, deep link, badge |
| TC-066-003, TC-074-001 | >500 task, >100 notification, nhiều trang | Counts không bị cắt theo page; không lộ task ngoài ACL |

Hiệu năng chưa có SLO được xác nhận trong tài liệu nguồn: khi chạy, ghi dataset size, concurrency, p50/p95/error rate và giới hạn tài nguyên. Chưa chốt ngưỡng thì ghi kết quả đo cùng tiêu chí còn thiếu; không tự kết luận performance PASS. Accessibility, browser/device thật, backup phục hồi và live provider smoke cần lượt chạy riêng có evidence.

## 10. Chọn bộ chạy và tiêu chí hoàn tất

- Smoke: dựng hạ tầng, auth, tenant/quyền, một nghiệp vụ chính và một async path; chọn theo phần thay đổi, không chạy bắt buộc toàn chuỗi77 Flow.
- P0: tiền/credit/kho, quyền/tenant, idempotency, loss dữ liệu và job phục hồi. Tất cả P0 đã chọn phải được chạy đạt; BLOCKED/NOT_IMPLEMENTED vẫn là phần chưa xác minh.
- Regression: dùng impact planner rồi đọc lại source liên quan; map chỉ là hướng dẫn bảo thủ. Mở rộng khi phát hiện dependency chưa được ánh xạ.
- E2E: E01–E14 chỉ nối artifact trong chính scenario. Thất bại một bước chỉ block hậu duệ requiresPass; case độc lập tiếp tục với fixture riêng.
- Báo cáo: dùng [mẫu kết quả](./TEST-RUN-TEMPLATE.md), đếm cả selected/executed/blocked/skipped/not implemented và lỗi setup/cleanup. Tài liệu design đạt validator không có nghĩa sản phẩm đã PASS.

## 11. Bổ sung 16/12/2026: Giao dịch, Hỏi giá/Sau mua, Báo cáo 11.1–11.3 & Quà tặng Admin

### 11.1 Tách miền giao dịch và khái niệm tài chính (Prompt 10.1–10.3 & 11.1–11.3)

| Tình huống / Dữ liệu | Giá trị đơn (`ORDER_VALUE`) | Dòng tiền (`CASH_FLOW`) | Doanh thu sau hoàn (`RECOGNIZED_REVENUE`) | Dừng hỏi giá / Chăm sóc sau mua |
| --- | --- | --- | --- | --- |
| `Order` thanh toán một phần `1.0M` trên `3.0M` | `3.0M` | `+1.0M` | `+1.0M` | Dừng hỏi giá khớp cơ hội nếu `paidAt >= quotedAt` |
| `Order` 2 lần thu (`1.0M` + `0.5M`), lần 2 đổi `Payment.status = REFUNDED` | `3.0M` | Thu gộp `1.5M`, hoàn `0.5M`, ròng `1.0M` | `1.0M` (tránh trừ hai lần) | Hạ/dừng chăm sóc nếu hoàn toàn phần; hoàn 1 phần hủy `REPURCHASE_TIMING` |
| `SalesOrder` `2.0M` (`2` chiếc, `returnedQty=1`, `exportedAt` trong kỳ), thu `1.2M` hoàn `0.2M` | `2.0M` | Thu `1.2M`, hoàn `0.2M`, ròng `1.0M` | `1.0M` (từ line còn lại - `revenueReversal`) | Giữ item chưa trả; hủy `REPURCHASE_TIMING` & tạo handoff |
| `SalesOrder` `COD` chưa thu tiền (`amountPaid = 0`, `UNPAID`) | Cộng `total` | `0` | `0` | Không dừng nhắc hỏi giá (`COD_UNCOLLECTED`) |
| `PaymentOrder` / `CreditTransaction` (`PLATFORM_BILLING`) | Loại hoàn toàn (`0`) | Loại (`0`) | Loại (`0`) | Cấm dừng hỏi giá (`IGNORED_PLATFORM_BILLING`), chặn `403` chăm sóc sau mua |

### 11.2 Ghi nhận nguồn chống tính trùng & Chi phí chung (Prompt 11.2)

| Tổ hợp nguồn / điều kiện | Kết quả quy chuẩn theo Contract 11.2 |
| --- | --- |
| Khách chạm tuần tự Meta Ads (`fbclid`) → Content (`trackingCode`) → Email (`emailCampaignId`) trước 1 đơn | Quy `100%` doanh thu đơn vào **1 kênh chính** theo rule tổ chức (`LAST_GROUNDED_TOUCH` hoặc `FIRST_GROUNDED_TOUCH` hoặc `EXACT_ID_PRIORITY`), kênh còn lại ghi ở `assistedOrdersCount` |
| Đơn hàng hoặc Lead không có định danh căn cứ | Đưa vào bucket riêng `UNKNOWN`, cấm ghép chỉ vì gần thời điểm đăng bài |
| `AdDailyStat.spend` đã đồng bộ cùng chiến dịch với `Expense(category=ADVERTISING, adCampaignId)` | Bỏ phần `Expense` trùng chiến dịch; chi phí chung không gắn campaign phân bổ công khai (`NONE_KEEP_SEPARATE` mặc định hoặc tỷ trọng khớp từng đồng) |
| Báo cáo Attribution hoặc so sánh trước–sau | Bắt buộc kèm `causalClaimBlocked: true` và `NON_CAUSALITY_NOTICE_VI`, cấm kết luận nhân quả |

### 11.3 Sẵn sàng vận hành, Gói chuyên ngành & Quà tặng Admin

| Phân hệ | Giới hạn / Rule bắt buộc |
| --- | --- |
| Sẵn sàng vận hành (`FLOW-007`) | Phân biệt *Tạo tài khoản* vs *Sẵn sàng chạy* vs *Đã thực thi*; thiếu dữ liệu ngân sách không tự điền `10.000.000đ` |
| Gói `spa-appointment-v1` (`FLOW-025`) | Tạo đủ 6 chặng ở `DRAFT` (`isActive=false`), yêu cầu `settings.manage`, idempotent theo request |
| Quà tặng Admin (`FLOW-062`) | Chỉ `SUPER_ADMIN`, 5 loại quà không hạ gói trả phí, giới hạn tháng + idempotency; thu hồi `AI_CREDIT` không trừ credit mua trước đó |

## 12. Bổ sung 17/12/2026: Landing Page (Template Content AI, Chatbot LP, Subdomain/Domain & Cache)

### 12.1 Template Content AI, Đọc URL & Bảo vệ Giá/Countdown (`FLOW-023`)

| Biến thể / điều kiện | Kết quả mong đợi theo source |
| --- | --- |
| `validate-images` có `30` vs `31` `imageIds` hoặc ID thuộc org khác | `<= 30` ảnh thuộc thư viện org trả danh sách `{id,url,name}`; `31` ảnh hoặc ảnh không thuộc org trả `400` |
| `read-url` với URL public vs URL nội mạng (`127.0.0.1`, `169.254.169.254`, IPv6 private) | Public trả `source` + `sourceId` (TTL 15 phút, khóa theo `org:user:pageId`); URL nội mạng chặn `SSRF_BLOCKED` |
| `import-url-image` dùng `sourceId` hợp lệ vs hết hạn / khác user / ảnh ngoài `source.images` | Chỉ tải ảnh nằm trong `source.images` của đúng `org:user:pageId` (limit `10/min`); hết hạn trả `URL_SOURCE_EXPIRED` |
| `ai-template-content` với `pricingTargetId` & block `Countdown` | Không tự ghi `draftSpec`; khóa slot giá/Countdown trong `protectedSlotIds`; `idempotencyKey` + `requestHash` chống gọi lặp; limit `8/min` user, `24/min` org |

### 12.2 Subdomain nền tảng, Tên miền riêng & Cache ISR (`FLOW-026`, `FLOW-027`)

| Tình huống / đầu vào | Trạng thái & side effect bắt buộc |
| --- | --- |
| Subdomain `ab` (2 ký tự), `a`.repeat(64), `xn--test`, `app`/`api` | `2`/`64` ký tự & `xn--` bị chặn `400`; `SYSTEM_LABELS` trả `available: false, reason: 'RESERVED'` (`SUBDOMAIN_RESERVED`) |
| Hai request `publish` đồng thời cùng `subdomainSlug` hợp lệ | Khóa `pg_advisory_xact_lock(hashtext(hostname))` + ràng buộc `UNIQUE`: đúng 1 thành công, 1 nhận `409 SUBDOMAIN_TAKEN` |
| `POST /api/landing-pages/revalidate` thiếu secret env / sai Bearer / sai UUID-slug | Lần lượt `503 not_configured`, `401 unauthorized`, `400 invalid_scope`; hợp lệ mới gọi `revalidateTag` theo scope server tự tính |
| `POST /landing-pages/actions/retry-public-cache` với `cacheRetryToken` của org A bởi org B | Chặn `403` (`Token không thuộc tổ chức hiện tại`); token hỏng/hết hạn trả `400` |
| Hai org cùng `PUBLISHED` 1 `slug`, gọi `/public/:slug` không có `organizationId` | `resolvePublishedPage` trả `null` -> `404` (không chọn nhầm tenant theo thời gian xuất bản) |
| Chatbot LP: `previewToken` vs live `customDomain` + origin lạ | Preview không ghi lead/usage AI; CORS chỉ cấp cho `https://` khớp domain đã verify; gửi lead lặp `10` phút trả `deduped: true` |
