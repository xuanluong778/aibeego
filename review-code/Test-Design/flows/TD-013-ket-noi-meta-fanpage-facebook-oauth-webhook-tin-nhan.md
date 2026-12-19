# Test design FLOW-013: Kết nối Meta Fanpage, Facebook OAuth & Webhook Tin nhắn

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-MESSAGING`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001) | P0 | OAuth và chọn Fanpage | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-013-002](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-002) | P0 | State giả/replay/hết hạn | [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001) | Không ([]) |
| [TC-013-003](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-003) | P0 | Thiếu scope hoặc token hết hạn | [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001) | Không ([]) |
| [TC-013-004](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-004) | P0 | Fanpage của tổ chức khác | [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001) | Không ([]) |
| [TC-013-005](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-005) | P0 | Webhook và disconnect | [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001) | Không ([]) |
| [TC-013-900](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001) | Không ([]) |

<a id="tc-013-001"></a>

## TC-013-001 — OAuth và chọn Fanpage

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Meta stub code/token/pages hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-013-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Start; callback; select page
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- State/tenant đúng; token không lộ client/log; page được chọn đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-013-002"></a>

## TC-013-002 — State giả/replay/hết hạn

- **Phụ thuộc nghiệp vụ**: [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ba OAuth state riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-013-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Callback từng state không hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đổi token hoặc gắn trang sai user; có lỗi chẩn đoán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-013-003"></a>

## TC-013-003 — Thiếu scope hoặc token hết hạn

- **Phụ thuộc nghiệp vụ**: [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Meta stub thiếu permission/expired token
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-013-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Diagnostics; sync; đăng ký webhook
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Báo quyền cần thiết; không coi kết nối xanh khi thiếu scope
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-013-004"></a>

## TC-013-004 — Fanpage của tổ chức khác

- **Phụ thuộc nghiệp vụ**: [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B có page ID/kết nối riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-013-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Actor A xem/sync/xóa page B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- B không đổi; không lộ token/page details
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-013-005"></a>

## TC-013-005 — Webhook và disconnect

- **Phụ thuộc nghiệp vụ**: [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Page connected; event ký đúng/sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-013-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Verify/nhận event; disconnect; gửi lại event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Xử lý đúng signature; sau ngắt không tiếp tục dùng token đã thu hồi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-013-900"></a>

## TC-013-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-013-001](../flows/TD-013-ket-noi-meta-fanpage-facebook-oauth-webhook-tin-nhan.md#tc-013-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-MESSAGING.
- **Isolation**: `runId/workerId/TC-013-900/attempt`; không truyền artifact sang case khác.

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
| `OP-5c3823cf275d` | `GET /api/v1/auto-post/facebook/status` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 147) |
| `OP-1ef65b661bcd` | `GET /api/v1/auto-post/facebook/permissions-diagnostics` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 166) |
| `OP-529f20d4da9d` | `GET /api/v1/auto-post/facebook/oauth/start` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 173) |
| `OP-b90026ffeef3` | `POST /api/v1/auto-post/facebook/connect/server-env` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 181) |
| `OP-36a1a90dc36b` | `GET /api/v1/auto-post/facebook/oauth/callback` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 188) |
| `OP-43aba3dccefd` | `POST /api/v1/auto-post/facebook/disconnect` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 199) |
| `OP-ae034bdc9dfe` | `GET /api/v1/auto-post/facebook/pages/:fanpageId/details` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 210) |
| `OP-6cbed04616d7` | `POST /api/v1/auto-post/facebook/pages/:fanpageId/sync` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 228) |
| `OP-3bfd135ae4ac` | `DELETE /api/v1/auto-post/facebook/pages/:fanpageId` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 236) |
| `OP-897a70a24fe6` | `POST /api/v1/auto-post/facebook/pages/refresh` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 243) |
| `OP-d203f0b9da85` | `GET /api/v1/auto-post/facebook/oauth/pages` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 251) |
| `OP-1f9adb38ffcf` | `POST /api/v1/auto-post/facebook/oauth/select` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 258) |
| `OP-bcbbc290f516` | `POST /api/v1/auto-post/facebook/deauthorize` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 283) |
| `OP-8788a0a71cd8` | `POST /api/v1/auto-post/facebook/data-deletion` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 299) |
| `OP-95ba4f55e6db` | `GET /api/v1/auto-post/facebook/data-deletion/status/:code` | [apps/api/src/auto-post/auto-post.controller.ts](../../../apps/api/src/auto-post/auto-post.controller.ts) (dòng 312) |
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

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
