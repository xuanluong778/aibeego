# Báo cáo hạng mục 2 — Nâng hiệu năng dựa trên số đo

Ngày 15/12/2026, Asia/Saigon.

**Hoàn tất Prompt 2.1 → 2.2 → 2.3 → 2.4 theo thứ tự; từng gate đạt và cleanup được xác minh trước khi chuyển bước. Có hồi quy source cuối và kiểm desktop/mobile bổ sung. Chưa deploy production.**

## Kết quả đo cuối

Run `4dda5e2efa4c`, protocol v2. Trước/sau sử dụng source snapshot trước sửa và source cuối, cùng fixture, 2 warm-up +9 mẫu cho các phép đo thời gian dưới đây. Không dùng số đo từ môi trường khác để tính mức cải thiện.

| Điểm nghẽn | Trước | Sau | Kết quả nghiệp vụ |
|---|---:|---:|---|
| Đếm bot cho tổng quan | Đọc 1.000 bản ghi, JSON 4.317.387 byte | Đọc 2 nhóm trạng thái, JSON 84 byte | Giữ đúng 1.000 bot, 600 ACTIVE và các field API |
| Overview, p50 / p95 | 66,639 / 78,443 ms | 3,896 / 4,264 ms | HTTP component trả cùng JSON |
| Tổng hợp chiến dịch | 11 query đọc | 1 query đọc | Giữ các bộ đếm, phân biệt campaign và Decimal cost |
| Aggregate, p50 / p95 | 8,055 / 12,104 ms | 3,487 / 6,077 ms | Giữ đúng 900 recipient, 600 eligible, cost 90 |
| Enqueue một chunk 50 job | 50 lần add tuần tự | 1 lần addBulk | Giữ đủ 50 job, payload, jobId, opts, thứ tự, cursor |
| Dispatch, p50 / p95 | 81,777 / 148,259 ms | 9,970 / 20,160 ms | Replay/lỗi sau một phần không tăng số job |
| Burst 100 event cùng JS turn | 100 invalidate và 100 refetch | 1 invalidate và 1 refetch | Dữ liệu cuối không đổi, event turn sau vẫn cập nhật |

Đây là **số đo sandbox/component**, không phải thời gian toàn bộ endpoint Nest có auth/DB đầy đủ hoặc tốc độ aibeego.com. Kích thước là JSON biểu diễn dữ liệu ORM, không phải số byte trên dây mạng. Thời gian có 9 mẫu trên host dùng chung; không phải SLA hay cam kết production. Gate dựa trên giảm công việc và giữ contract, không sửa expected để ép một ngưỡng thời gian.

## 2.1 — Baseline trước khi sửa

- Đọc AGENTS.md, Test Lab và trạng thái Git; lưu nguyên source trước sửa và checksum. Không reset những thay đổi đang có của người dùng.
- Bốn ứng viên đều được đo trước sửa: overview tải bot đầy đủ để đếm; aggregates chạy nhiều query cùng bảng; dispatch chờ từng Redis add; realtime làm mới query trùng khi burst.
- Fixture: org-a 1.000 bot (600 ACTIVE/400 DRAFT), mỗi mainServices 4.000 ký tự; org-b 50 bot kiểm scope. Campaign-a 900 recipient, 9 trạng thái ×100, eligible 600, cost 0,10; campaign-b đối chứng. Chunk thật từ shared constant là 50, burst 100.
- Gate `c07114112fbb`: 5/5 PASS, cleanup PASS; chỉ sau đó mới sửa runtime.
- Baseline v1 được giữ trong `baseline-metrics.json`. V1 tính kích thước qua stringify ở mỗi mẫu; v2 chuyển đo kích thước vào warm-up để không làm nhiễu thời gian. Không thay dữ liệu, oracle hoặc snapshot; bảng thời gian trên chỉ dùng cặp before/after cùng v2.

## 2.2 — API và cơ sở dữ liệu

- `ChatbotCskhService.getOverview`: thay findMany bot bằng groupBy status + count. Giữ where organizationId và response field; không đưa nội dung bot/tri thức về Node chỉ để đếm.
- `refreshCampaignAggregates`: gom 10 count và 1 sum thành groupBy status/eligible với count/sum. Tổng tiền tiếp tục cộng bằng Prisma.Decimal; không đổi sang phép cộng float.
- Giữ các định nghĩa sent/delivered/read/replied, dữ liệu rỗng và phạm vi campaign. Một query cũng lấy số liệu từ cùng một snapshot DB thay vì nhiều thời điểm đọc độc lập.
- Không thêm cache, index hoặc migration production khi chưa có bằng chứng cần thiết. Index trong DB fixture mô phỏng index sẵn có của schema.
- Gate `990e3f10c43a`: 10/10 PASS, cleanup PASS; gồm PostgreSQL thật, HTTP component, tenant/campaign/rỗng/Decimal/EXPLAIN, typecheck và 30 regression source trước khi thay đổi frontend.

## 2.3 — Hàng đợi

- `processMessagingCampaignDispatch`: dùng BullMQ addBulk cho chunk tối đa 50 thay cho await add từng người.
- Giữ tên job, data, idempotencyKey/jobId, attempts=4, exponential backoff=2000, retention, thứ tự và continuation cursor.
- Không thay concurrency worker, rate limit, eligibility, quota, quyền hoặc luồng gửi thật. Việc gửi vẫn do worker hiện có kiểm điều kiện.
- Redis thật xác nhận: chunk thiếu/rỗng, PAUSED, replay và lỗi giả lập sau khi enqueue 10/50 rồi retry đều giữ đúng số job; không khởi chạy worker gửi.
- Gate `bc200be71514`: 7/7 PASS, cleanup PASS; chỉ sau đó mới sửa frontend.

## 2.4 — Frontend, giữ nguyên giao diện

- Thêm `createRealtimeQueryInvalidator`, gom query trùng và query con đã được prefix cha bao phủ trong cùng một JS turn.
- Áp dụng cho inbox/unread/detail và messaging campaign realtime; các đường refresh auth, lead và ads khác giữ nguyên.
- Event ở turn sau vẫn làm mới ngay; không debounce kéo dài hoặc cache dữ liệu nghiệp vụ.
- Hàng đợi thuộc từng effect/client, kiểm auth/socket hiện tại trước flush, dispose khi unmount/thu hồi phiên để không làm mới scope cũ.
- Chỉ sửa logic trong realtime-provider và thêm helper. **758 file frontend sẵn có khác, gồm trang chủ/CSS/component hiển thị, giữ nguyên checksum. Return JSX của provider giữ nguyên. Schema DB giữ nguyên.** Không đổi menu, bố cục, font, màu hay màn hình.
- Gate `ce04ac3aa5ca`: 10/10 PASS, cleanup PASS; React Query thật, socket/auth/hook fixture; scope, prefix, event turn sau, logout/dispose, JSX/style/schema, typecheck và 29 regression thực thi.
- Browser `30abd4b5b7b7`: 2/2 PASS, cleanup PASS; React 19.2.7 thật trên Edge Chromium 159.0.4402.55, viewport 1440×900 và 375×812. DOM và pixel trước/sau bằng nhau; 100 refetch →1, không tràn ngang hoặc pageerror.
- Browser dùng màn hình component fixture, auth/socket/API fixture; không phải visual regression toàn bộ website. Không tuyên bố giảm initial JS/FCP/LCP: bundle fixture thô tăng 1.307 byte do helper; đây không phải bundle production Next.js.

## Kiểm thử và bằng chứng

Mở [Test Lab](http://127.0.0.1:4318), chọn các bộ **Hiệu năng**.

| Bước | Run | Assertions/case | Cleanup |
|---|---|---:|---|
| 2.1 Baseline | c07114112fbb | 5/5 PASS | PASS |
| 2.2 API/DB trước thay đổi frontend | 990e3f10c43a | 10/10 PASS | PASS |
| 2.3 Queue | bc200be71514 | 7/7 PASS | PASS |
| 2.4 Frontend | ce04ac3aa5ca | 10/10 PASS | PASS |
| Desktop/mobile component | 30abd4b5b7b7 | 2/2 PASS | PASS |
| Hồi quy kết hợp source cuối, protocol v2 | 4dda5e2efa4c | 24/24 PASS | PASS |

Các bộ có lặp contract. Không cộng thành số ca nghiệp vụ độc lập; không phải 618/688 case thiết kế. Source cuối kiểm lại các oracle API/DB, queue và frontend liên quan; không đổi expected của gate cũ.

Gate API 2.2 có kiểm byte-hash toàn UI tại thời điểm đó nên được giữ như gate lịch sử sau khi 2.4 thay đổi logic provider có chủ đích. Để kiểm source hiện tại, chạy `performance-final` và `performance-browser`. Hồi quy cuối dùng kiểm JSX/CSS/scope hiện tại, cùng 29 regression thực thi; không tuyên bố bộ execution-evidence 30 case nguyên bản đã chạy lại trên source frontend mới.

- Metrics cuối: `tmp/test-lab/4dda5e2efa4c/performance-metrics.json` (có EXPLAIN ANALYZE/BUFFERS).
- Input/expected/actual, setup/teardown và log: `tmp/test-lab/<runId>/runner/`.
- Ảnh: `tmp/test-lab/30abd4b5b7b7/before-1440.png`, `after-1440.png`, `before-375.png`, `after-375.png`. Alias desktop.png/mobile.png cùng byte ảnh sau để Test Lab mở xem.
- Source manifest: `baseline-source.json`, `changed-source.json` trong thư mục báo cáo.

### Lượt lỗi được giữ nguyên

- `db24d75637d4`: lỗi biến trùng tên trong bộ ghi số đo, cleanup PASS. Sửa adapter, giữ expected/dữ liệu.
- `89cdf4610de1`: fixture PG thiếu enum đúng schema, cleanup PASS. Tạo đúng enum/cast theo generated model, không đổi giá trị fixture hoặc oracle.
- `e16abd500e38`: typechecker thiếu đường dẫn declaration react/jsx-runtime trong bản backup, cleanup PASS. Bổ sung declaration thật, không bỏ diagnostic.
- `57e2b5949550`: Playwright bundled browser chưa cài, cleanup PASS. Dùng Edge Chromium sẵn có với profile test riêng; giữ cùng oracle desktop/mobile.
- `4c8f701142e7`: hồi quy kết hợp v1 đã PASS; giữ lịch sử. Lượt v2 chỉ hiệu chỉnh phương pháp đo byte trong warm-up, không sửa code runtime hoặc tiêu chí để đạt PASS.

## Cleanup và giới hạn

- PostgreSQL/Redis nằm trong container/network riêng có label runId, dữ liệu tmpfs, cổng ngẫu nhiên chỉ bind loopback. Không nối network ứng dụng, không dùng credential/data website.
- Finally đóng client, queue, HTTP, browser/context; xác minh xóa đúng container/network/fixture tạm và baseline không còn resource của run. Không restore DB website.
- Evidence, source snapshot và native Prisma engine cache được giữ có chủ đích; chúng không phải dữ liệu DB test.
- Không deploy/restart website, gửi email/tin, xuất bản bài, thay quảng cáo, thay billing/credit hoặc tăng concurrency.
- Chưa chạy full app production build, full website desktop/mobile, load test production hoặc provider thật. Typecheck kiểm source tối ưu và dependency, không emit.
- Không cam kết mọi tenant đạt cùng số đo: số bot, độ lớn nội dung, DB/Redis latency và cách sự kiện đến sẽ ảnh hưởng mức cải thiện.

## Runtime files thay đổi

1. `apps/api/src/chatbot-cskh/chatbot-cskh.service.ts`
2. `apps/worker/src/lib/messaging-campaign-helpers.ts`
3. `apps/worker/src/processors/messaging-campaign-dispatch.ts`
4. `apps/web/src/providers/realtime-provider.tsx` — chỉ logic effect, giữ return JSX.
5. `apps/web/src/lib/realtime-query-invalidator.ts` — helper mới.

Chưa thực hiện hạng mục 3 trở đi hoặc nâng cấp trang chủ.
