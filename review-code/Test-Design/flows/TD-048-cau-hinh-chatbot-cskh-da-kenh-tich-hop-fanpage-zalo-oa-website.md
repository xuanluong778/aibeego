# Test design FLOW-048: Cấu hình Chatbot CSKH Đa kênh & Tích hợp Fanpage / Zalo OA / Website

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CHAT`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | P1 | Tạo bot và gắn kênh | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-048-002](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-002) | P0 | Kênh hoặc KB khác tenant | [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | Không ([]) |
| [TC-048-003](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-003) | P0 | Quota và credit mode | [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | Không ([]) |
| [TC-048-004](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-004) | P1 | Knowledge cũ và RAG | [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | Không ([]) |
| [TC-048-005](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-005) | P1 | Cấu hình không hợp lệ/ẩn bot | [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | Không ([]) |
| [TC-048-900](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | Không ([]) |

<a id="tc-048-001"></a>

## TC-048-001 — Tạo bot và gắn kênh

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Bot A; KB A; web/channel test
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-048-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. CRUD bot; chọn KB; lấy embed/config
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Bot đúng cấu hình; embed theo origin; không lộ secret/system nội bộ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-048-002"></a>

## TC-048-002 — Kênh hoặc KB khác tenant

- **Phụ thuộc nghiệp vụ**: [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Bot A với page/OA/KB B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-048-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Attach/channel/knowledge binding
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Bị chặn; không chiếm kênh hoặc dữ liệu B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-048-003"></a>

## TC-048-003 — Quota và credit mode

- **Phụ thuộc nghiệp vụ**: [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org ở giới hạn bot/chat quota
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-048-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo bot/chat vượt hạn trong fixture riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt quota; reason entitlement/credit đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-048-004"></a>

## TC-048-004 — Knowledge cũ và RAG

- **Phụ thuộc nghiệp vụ**: [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một bot dùng knowledge cũ, một dùng RAG
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-048-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import/crawl/diagram; gửi câu hỏi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dùng đúng nguồn được cấu hình; không mặc định hai kho đồng nhất
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-048-005"></a>

## TC-048-005 — Cấu hình không hợp lệ/ẩn bot

- **Phụ thuộc nghiệp vụ**: [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Prompt/field sai; bot bị xóa hoặc disabled
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-048-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Update; lấy embed; gọi public
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Validation/state đúng; widget không dùng bot không còn khả dụng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-048-900"></a>

## TC-048-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-048-001](../flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-048-900/attempt`; không truyền artifact sang case khác.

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
| `OP-47ab93fe6deb` | `GET /api/v1/chatbot-cskh/options` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 52) |
| `OP-fbc0a1657e9d` | `POST /api/v1/chatbot-cskh/suggest` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 57) |
| `OP-c5218064a6e0` | `GET /api/v1/chatbot-cskh/overview` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 62) |
| `OP-41f06da945db` | `GET /api/v1/chatbot-cskh/bots` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 67) |
| `OP-0ee78470adff` | `POST /api/v1/chatbot-cskh/bots` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 72) |
| `OP-f8bd89d7838a` | `GET /api/v1/chatbot-cskh/bots/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 77) |
| `OP-2fce0393843d` | `PATCH /api/v1/chatbot-cskh/bots/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 82) |
| `OP-1e9a2cff4c67` | `DELETE /api/v1/chatbot-cskh/bots/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 91) |
| `OP-4616201c63c6` | `GET /api/v1/chatbot-cskh/bots/:id/embed` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 96) |
| `OP-1fa791b4c27c` | `GET /api/v1/chatbot-cskh/knowledge` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 101) |
| `OP-56a2cb282c82` | `POST /api/v1/chatbot-cskh/knowledge` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 106) |
| `OP-afd8ca33f18d` | `POST /api/v1/chatbot-cskh/knowledge/diagram` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 111) |
| `OP-44114b0d0fc2` | `POST /api/v1/chatbot-cskh/knowledge/crawl` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 138) |
| `OP-e1f5bcac6f22` | `DELETE /api/v1/chatbot-cskh/knowledge/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 143) |
| `OP-83a81e8933d9` | `GET /api/v1/chatbot-cskh/channels` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 148) |
| `OP-edaef03f30db` | `POST /api/v1/chatbot-cskh/channels` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 153) |
| `OP-9a053c00f584` | `DELETE /api/v1/chatbot-cskh/channels/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 158) |
| `OP-22eaa15ff119` | `POST /api/v1/chatbot-cskh/zalo-oa/attach` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 169) |
| `OP-dea274e4fb4f` | `GET /api/v1/chatbot-cskh/settings` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 245) |
| `OP-55e7a60908e9` | `GET /api/v1/chatbot-cskh/openai/status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 250) |
| `OP-55076e998521` | `PATCH /api/v1/chatbot-cskh/settings` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 255) |
| `OP-bb26241076c8` | `GET /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 260) |
| `OP-209f1cb5100d` | `GET /api/v1/chatbot-cskh/facebook/webhook-status` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 267) |
| `OP-c2effb550e5d` | `POST /api/v1/chatbot-cskh/facebook/pages` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 278) |
| `OP-a1425d96e316` | `POST /api/v1/chatbot-cskh/facebook/pages/sync-messaging` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 285) |
| `OP-ae1d57173fb4` | `PATCH /api/v1/chatbot-cskh/facebook/pages/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 292) |
| `OP-ae33c5f3d6b1` | `DELETE /api/v1/chatbot-cskh/facebook/pages/:id` | [apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-cskh.controller.ts) (dòng 303) |
| `OP-45ec8762b0d4` | `GET /api/v1/chatbot-cskh/facebook/webhook/info` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts) (dòng 37) |
| `OP-d96ee6f1c115` | `GET /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts) (dòng 51) |
| `OP-2765c8aaa2da` | `POST /api/v1/chatbot-cskh/facebook/webhook` | [apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts](../../../apps/api/src/chatbot-cskh/chatbot-facebook-webhook.controller.ts) (dòng 61) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E10-003](../SCENARIOS.md#tc-e10-003) | [TC-E10-002](../SCENARIOS.md#tc-e10-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
