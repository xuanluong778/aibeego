# Báo cáo hạng mục 3 — Ổn định Facebook, Zalo và email

Ngày 15/12/2026, Asia/Saigon. Phạm vi: source trong workspace; chưa deploy, không gửi tin/email thật, không ghi hoặc khôi phục DB website.

**Đã thực hiện tuần tự 3.1 → 3.2 → 3.3. Chỉ chuyển bước sau khi kiểm thử và cleanup của bước trước PASS. Các lần FAILED được giữ trong Test Lab; không đổi oracle để đạt PASS.**

| Gate | Bộ kiểm thử | Run đạt | Kết quả | Cleanup |
|---|---|---|---|---|
| 3.1 — Kiểm tra kết nối | `connections-health` | `2b3d3916ce10` | 16/16 PASS | PASS |
| 3.2 — Webhook, lần cuối mở rộng | `connections-webhook` | `7c4f07470f2c` | 22/22 PASS | PASS |
| 3.3 — Gửi, refresh, hồi quy | `connections-send` | `a4599b6489a0` | 29/29 PASS | PASS |
| Hồi quy hiệu năng mục 2 | `performance-final` | `e6412953a5f7` | 24/24 PASS | PASS |

Báo cáo web: [Test Lab](http://127.0.0.1:4318). Chọn bộ và run ID trong bảng để xem input, expected, actual, assertion, setup và cleanup. Bằng chứng gốc ở `tmp/test-lab/<runId>.json` và `tmp/test-lab/<runId>/runner/`. Các bộ có kiểm tra lặp lại hợp đồng; không cộng thành số case nghiệp vụ duy nhất và không coi 618/688 case thiết kế là đã thực thi.

**3.1 — Kết nối báo đúng mức đã xác minh**

- Messenger kiểm tra token qua `/me`, đối chiếu đúng Page ID. Khi có cấu hình app, kiểm tra thêm `debug_token`: app, trạng thái token, quyền thực tế và hạn token. Không còn tự gán `pages_messaging` chỉ vì đọc được tên Fanpage.
- Zalo OA gọi endpoint đọc thông tin OA và đối chiếu tài khoản. Đọc được OA không được coi là đã xác minh quyền gửi. ZBS chưa có probe quyền gửi phù hợp trong adapter này: trả `PARTIAL/CONFIGURATION_ONLY`, không tự gán quyền `zbs`.
- Giữ các field API hiện có; thêm `verification`, `reasonCode`, `retryable`. Phân biệt `VERIFIED`, `PARTIAL`, `UNAVAILABLE`. Giới hạn chờ mỗi request kiểm tra là 8 giây, bao gồm đọc JSON; lỗi kiểm tra được trả bằng thông báo an toàn.
- Lỗi tạm thời/kiểm tra một phần không xóa trạng thái, quyền và hạn token đã biết của chính kết nối đang test. Lỗi xác định như sai Page hoặc token hết hạn vẫn yêu cầu xử lý lại kết nối.
- Email không nâng domain mới thành VERIFIED chỉ vì DNS đủ trong lúc SES không kiểm tra được; giữ xác minh trước đó khi SES tạm không truy cập được. Response tách bằng chứng DNS và trạng thái kiểm tra provider.

**3.2 — Nhận webhook và xử lý có thể thử lại**

- Hai URL Messenger, URL CSKH và URL Zalo chờ ingress hoàn tất trước khi ACK. Thiếu raw body bị từ chối; không dựng lại JSON để thay byte đã ký. Verify token rỗng không xác nhận challenge.
- Tách từng entry Fanpage và đúng payload/tổ chức khi một request chứa nhiều Page. Dùng job ID ổn định và receipt theo tổ chức/kênh/tài khoản.
- DB receipt có trước nhưng ghi Redis lỗi: lần provider gửi lại vẫn được enqueue. Queue không có hoặc thiếu biên nhận trả lỗi. Job FAILED còn được giữ trong BullMQ được đưa lại vào queue khi provider retry, thay vì ACK một job chết.
- Chatbot CSKH nhận payload qua queue riêng `<messaging-webhook-name>-chatbot`, có retry/backoff và đóng worker/queue khi module dừng. Không còn gọi xử lý nặng theo kiểu fire-and-forget trước ACK. Cache chống trùng MID chỉ đánh dấu sau khi lưu inbound thành công.
- Worker xử lý từng sự kiện trong transaction PostgreSQL có khóa theo tài khoản. Ledger hoàn thành, identity, opt-out, attribution, bàn giao chatbot và CRM cùng commit/rollback; không đánh dấu hoàn tất trước các cập nhật phía sau. Replay/race không tạo lặp tác động DB.
- Kiểm tra connection/org/channel/provider/account của job. Giữ thời điểm inbound/outbound tăng theo thời gian; read receipt không mở cửa sổ tư vấn. Follow/unfollow dùng clock riêng để không bị sự kiện đọc tin làm sai thứ tự.
- Delivery không hạ READ/REPLIED/OPTED_OUT xuống DELIVERED. Read được giới hạn đúng account và thời điểm gửi, watermark/người dùng có key riêng. Realtime lỗi sau commit không làm phát lại tác động DB.
- Brevo đặt ledger và cập nhật email trong một transaction, khóa recipient để xử lý đồng thời. Bỏ fallback đối chiếu bằng email trần xuyên tổ chức. SES cũng khóa recipient và xử lý trong transaction; xác nhận SNS subscription HTTP lỗi không báo đã subscribed.

**3.3 — Kiểm tra lại trước gửi; không tự gửi lại kết quả chưa rõ**

- Kiểm tra lại kết nối, hạn token và trạng thái mới sau khi chờ rate limit/refresh. Trước gọi provider, kiểm tra campaign, recipient, opt-out/block và credential mới nhất. Email kiểm tra lại contact đăng ký/suppression/campaign sau thời gian chờ.
- Sửa pause/resume: khôi phục trạng thái trước pause, giữ metadata khác; không tự hồi sinh kết nối đã ngắt hoặc token hết hạn.
- Gửi Messenger dùng Graph v24.0, đưa token vào Authorization header. Bỏ tự chuyển sang HUMAN_AGENT để gửi tự động ngoài cửa sổ. Fallback media/CTA chỉ áp dụng cho lỗi payload bị từ chối rõ ràng, không phát lại sau 429/5xx/kết quả chưa rõ.
- Messenger/Zalo/ZBS không trả thành công khi thiếu message ID. Nếu một phần media đã gửi rồi text lỗi, giữ receipt phần đã nhận và yêu cầu đối soát; không tự phát lại toàn bộ.
- Các request gửi HTTP có deadline, không có vòng retry transport ẩn. Messaging 429 giữ Retry-After, chuyển delayed theo BullMQ và giới hạn số lần thử. Lỗi ở lần cuối không bị ghi FAILED rồi đổi lại QUEUED.
- Zalo refresh dùng cùng khóa PostgreSQL giữa API/worker và khóa row khi xoay token. Lưu access/refresh token mới cùng nhau, giữ trạng thái pause, có cooldown 5 phút sau lỗi tạm thời. Token còn hạn không bị coi là hết hạn vì lỗi mạng; token thực sự hết hạn không được trả lại khi refresh thất bại. API không rollback token đã lưu vì lỗi audit sau đó.
- Brevo có deadline và yêu cầu receipt. SES đặt `maxAttempts: 1`, có abort deadline, yêu cầu MessageId; SMTP có timeout kết nối/greeting/socket. Email thiếu receipt vẫn đi vào đối soát dù error có `retryable=false`, tránh phân loại nhầm là từ chối chắc chắn.

**Phạm vi kiểm chứng và giữ giao diện**

- Source API/worker/shared thực được nạp để test; transport/provider/AI/auth là fixture, không gọi Meta/Zalo/AWS/Brevo/SMTP thật. PostgreSQL 16, Redis 7, Prisma và BullMQ được chạy thật trong container/network riêng theo run ID; cổng ngẫu nhiên chỉ bind loopback, dữ liệu trên tmpfs.
- DB kiểm thử tạo các bảng/enum cần thiết theo DMMF và unique index dùng trong hợp đồng; không phải chạy toàn bộ migration/FK của website. Có kiểm tranh chấp, duplicate, lỗi giữa DB/queue, rollback, thứ tự sự kiện và tác động CRM/chatbot thực trong sandbox. Kiểm SNS ở suite mới dùng auth fixture, không phải nghiệm thu chữ ký SNS production.
- TypeScript `noEmit` kiểm toàn bộ các đường source đã sửa, email worker/provider và dependency; không bỏ diagnostic. Chạy lại 29 regression chuẩn hóa thực thi với oracle cũ, không dùng baseline byte UI lịch sử của mục 1 làm oracle cho frontend đã được nâng cấp ở mục 2.
- Hồi quy mục 2 vẫn đạt: aggregate/overview/dispatch giữ contract, coalescing realtime và phân tách tổ chức vẫn đạt. Không sửa code giao diện trong mục này.
- Đối chiếu checksum `apps/web/src`: toàn bộ **760 file** trước/sau giữ nguyên; schema/migration trong baseline cũng giữ nguyên. `baseline-source.json`, `changed-source.json` ghi phạm vi và checksum. Hash không thay thế kiểm thử end-to-end toàn website.
- Cleanup được kiểm riêng: đóng client/queue/worker, xóa đúng container/network mang label của run và thư mục fixture, xác nhận baseline không còn tài nguyên. Không restore DB website. Adapter có cleanup-only, không chạy lại test để giả cleanup.

Các lần FAILED trong lịch sử phản ánh lỗi thực/fixture đã sửa: khóa PostgreSQL kiểu `void` cần cast cho Prisma; thiếu deadline SES/receipt phần gửi Zalo; lỗi TypeScript; fixture lọc `lastError` sai giữa string và object; fixture nullable dùng default thời gian không đúng schema. Đã sửa fixture theo contract/DMMF, bổ sung đủ bảng và kiểm cả bàn giao chatbot/CRM để tránh test rỗng; không thay expected sang kết quả sai. Các lượt đó giữ nguyên FAILED dù cleanup PASS.

**Giới hạn còn lại trước nghiệm thu vận hành**

- Chưa build image/release hoặc deploy website, chưa đăng nhập/gửi thật để xác minh quyền app review, token khách hàng, quota OA, DNS thực tế, subscription SNS/Brevo và khả năng vào inbox email. Mã message ID chỉ chứng minh provider nhận lệnh; DELIVERED/READ cần webhook tương ứng.
- Quyền chưa được kiểm tra đủ vẫn là PARTIAL; đặc biệt ZBS và OA đọc được thông tin không bảo đảm gửi được mọi loại tin. Cấu hình app introspection phải phù hợp ứng dụng đã cấp token.
- Queue mới chạy cùng API; cần API hoạt động và Redis có cấu hình lưu bền/giám sát phù hợp khi đưa lên môi trường thật. Đợt này không thay hạ tầng Redis. Chưa có SQL outbox lưu đầy đủ payload để tự phục hồi nếu Redis mất dữ liệu sau ACK; không cam kết exactly-once xuyên nhà cung cấp.
- Chatbot đã có queue bền ở bước nhận. Trường hợp inbound đã lưu nhưng câu trả lời AI/gửi ra chưa có receipt cuối vẫn cần đối soát; không tự phát lại vô điều kiện. Chưa xây dashboard đối soát/tự khôi phục cho mọi lỗi provider trong hạng mục này.

Tài liệu đối chiếu: [Meta debug_token](https://developers.facebook.com/docs/graph-api/reference/debug_token), [Meta Send Messages](https://developers.facebook.com/docs/messenger-platform/send-messages/), [Graph API versions](https://developers.secure.facebook.com/docs/graph-api/changelog/versions/), [Zalo getoa](https://docs.zaloplatforms.com/docs/OA/quan-ly/quan-ly-thong-tin-oa/lay-thong-tin-zalo-official-account), [Brevo webhooks](https://developers.brevo.com/docs/how-to-use-webhooks), [AWS SNS retries](https://docs.aws.amazon.com/sns/latest/dg/sns-message-delivery-retries.html). Kiểm tra ngày 15/12/2026; đây là căn cứ hợp đồng, không phải bằng chứng tài khoản production đã được nghiệm thu.
