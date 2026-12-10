# Test design FLOW-012: Thanh toán VietQR Động & Tự động Đối soát Webhook SePAY

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CREDIT`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | P0 | Webhook thanh toán khớp | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001), [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001) | Không ([]) |
| [TC-012-002](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-002) | P0 | Chữ ký/token sai | [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |
| [TC-012-003](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-003) | P0 | Sai tiền/nội dung/tài khoản | [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |
| [TC-012-004](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-004) | P0 | Replay và xử lý đồng thời | [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |
| [TC-012-005](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-005) | P0 | Đơn đã hủy/hết hạn và review | [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |
| [TC-012-101](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-101) | P0 | Hủy order đua webhook thanh toán | [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |
| [TC-012-900](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | Không ([]) |

<a id="tc-012-001"></a>

## TC-012-001 — Webhook thanh toán khớp

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001), [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order PENDING; chữ ký test đúng; số tiền đúng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi SePAY webhook qua HTTP
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Txn lưu; order PAID; kích hoạt gói/cộng ví đúng một lần
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-012-002"></a>

## TC-012-002 — Chữ ký/token sai

- **Phụ thuộc nghiệp vụ**: [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Payload đúng tiền nhưng thiếu/sai auth
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi webhook
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject auth; không activate/credit; log không lộ secret
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-012-003"></a>

## TC-012-003 — Sai tiền/nội dung/tài khoản

- **Phụ thuộc nghiệp vụ**: [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Các order riêng cho từng biến thể
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi thiếu/thừa tiền hoặc mã không khớp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không kích hoạt nhầm; review/unmatched reason đúng service
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-012-004"></a>

## TC-012-004 — Replay và xử lý đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng transaction/order được gửi hai lần
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Webhook song song; reprocess lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tối đa một activation/credit/commission; idempotency rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-012-005"></a>

## TC-012-005 — Đơn đã hủy/hết hạn và review

- **Phụ thuộc nghiệp vụ**: [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order terminal; admin và staff
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Webhook/review/reprocess theo từng trạng thái
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không bỏ state guard; staff không force; admin lưu audit/lý do
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-012-101"></a>

## TC-012-101 — Hủy order đua webhook thanh toán

- **Phụ thuộc nghiệp vụ**: [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order PENDING chưa hết hạn; signed event đúng amount/account/code
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/billing/billing.service.ts](../../../apps/api/src/billing/billing.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đồng thời cancel và nhận webhook; đọc transaction/order/subscription/credit
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Trạng thái cuối theo một thứ tự commit hợp lệ; không CANCELLED nhưng vẫn activate ngầm; tiền nhận khi đã hủy phải có dấu vết xử lý/review, không bị mất khỏi transaction log
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-012-900"></a>

## TC-012-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-012-001](../flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT.
- **Isolation**: `runId/workerId/TC-012-900/attempt`; không truyền artifact sang case khác.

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
| `OP-6caf6aef0c14` | `POST /api/v1/billing/credit-orders` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 106) |
| `OP-1ee14e588d8b` | `GET /api/v1/billing/orders/:idOrCode` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 118) |
| `OP-c018b9cd0714` | `POST /api/v1/billing/orders/:id/cancel` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 124) |
| `OP-4ec9746bac10` | `POST /api/v1/payments/sepay/webhook` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 131) |
| `OP-b158f9e3971a` | `GET /api/v1/admin/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 142) |
| `OP-8c39f9862e83` | `GET /api/v1/admin/billing/transactions` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 148) |
| `OP-c571b1ced547` | `POST /api/v1/admin/billing/transactions/:id/reprocess` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 154) |
| `OP-5456deddd7ab` | `GET /api/v1/admin/billing/subscriptions` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 165) |
| `OP-b934dd6d960a` | `POST /api/v1/admin/billing/orders/review` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 179) |
| `OP-532fb25cbf61` | `GET /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 195) |
| `OP-6e5e3859862e` | `POST /api/v1/admin/billing/trial-settings` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 201) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E03-002](../SCENARIOS.md#tc-e03-002) | [TC-E03-001](../SCENARIOS.md#tc-e03-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E03-004](../SCENARIOS.md#tc-e03-004) | [TC-E03-003](../SCENARIOS.md#tc-e03-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E12-004](../SCENARIOS.md#tc-e12-004) | [TC-E12-003](../SCENARIOS.md#tc-e12-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
