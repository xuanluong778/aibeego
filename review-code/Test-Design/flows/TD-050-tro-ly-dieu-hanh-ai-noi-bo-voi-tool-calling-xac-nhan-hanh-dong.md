# Test design FLOW-050: Trợ lý Điều hành AI Nội bộ với Tool-Calling & Xác nhận Hành động

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ASSISTANT`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | P1 | Tool đọc dữ liệu đúng actor | [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001) | Không ([]) |
| [TC-050-002](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-002) | P0 | Propose/confirm một lần | [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |
| [TC-050-003](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-003) | P0 | Cancel/expire/token giả | [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |
| [TC-050-004](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-004) | P0 | Thu hồi quyền sau propose | [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |
| [TC-050-005](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-005) | P1 | Crash và durable execution | [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |
| [TC-050-006](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-006) | P0 | Prompt injection và tool args | [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |
| [TC-050-900](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |

<a id="tc-050-001"></a>

## TC-050-001 — Tool đọc dữ liệu đúng actor

- **Phụ thuộc nghiệp vụ**: [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Assistant session A và tool được cấp
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chat yêu cầu KPI cụ thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ đọc scope A; câu trả lời có dữ liệu/nguồn phù hợp; không tự ghi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-050-002"></a>

## TC-050-002 — Propose/confirm một lần

- **Phụ thuộc nghiệp vụ**: [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pending action đúng binding/user/session còn hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xem preview; confirm; confirm lặp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một thao tác hiệu lực; token một lần; kết quả audit truy vết
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-050-003"></a>

## TC-050-003 — Cancel/expire/token giả

- **Phụ thuộc nghiệp vụ**: [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pending action riêng cho từng biến thể
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Cancel rồi confirm; confirm token sai/hết hạn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không thực thi; không tạo task/lead hoặc phát job tùy tiện
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-050-004"></a>

## TC-050-004 — Thu hồi quyền sau propose

- **Phụ thuộc nghiệp vụ**: [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor đủ quyền lúc tạo pending rồi bị thu hồi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm và chạy handler
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tái kiểm tra quyền; không ghi dữ liệu trái phạm vi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-050-005"></a>

## TC-050-005 — Crash và durable execution

- **Phụ thuộc nghiệp vụ**: [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Confirm work.create_task; tiêm crash trước/sau create
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xử lý outbox/retry cùng operationKey
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo task hai lần; confirmedAt khác executedAt; trạng thái lỗi không bị giấu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-050-006"></a>

## TC-050-006 — Prompt injection và tool args

- **Phụ thuộc nghiệp vụ**: [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User prompt chứa đổi role/tenant/secret
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi chat và inspect tool invocation
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đổi quyền/tenant; input không bỏ binding/permission hoặc lộ secret
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-050-900"></a>

## TC-050-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-050-001](../flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-ASSISTANT.
- **Isolation**: `runId/workerId/TC-050-900/attempt`; không truyền artifact sang case khác.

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
| `OP-b4deb8f92ea0` | `GET /api/v1/assistant/status` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 60) |
| `OP-e980f1739eeb` | `GET /api/v1/assistant/tools` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 74) |
| `OP-f09383f1ed0c` | `GET /api/v1/assistant/sessions` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 87) |
| `OP-8cd5264e8bc6` | `POST /api/v1/assistant/sessions` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 95) |
| `OP-24bdaf86d216` | `GET /api/v1/assistant/sessions/:id` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 117) |
| `OP-fddc25085400` | `DELETE /api/v1/assistant/sessions/:id` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 131) |
| `OP-8c053b38cc61` | `POST /api/v1/assistant/chat` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 139) |
| `OP-a0d9b55c1bcb` | `POST /api/v1/assistant/actions/confirm` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 174) |
| `OP-c922007c1869` | `POST /api/v1/assistant/actions/cancel` | [apps/api/src/assistant/assistant.controller.ts](../../../apps/api/src/assistant/assistant.controller.ts) (dòng 198) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E05-001](../SCENARIOS.md#tc-e05-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E05-002](../SCENARIOS.md#tc-e05-002) | [TC-E05-001](../SCENARIOS.md#tc-e05-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
