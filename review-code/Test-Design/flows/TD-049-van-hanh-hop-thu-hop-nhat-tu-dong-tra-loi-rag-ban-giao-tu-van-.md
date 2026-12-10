# Test design FLOW-049: Vận hành Hộp thư Hợp nhất, Tự động Trả lời RAG & Bàn giao Tư vấn viên (Human Handoff)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CHAT`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | P1 | AI reply và handoff | [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | Không ([]) |
| [TC-049-002](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-002) | P1 | Event và reply lặp | [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | Không ([]) |
| [TC-049-003](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-003) | P0 | Quyền hội thoại và PII | [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | Không ([]) |
| [TC-049-004](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-004) | P0 | Unread/header và mode WORK_ONLY | [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | Không ([]) |
| [TC-049-005](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-005) | P0 | Bot lỗi và thu lead | [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | Không ([]) |
| [TC-049-101](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-101) | P0 | Takeover khi câu trả lời AI đang chờ | [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | Không ([]) |
| [TC-049-900](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | Không ([]) |

<a id="tc-049-001"></a>

## TC-049-001 — AI reply và handoff

- **Phụ thuộc nghiệp vụ**: [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Conversation A mode AI; RAG stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Khách nhắn; takeover; người gửi reply
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- AI ngừng theo mode; reply đúng hội thoại/kênh; unread/history đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-049-002"></a>

## TC-049-002 — Event và reply lặp

- **Phụ thuộc nghiệp vụ**: [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng provider messageId; job phát lại
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Nhận hai lần; retry reply
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân đôi tin/lead/charge ngoài contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-049-003"></a>

## TC-049-003 — Quyền hội thoại và PII

- **Phụ thuộc nghiệp vụ**: [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Conversation B; actor A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Inbox/detail/read/reply/takeover ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lộ người nhắn/nội dung; không mark read hoặc gửi sang B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-049-004"></a>

## TC-049-004 — Unread/header và mode WORK_ONLY

- **Phụ thuộc nghiệp vụ**: [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hội thoại chưa đọc; work notification riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở header; mark read; đổi context
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Badge đúng nguồn; WORK_ONLY không tải inbox CSKH trái quyền
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-049-005"></a>

## TC-049-005 — Bot lỗi và thu lead

- **Phụ thuộc nghiệp vụ**: [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LLM timeout; khách cung cấp phone chuẩn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Reply fallback; capture lead
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lỗi không mất hội thoại; lead đúng tenant/nguồn; không tạo lặp vì retry
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-049-101"></a>

## TC-049-101 — Takeover khi câu trả lời AI đang chờ

- **Phụ thuộc nghiệp vụ**: [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Conversation AI; provider reply bị giữ bằng barrier; nhân viên có quyền takeover
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/chatbot-cskh/chatbot-cskh.service.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Takeover sang HUMAN; thả response AI; nhân viên gửi một reply
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không để reply AI cũ ghi đè chế độ HUMAN hoặc gửi chồng lên tư vấn viên; tin người giữ đúng actor; ledger thể hiện chi phí thực đã phát sinh, không giả định tự hoàn
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-049-900"></a>

## TC-049-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-049-001](../flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-049-900/attempt`; không truyền artifact sang case khác.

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
| `OP-209916bbb9ab` | `OPTIONS /api/v1/chatbot-cskh/public/config` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts) (dòng 26) |
| `OP-ce1ecccb1e14` | `OPTIONS /api/v1/chatbot-cskh/public/message` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts) (dòng 27) |
| `OP-15428ac87c92` | `OPTIONS /api/v1/chatbot-cskh/public/lead` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts) (dòng 28) |
| `OP-ede7e135962b` | `GET /api/v1/chatbot-cskh/public/config` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts) (dòng 35) |
| `OP-f246bc91e978` | `POST /api/v1/chatbot-cskh/public/message` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts) (dòng 47) |
| `OP-d34ceb1a6906` | `POST /api/v1/chatbot-cskh/public/lead` | [apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh-public.controller.ts) (dòng 60) |
| `OP-b79f3a6d23b7` | `GET /api/v1/chatbot-cskh/inbox/channel-options` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 162) |
| `OP-75d2390cf4c4` | `GET /api/v1/chatbot-cskh/inbox` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 173) |
| `OP-0aebc5ad5004` | `GET /api/v1/chatbot-cskh/inbox/unread-summary` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 196) |
| `OP-89b9ebc958e7` | `GET /api/v1/chatbot-cskh/inbox/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 211) |
| `OP-b24e6ebf5eec` | `POST /api/v1/chatbot-cskh/inbox/:id/read` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 216) |
| `OP-2b7ce28a470b` | `POST /api/v1/chatbot-cskh/inbox/:id/takeover` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 221) |
| `OP-03e17d5381c9` | `POST /api/v1/chatbot-cskh/inbox/:id/reply` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 230) |
| `OP-29d94c21e774` | `GET /api/v1/chatbot-cskh/leads` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 239) |
| `OP-0470d65e5142` | `GET /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../../apps/api/src/messaging/messaging-webhook.controller.ts) (dòng 25) |
| `OP-c2a14b9ea8ae` | `POST /api/v1/messaging/webhooks/messenger` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../../apps/api/src/messaging/messaging-webhook.controller.ts) (dòng 35) |
| `OP-763aee5caf78` | `POST /api/v1/messaging/webhooks/zalo` | [apps/api/src/messaging/messaging-webhook.controller.ts](../../../apps/api/src/messaging/messaging-webhook.controller.ts) (dòng 51) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E10-004](../SCENARIOS.md#tc-e10-004) | [TC-E10-003](../SCENARIOS.md#tc-e10-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E10-005](../SCENARIOS.md#tc-e10-005) | [TC-E10-004](../SCENARIOS.md#tc-e10-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
