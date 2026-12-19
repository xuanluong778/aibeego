# Fixture catalog và thứ tự dựng

> Thiết kế 17/12/2026; factory hợp đồng, chưa phải code seed/database.

Dựng theo DAG dưới đây cho chính case/scenario. A/B là hai tenant **riêng của context**, không phải tài khoản dùng chung toàn bộ suite. Namespace và teardown theo [EXECUTION-POLICY](./EXECUTION-POLICY.md).

| Fixture | Phụ thuộc fixture (AND) | Scope |
| --- | --- | --- |
| [FX-CLOCK](#fx-clock) | Không | CASE |
| [FX-FILES](#fx-files) | Không | CASE |
| [FX-INFRA](#fx-infra) | Không | WORKER |
| [FX-PROVIDERS](#fx-providers) | Không | CASE |
| [FX-BROWSER](#fx-browser) | FX-INFRA | CASE |
| [FX-SCHEMA](#fx-schema) | FX-INFRA | WORKER |
| [FX-AUTH](#fx-auth) | FX-SCHEMA, FX-CLOCK | CASE |
| [FX-ORG](#fx-org) | FX-AUTH | CASE |
| [FX-PUBLIC](#fx-public) | FX-AUTH, FX-PROVIDERS, FX-BROWSER | CASE |
| [FX-SEO](#fx-seo) | FX-AUTH, FX-PROVIDERS, FX-FILES | CASE |
| [FX-BILLING](#fx-billing) | FX-ORG, FX-CLOCK | CASE |
| [FX-CATALOG](#fx-catalog) | FX-ORG | CASE |
| [FX-CRM](#fx-crm) | FX-ORG, FX-CLOCK | CASE |
| [FX-HRM](#fx-hrm) | FX-ORG, FX-FILES, FX-CLOCK | CASE |
| [FX-WORDPRESS](#fx-wordpress) | FX-SEO, FX-CLOCK | CASE |
| [FX-AFFILIATE](#fx-affiliate) | FX-BILLING, FX-CLOCK | CASE |
| [FX-CREDIT](#fx-credit) | FX-BILLING | CASE |
| [FX-LP](#fx-lp) | FX-BILLING, FX-FILES | CASE |
| [FX-STOCK](#fx-stock) | FX-CATALOG, FX-CLOCK | CASE |
| [FX-APPOINTMENT](#fx-appointment) | FX-CATALOG, FX-CRM, FX-CLOCK | CASE |
| [FX-SERVICE-ORDER](#fx-service-order) | FX-CATALOG, FX-CRM | CASE |
| [FX-WORKSPACE](#fx-workspace) | FX-BILLING, FX-HRM | CASE |
| [FX-ADS-STUDIO](#fx-ads-studio) | FX-AUTH, FX-CLOCK, FX-PROVIDERS, FX-FILES, FX-CREDIT | CASE |
| [FX-CONTENT](#fx-content) | FX-CREDIT, FX-PROVIDERS, FX-FILES | CASE |
| [FX-EMAIL](#fx-email) | FX-CREDIT, FX-CRM, FX-PROVIDERS | CASE |
| [FX-KB](#fx-kb) | FX-CREDIT, FX-PROVIDERS, FX-FILES | CASE |
| [FX-MESSAGING](#fx-messaging) | FX-CREDIT, FX-CRM, FX-PROVIDERS | CASE |
| [FX-ADS](#fx-ads) | FX-CREDIT, FX-PROVIDERS, FX-LP | CASE |
| [FX-FUNNEL](#fx-funnel) | FX-LP | CASE |
| [FX-SALES](#fx-sales) | FX-STOCK, FX-CRM | CASE |
| [FX-WORK](#fx-work) | FX-WORKSPACE, FX-CLOCK, FX-FILES | CASE |
| [FX-AUTOMATION](#fx-automation) | FX-EMAIL, FX-MESSAGING | CASE |
| [FX-CHAT](#fx-chat) | FX-KB, FX-MESSAGING | CASE |
| [FX-FINANCE](#fx-finance) | FX-SERVICE-ORDER, FX-SALES | CASE |
| [FX-ASSISTANT](#fx-assistant) | FX-WORK, FX-CREDIT, FX-PROVIDERS | CASE |
| [FX-OUTBOX](#fx-outbox) | FX-WORK | CASE_EXCLUSIVE |
| [FX-WORK-AI](#fx-work-ai) | FX-WORK, FX-CREDIT, FX-PROVIDERS | CASE |
| [FX-REPORT](#fx-report) | FX-WORK-AI | CASE |

<a id="fx-ads"></a>

## FX-ADS

**Phụ thuộc**: FX-CREDIT, FX-PROVIDERS, FX-LP.

**Dữ liệu**: Ad connections/accounts/campaigns/stats/drafts/proposals/missions của A/B, token test.

**assertReady**: Actor được quyền; budget/quota/guardrail/approval version và provider stub đúng.

**Cleanup**: Dọn jobs/assets/stats/proposals test; không gọi API xóa quảng cáo thật.

<a id="fx-ads-studio"></a>

## FX-ADS-STUDIO

**Phụ thuộc**: FX-AUTH, FX-CLOCK, FX-PROVIDERS, FX-FILES, FX-CREDIT.

**Dữ liệu**: Redis/queue/storage private riêng theo runId, text/media/OCR/STT thật dữ liệu giả, provider fixture, owner A/B/C.

**assertReady**: ffmpeg/ffprobe có thật, policyVersion/hash/pricing/consent và frame timestamps cố định; API guard test có danh tính rõ; không credit thật.

**Cleanup**: Đóng/drain worker/API/browser, xóa key/file của lượt hoặc hủy sandbox tmpfs; xác nhận cổng/network/process/context/file baseline kể cả assertion lỗi.

<a id="fx-affiliate"></a>

## FX-AFFILIATE

**Phụ thuộc**: FX-BILLING, FX-CLOCK.

**Dữ liệu**: Profile/ref/click/referral/commission/hold/payout/method ngân hàng giả.

**assertReady**: Rate và amount biết trước; available/pending/paid cân bằng; PaidOrderNotify có nguồn billing.

**Cleanup**: Dọn payout/commission/fraud/click/referral/profile và hold job test; không chuyển tiền thật.

<a id="fx-appointment"></a>

## FX-APPOINTMENT

**Phụ thuộc**: FX-CATALOG, FX-CRM, FX-CLOCK.

**Dữ liệu**: Lịch SCHEDULED/CONFIRMED/ARRIVED/COMPLETED và slots trống/bận theo given.

**assertReady**: scheduledAt/duration/resource/status đúng; snapshot calendar; record không do case đặt lịch khác tạo.

**Cleanup**: Dọn log/reminder/attribution rồi appointment/context resources.

<a id="fx-assistant"></a>

## FX-ASSISTANT

**Phụ thuộc**: FX-WORK, FX-CREDIT, FX-PROVIDERS.

**Dữ liệu**: Session/messages/pending action/token hash/args/binding/expiry/approval state test.

**assertReady**: Đúng user/org/session/tool; operationKey duy nhất; expected preview cố định.

**Cleanup**: Dọn ASSISTANT_WORK_EXECUTE job và pending/result/tasks/session context.

<a id="fx-auth"></a>

## FX-AUTH

**Phụ thuộc**: FX-SCHEMA, FX-CLOCK.

**Dữ liệu**: Hai org A/B và user OWNER/STAFF/manager; password bcrypt test; session/JWT có chữ ký test hợp lệ.

**assertReady**: Email/slug unique theo namespace; isActive/emailVerifiedAt/accountScope/role/AuthSession đúng biến thể.

**Cleanup**: Thu hồi session và xóa user/org test theo FK; không ảnh hưởng actor của case khác.

<a id="fx-automation"></a>

## FX-AUTOMATION

**Phụ thuộc**: FX-EMAIL, FX-MESSAGING.

**Dữ liệu**: Flow/template/recipe/trigger/delay/dedupe state riêng; spy provider và clock.

**assertReady**: Draft/approved/paused và trigger source đúng; simulate không dùng provider thật.

**Cleanup**: Dừng delay job; dọn execution/log/flow/template của context.

<a id="fx-billing"></a>

## FX-BILLING

**Phụ thuộc**: FX-ORG, FX-CLOCK.

**Dữ liệu**: Subscription/trial/order theo biến thể; plan catalog clone riêng nếu sửa; giá amount lấy từ catalog snapshot.

**assertReady**: currentPeriodStart/end/status, plan tier/quota và pending order khớp prestate; không phụ thuộc case thanh toán.

**Cleanup**: Dọn order/transaction/subscription của tenant test; pricing global chỉ đổi trong DB độc quyền.

<a id="fx-browser"></a>

## FX-BROWSER

**Phụ thuộc**: FX-INFRA.

**Dữ liệu**: Browser context mới, viewport desktop/tablet/mobile; storage/cookie không dùng chung.

**assertReady**: Không reuse storageState của lượt khác; chụp screenshot/trace theo caseId.

**Cleanup**: Đóng context/trình duyệt của case; reset camera/geolocation/permissions giả lập.

<a id="fx-catalog"></a>

## FX-CATALOG

**Phụ thuộc**: FX-ORG.

**Dữ liệu**: SKU/category/supplier/service/room/bed/equipment A/B; giá chuẩn 100000 VND, số lượng theo case.

**assertReady**: SKU/barcode riêng; resource/service thuộc branch đúng org; FK đầy đủ.

**Cleanup**: Dọn catalog/branch của context sau records tham chiếu.

<a id="fx-chat"></a>

## FX-CHAT

**Phụ thuộc**: FX-KB, FX-MESSAGING.

**Dữ liệu**: Bot/channel/conversation/messages/lead/unread state và origin allowlist riêng.

**assertReady**: Bot/KB/channel/visitor liên kết đúng; mode AI/HUMAN, consent/quota theo given.

**Cleanup**: Dọn reply jobs/conversation/messages/usage/channel/bot của context.

<a id="fx-clock"></a>

## FX-CLOCK

**Phụ thuộc**: Không.

**Dữ liệu**: Clock mặc định 2026-12-03T10:00:00+07:00; timezone Asia/Ho_Chi_Minh. Case biên ghi override riêng.

**assertReady**: Clock được inject hoặc process test riêng; không chỉnh thời gian hệ điều hành.

**Cleanup**: Restore fake timers/process; cancel timer đang chờ.

<a id="fx-content"></a>

## FX-CONTENT

**Phụ thuộc**: FX-CREDIT, FX-PROVIDERS, FX-FILES.

**Dữ liệu**: Industry preference/voice profile/content draft/post/script/transcription/chunk và media test.

**assertReady**: Provider outputs/tokens/credit và content ownership đúng; local suggestions có spy call count0.

**Cleanup**: Dọn job/post/media/source/transcription/context storage; thu hồi signed URL test.

<a id="fx-credit"></a>

## FX-CREDIT

**Phụ thuộc**: FX-BILLING.

**Dữ liệu**: Ví với balance/reserved/planBalance/planPeriodKey và ledger nhất quán; mặc định 100 credit, cost20 khi case không override.

**assertReady**: Tổng số dư và reserved hợp lệ; referenceId/idempotencyKey riêng; kỳ tháng đúng clock.

**Cleanup**: Xóa giao dịch/reservation/wallet theo tenant; không hoàn vào ví thật.

<a id="fx-crm"></a>

## FX-CRM

**Phụ thuộc**: FX-ORG, FX-CLOCK.

**Dữ liệu**: Customer/identity/lead/pipeline/stage/note A/B; phone/email test riêng mỗi context.

**assertReady**: Stage cùng pipeline/org; linkage và duplicate recipe xác định; không gọi create-customer test khác.

**Cleanup**: Dọn automation/audit/outbox/link/merge log/lead/customer của context theo FK.

<a id="fx-email"></a>

## FX-EMAIL

**Phụ thuộc**: FX-CREDIT, FX-CRM, FX-PROVIDERS.

**Dữ liệu**: Domain verified/unverified, contact/list/segment/template/campaign/recipient/suppression test.

**assertReady**: Audience expected ghi rõ từng recipient; sink local; không dùng danh bạ thật.

**Cleanup**: Dọn outbound/event/recipient/campaign/member/contact/domain clone; tắt worker namespace trước dọn.

<a id="fx-files"></a>

## FX-FILES

**Phụ thuộc**: Không.

**Dữ liệu**: File CSV/XLSX/ZIP/ảnh/video hợp lệ và hỏng có checksum; thư mục tạm/URL test riêng.

**assertReady**: Kích cỡ/MIME/encoding và nội dung expected biết trước; không dùng file khách hàng.

**Cleanup**: Xóa đúng thư mục/file do context tạo; giải phóng URL/media handle.

<a id="fx-finance"></a>

## FX-FINANCE

**Phụ thuộc**: FX-SERVICE-ORDER, FX-SALES.

**Dữ liệu**: Expenses, service payments và POS payments/returns tách nguồn với bảng expected.

**assertReady**: Không trộn Order/SalesOrder; amounts/currency/date/branch khớp snapshot.

**Cleanup**: Dọn report exports/expense/payment/context records; không điều chỉnh sổ thật.

<a id="fx-funnel"></a>

## FX-FUNNEL

**Phụ thuộc**: FX-LP.

**Dữ liệu**: Recommendation/blueprint/template/scoring config và live snapshot theo prestate.

**assertReady**: Step IDs/link/scoring weights/version/tenant nhất quán; dữ liệu nháp/live tách riêng.

**Cleanup**: Dọn runtime event/lead liên quan rồi version/recommendation clone.

<a id="fx-hrm"></a>

## FX-HRM

**Phụ thuộc**: FX-ORG, FX-FILES, FX-CLOCK.

**Dữ liệu**: Employee/department/contracts/policy version/shift/QR/punch/leave/OT/period A/B.

**assertReady**: Cây reports, balance, GPS, token expiry và khóa kỳ đúng; employeeId/UserId không tráo.

**Cleanup**: Dọn attendance/leave/OT/timesheet/docs/contract/shift/employee theo context.

<a id="fx-infra"></a>

## FX-INFRA

**Phụ thuộc**: Không.

**Dữ liệu**: Stack test disposable; network/volume/ports/Redis prefix riêng; provider egress chỉ đến stub local.

**assertReady**: DB/Redis/API/web ready đúng profile; test target được khai báo; không dùng volume production.

**Cleanup**: Chỉ dừng/xóa resources do run manifest sở hữu; giữ log lỗi trước teardown.

<a id="fx-kb"></a>

## FX-KB

**Phụ thuộc**: FX-CREDIT, FX-PROVIDERS, FX-FILES.

**Dữ liệu**: KB/source/document/chunk/embedding test A/B có ground truth và vector xác định.

**assertReady**: Chunk thuộc KB/org đúng; index/readiness tách khỏi tính năng ingest đang test.

**Cleanup**: Dọn ingest jobs/chunks/docs/sources/KB/vector test.

<a id="fx-lp"></a>

## FX-LP

**Phụ thuộc**: FX-BILLING, FX-FILES.

**Dữ liệu**: LP draft/live/archived và version/spec hợp lệ; slug riêng; template clone khi sửa.

**assertReady**: draft/live revision và trạng thái đúng; publish/cache tự seed khi không phải chức năng đang test.

**Cleanup**: Gỡ domain/cache key/asset và records LP đúng namespace; không xóa template hệ thống.

<a id="fx-messaging"></a>

## FX-MESSAGING

**Phụ thuộc**: FX-CREDIT, FX-CRM, FX-PROVIDERS.

**Dữ liệu**: OA/channel/template/policy/campaign/recipient với opt-out/window/tần suất xác định.

**assertReady**: Quiet hours/consent/eligibility và token test đúng; recipient không phải người thật.

**Cleanup**: Dọn dispatch/outbound/webhook/recipient/policy/connection và Redis rate keys riêng.

<a id="fx-org"></a>

## FX-ORG

**Phụ thuộc**: FX-AUTH.

**Dữ liệu**: BusinessProfile A/B, branch và permission catalog; org A thuộc chính context.

**assertReady**: Tất cả FK/organizationId đúng; profile khác nhau để phát hiện cache nhầm.

**Cleanup**: Xóa records/asset/profile/branch của context rồi org theo manifest.

<a id="fx-outbox"></a>

## FX-OUTBOX

**Phụ thuộc**: FX-WORK.

**Dữ liệu**: Outbox/lease/settings và process scheduler độc lập với các suite khác.

**assertReady**: Đúng eventKey/status/attempts/lockToken/lockedUntil; worker chỉ xử lý namespace của test.

**Cleanup**: Dừng worker/timer trước xóa queue/lease; hủy DB riêng nếu scanner không scope được.

<a id="fx-providers"></a>

## FX-PROVIDERS

**Phụ thuộc**: Không.

**Dữ liệu**: Stub Meta/Google/Zalo/SES/Brevo/OpenAI/SePAY/DNS có response, signature test, lỗi và call log xác định.

**assertReady**: Không credential thật; endpoint stub riêng context; request correlationId; có assert số external calls.

**Cleanup**: Reset call log/servers của case; không gửi ra provider thật.

<a id="fx-public"></a>

## FX-PUBLIC

**Phụ thuộc**: FX-AUTH, FX-PROVIDERS, FX-BROWSER.

**Dữ liệu**: Không token ở browser public; FB integration/confirmation record test khi cần callback.

**assertReady**: Public origin, signed request và confirmationCode test; không sử dụng session staff cache.

**Cleanup**: Dọn deletion-request/connection clone/browser data; không deauthorize tài khoản thật.

<a id="fx-report"></a>

## FX-REPORT

**Phụ thuộc**: FX-WORK-AI.

**Dữ liệu**: Task dataset có expected counts; report snapshot/scopeDigest/schedule/recipient/timezone.

**assertReady**: Counts ground truth tính bằng bảng dữ kiện riêng; người nhận có scope khác nhau; snapshotAt cố định.

**Cleanup**: Dọn report jobs/notifications/schedule/report và task test; không gửi email ngoài.

<a id="fx-sales"></a>

## FX-SALES

**Phụ thuộc**: FX-STOCK, FX-CRM.

**Dữ liệu**: SalesOrder/item/payment/return/operationIdempotency ở trạng thái cần test.

**assertReady**: Totals bằng bảng expected độc lập; exported/refund allocation và movement snapshot đúng.

**Cleanup**: Dọn integration/events/returns/payments/allocations/order theo manifest; không gọi refund thật để dọn.

<a id="fx-schema"></a>

## FX-SCHEMA

**Phụ thuộc**: FX-INFRA.

**Dữ liệu**: Schema hiện hành và catalog read-only trong DB test; migration upgrade dùng bản clone riêng.

**assertReady**: Schema version, FK, role/permission và migration state khớp; không chạy migrate trên DB có sẵn của người dùng.

**Cleanup**: Hủy DB/clone của worker; không truncate DB dùng chung.

<a id="fx-seo"></a>

## FX-SEO

**Phụ thuộc**: FX-AUTH, FX-PROVIDERS, FX-FILES.

**Dữ liệu**: User A/B, key test, SEO KB/doc, project/job/skill/map của chính namespace; HTML/score/fact ground truth cố định.

**assertReady**: Schema SEO hiện hành, owner IDs chuẩn; dữ liệu seed bằng fixture builder riêng, không gọi SUT đang kiểm thử; no provider real.

**Cleanup**: Dừng generation/timer; xóa đúng project/job/KB/doc/skill/key/setting theo namespace; xóa localStorage/context; kiểm chứng baseline.

<a id="fx-service-order"></a>

## FX-SERVICE-ORDER

**Phụ thuộc**: FX-CATALOG, FX-CRM.

**Dữ liệu**: Order/OrderItem/Payment Finance riêng với tổng/chiết khấu và trạng thái xác định.

**assertReady**: Không lẫn SalesOrder; payment completed/refunded đúng tổng; customer/service cùng tenant.

**Cleanup**: Dọn payment/order items/order test; giữ evidence trước cleanup.

<a id="fx-stock"></a>

## FX-STOCK

**Phụ thuộc**: FX-CATALOG, FX-CLOCK.

**Dữ liệu**: PO/lô/movement/snapshot test; mặc định lô10 và lô20, expiry khác nhau, tồn tổng30.

**assertReady**: remainingQuantity khớp movements; expired/branch được kiểm tra; không gọi export SUT để seed tồn.

**Cleanup**: Xóa returns/order allocations/movements/lots/PO test đúng FK.

<a id="fx-wordpress"></a>

## FX-WORDPRESS

**Phụ thuộc**: FX-SEO, FX-CLOCK.

**Dữ liệu**: WP REST/HMAC sink riêng có post101, revision, ảnh/danh mục, secret test và remote call log; publishing site A/B.

**assertReady**: Sink chỉ lắng nghe loopback/network test, payload/hash/status oracle biết trước; không domain/credential website thật.

**Cleanup**: Drain lịch/job; hủy site/snapshot/schedule và WP sink của context; đối chiếu không remote write ngoài namespace, không restore DB website.

<a id="fx-work"></a>

## FX-WORK

**Phụ thuộc**: FX-WORKSPACE, FX-CLOCK, FX-FILES.

**Dữ liệu**: Project/cột/task/ACL/assignee/watcher/checklist/reviewer/owner/version/time/file/comment fixture.

**assertReady**: Cột thuộc dự án; task prestate chính xác; dependencies không cycle trừ case negative; acceptance/block flags xác định.

**Cleanup**: Dọn notifications/events/review/history/time/files/edges/grants/task/project theo namespace và FK.

<a id="fx-work-ai"></a>

## FX-WORK-AI

**Phụ thuộc**: FX-WORK, FX-CREDIT, FX-PROVIDERS.

**Dữ liệu**: WorkAiPolicy/request/plan/profile/assignment policy test; budgets và approvedUserIds xác định.

**assertReady**: Tách policy enabled khỏi feature flag; usage RUNNING/SUCCEEDED theo given; inputHash/requestKey riêng.

**Cleanup**: Dọn AI request/plan/automation/profile/policy/job/task context; không dùng chung budget với case khác.

<a id="fx-workspace"></a>

## FX-WORKSPACE

**Phụ thuộc**: FX-BILLING, FX-HRM.

**Dữ liệu**: Membership/invitation FULL và WORK_ONLY; status/accessLevel/capacity theo prestate.

**assertReady**: Membership và employee đúng org; verified email; invitation/reservation không dùng artifact test khác.

**Cleanup**: Revoke/dọn invite/grants/membership test sau khi dừng worker; không gỡ member ngoài namespace.

## Quy tắc lỗi fixture

Một lỗi FX-CREDIT trong context của TC-070-001 chỉ block invocation đó. Lỗi của một instance fixture không được đánh dấu cùng loại fixture đã hỏng toàn suite. Chỉ lỗi shared DB/schema thực sự được xác nhận mới block mọi consumer của instance đó. CLI `--fixture-error` mô phỏng outage toàn loại để kiểm tra chính sách, không phải cách bắt buộc báo mọi lỗi local.

Giá tiền/ngày/role/quota thay đổi phải ghi seed recipe version. Khi case muốn thử chính schema/auth/provider, dựng đối tượng tiền điều kiện qua lớp thấp hơn độc lập; không thay sản phẩm bằng mock ở layer đang kiểm thử.
