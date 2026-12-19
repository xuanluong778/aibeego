# Test design FLOW-046: Chiến dịch Tin nhắn Zalo ZNS/ZBS & Messaging Broadcast Đa kênh

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-MESSAGING`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | P1 | Broadcast đủ điều kiện | [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-046-002](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-002) | P1 | Quiet hours và rate limit | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |
| [TC-046-003](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-003) | P1 | Pause/resume/cancel | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |
| [TC-046-004](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-004) | P0 | Channel/template/tenant lỗi | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |
| [TC-046-005](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-005) | P1 | Queue replay và provider receipt | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |
| [TC-046-101](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-101) | P0 | Cửa sổ Messenger 24h và Zalo 48h tại millisecond | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |
| [TC-046-102](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-102) | P0 | Opt-out xuất hiện sau khi recipient được queue | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |
| [TC-046-900](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | Không ([]) |

<a id="tc-046-001"></a>

## TC-046-001 — Broadcast đủ điều kiện

- **Phụ thuộc nghiệp vụ**: [TC-015-001](../flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 3 người: hợp lệ, opt-out, ngoài cửa sổ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview; test-send; start
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ người đủ điều kiện nhận; reason từng người rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-002"></a>

## TC-046-002 — Quiet hours và rate limit

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock đầu/cuối/qua đêm; quota/tần suất sát ngưỡng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Schedule/dispatch theo clock
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Defer/chặn đúng; không gửi burst trái policy
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-003"></a>

## TC-046-003 — Pause/resume/cancel

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Campaign có một người đã gửi, một người chờ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Pause/resume/cancel với worker
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gửi lại người đã xong; hủy chỉ tác động phần chưa gửi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-004"></a>

## TC-046-004 — Channel/template/tenant lỗi

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: OA/template B; token expired; phone sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Eligibility và dispatch
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không dùng credentials B; lỗi không đánh SENT thành công
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-005"></a>

## TC-046-005 — Queue replay và provider receipt

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng recipient/job phát lại; receipt stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Process lặp; nhận webhook
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dedupe theo contract; dashboard/sent/delivery không đếm đôi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-101"></a>

## TC-046-101 — Cửa sổ Messenger 24h và Zalo 48h tại millisecond

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Identity có lastInbound T; connection active, không opt-out/quiet/quota; campaign consult/standard không utility fallback
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [packages/shared/src/messaging-eligibility.ts](../../../packages/shared/src/messaging-eligibility.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Evaluate tại T+window-1ms, T+window, T+window+1ms cho từng provider
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Hai mốc đầu còn trong window do so sánh <=; mốc +1ms bị outside-window; mode/reason đúng provider; đây là contract source, không suy là chính sách provider đã được xác minh mới
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-102"></a>

## TC-046-102 — Opt-out xuất hiện sau khi recipient được queue

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một recipient ban đầu eligible; job còn chờ; inbound STOP đã được xử lý trước dispatch
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [packages/shared/src/messaging-eligibility.ts](../../../packages/shared/src/messaging-eligibility.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Process queued recipient và kiểm tra provider stub
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không gửi tiếp theo dữ liệu eligibility cũ; status/reason phản ánh opt-out; không count SENT/charge gửi giả
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-046-900"></a>

## TC-046-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-046-001](../flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-046-900/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Với từng dataset, đọc handler/controller và khóa oracle cụ thể: status, DTO, state transition, quyền, response và side effect; không chấp nhận tập 2xx/4xx tùy ý.
2. Dựng fixture riêng ở đúng prestate. Gửi đúng method/path với actor/body/query/headers phù hợp; callback dùng chữ ký/secret test, không ép JWT cho API public.
3. Chạy biến thể hợp lệ và input bất hợp lệ theo DTO, thiếu/sai danh tính hoặc chữ ký tại nơi áp dụng; tham chiếu case nghiệp vụ trong file này cho nhánh sâu.
4. Đối chiếu schema/status/quyền và dữ liệu lưu/ledger/job/file/redirect/stream tương ứng; GET có lazy refresh phải kiểm tra side effect được tài liệu hóa.

**Expected / oracle**:

- Response, status và thay đổi trạng thái khớp contract được khóa từ source cho đúng operation; không coi request không crash là PASS.
- Tham số ID/query/body không đọc/ghi chéo tenant; public/callback không lộ secret và không dùng quyền client tự khai.
- Input bị từ chối không tạo side effect nghiệp vụ trái thiết kế; mỗi biến thể có namespace riêng và cleanup riêng.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

**Dataset operation**: mỗi hàng và mỗi biến thể là một invocation độc lập (`caseId/operationId/variant/attempt`). Adapter endpoint-specific phải khóa payload và oracle cụ thể từ source trước khi đánh dấu case đã tự động hóa. Các hàng dưới là thiết kế tham số hóa, không phải bằng chứng đã chạy hết endpoint.

| Dataset | Method / URL | Oracle/source |
| --- | --- | --- |
| `OP-cdb9b9e9b671` | `GET /api/v1/automation/channel-connections` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 22) |
| `OP-aa26b61acbb6` | `POST /api/v1/automation/channel-connections/messenger` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 28) |
| `OP-91bc8f5861b1` | `POST /api/v1/automation/channel-connections/zalo` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 34) |
| `OP-fcbfde39a223` | `POST /api/v1/automation/channel-connections/zbs` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 40) |
| `OP-9ea0a070589c` | `POST /api/v1/automation/channel-connections/:id/test` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 46) |
| `OP-89b4bbb02a15` | `POST /api/v1/automation/channel-connections/:id/reconnect` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 52) |
| `OP-12b47ff04c43` | `PATCH /api/v1/automation/channel-connections/:id/pause` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 62) |
| `OP-ecb607172e21` | `DELETE /api/v1/automation/channel-connections/:id` | [apps/api/src/messaging/channel-connections.controller.ts](../../../apps/api/src/messaging/channel-connections.controller.ts) (dòng 68) |
| `OP-c8135a0d8de3` | `POST /api/v1/automation/eligibility/check` | [apps/api/src/messaging/messaging-eligibility.controller.ts](../../../apps/api/src/messaging/messaging-eligibility.controller.ts) (dòng 16) |
| `OP-4e4f8ac2be8b` | `GET /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../../apps/api/src/messaging/messaging-org-policy.controller.ts) (dòng 16) |
| `OP-639490a485d9` | `PATCH /api/v1/automation/messaging-policy` | [apps/api/src/messaging/messaging-org-policy.controller.ts](../../../apps/api/src/messaging/messaging-org-policy.controller.ts) (dòng 22) |
| `OP-46194bccad6f` | `GET /api/v1/messaging/facebook/oauth/start` | [apps/api/src/messaging/meta-messenger-oauth.controller.ts](../../../apps/api/src/messaging/meta-messenger-oauth.controller.ts) (dòng 15) |
| `OP-1f10cc27d12f` | `GET /api/v1/automation/messaging-campaigns` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 35) |
| `OP-765d279914bf` | `POST /api/v1/automation/messaging-campaigns` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 41) |
| `OP-a6f20854f5d8` | `GET /api/v1/automation/messaging-campaigns/:id/dashboard` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 47) |
| `OP-e1d02f7ea24d` | `GET /api/v1/automation/messaging-campaigns/:id/export` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 53) |
| `OP-fa4a42dc4fd8` | `GET /api/v1/automation/messaging-campaigns/:id` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 74) |
| `OP-32541b000d74` | `PATCH /api/v1/automation/messaging-campaigns/:id` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 80) |
| `OP-ade595dc8f25` | `POST /api/v1/automation/messaging-campaigns/:id/preview-segment` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 90) |
| `OP-ebb051ba3e1c` | `POST /api/v1/automation/messaging-campaigns/:id/preview-eligibility` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 96) |
| `OP-57f9c86c1ab4` | `POST /api/v1/automation/messaging-campaigns/:id/test-send` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 106) |
| `OP-99f262acc234` | `POST /api/v1/automation/messaging-campaigns/:id/schedule` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 116) |
| `OP-943fd7268f20` | `POST /api/v1/automation/messaging-campaigns/:id/start` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 126) |
| `OP-cec049d9a9c0` | `POST /api/v1/automation/messaging-campaigns/:id/pause` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 132) |
| `OP-211c5f6b1689` | `POST /api/v1/automation/messaging-campaigns/:id/resume` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 138) |
| `OP-a55aceacf74a` | `POST /api/v1/automation/messaging-campaigns/:id/cancel` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 144) |
| `OP-edd98c8bac21` | `POST /api/v1/automation/messaging-campaigns/:id/duplicate` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 150) |
| `OP-bb925963751d` | `DELETE /api/v1/automation/messaging-campaigns/:id` | [apps/api/src/messaging-campaign/messaging-campaign.controller.ts](../../../apps/api/src/messaging-campaign/messaging-campaign.controller.ts) (dòng 156) |
| `OP-2af4d93a46c5` | `GET /api/v1/zalo-marketing/overview` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 44) |
| `OP-ad685e9e367c` | `GET /api/v1/zalo-marketing/reports` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 50) |
| `OP-4785408b8868` | `GET /api/v1/zalo-marketing/campaigns` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 121) |
| `OP-dedb06c9cdf2` | `POST /api/v1/zalo-marketing/campaigns` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 127) |
| `OP-8543dc7bc3b5` | `GET /api/v1/zalo-marketing/campaigns/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 133) |
| `OP-9334b25116d2` | `PATCH /api/v1/zalo-marketing/campaigns/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 139) |
| `OP-65bb30fa8aac` | `DELETE /api/v1/zalo-marketing/campaigns/:id` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 149) |
| `OP-cb92677359b3` | `POST /api/v1/zalo-marketing/campaigns/:id/preview-segment` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 155) |
| `OP-fa9e9736d6d7` | `POST /api/v1/zalo-marketing/campaigns/:id/preview-eligibility` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 161) |
| `OP-295d2b3de315` | `POST /api/v1/zalo-marketing/campaigns/:id/preview` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 171) |
| `OP-1a746790fe4f` | `POST /api/v1/zalo-marketing/test/zbs` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 198) |
| `OP-334d55b2e7a8` | `POST /api/v1/zalo-marketing/campaigns/:id/schedule` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 204) |
| `OP-de6433d038da` | `POST /api/v1/zalo-marketing/campaigns/:id/start` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 214) |
| `OP-2e7a31b5ee98` | `POST /api/v1/zalo-marketing/campaigns/:id/pause` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 220) |
| `OP-4a82e6a4c510` | `GET /api/v1/zalo-marketing/campaigns/:id/dashboard` | [apps/api/src/zalo-marketing/zalo-marketing.controller.ts](../../../apps/api/src/zalo-marketing/zalo-marketing.controller.ts) (dòng 226) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E09-002](../SCENARIOS.md#tc-e09-002) | [TC-E09-001](../SCENARIOS.md#tc-e09-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E09-003](../SCENARIOS.md#tc-e09-003) | [TC-E09-002](../SCENARIOS.md#tc-e09-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E09-004](../SCENARIOS.md#tc-e09-004) | [TC-E09-003](../SCENARIOS.md#tc-e09-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E09-006](../SCENARIOS.md#tc-e09-006) | [TC-E09-005](../SCENARIOS.md#tc-e09-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
