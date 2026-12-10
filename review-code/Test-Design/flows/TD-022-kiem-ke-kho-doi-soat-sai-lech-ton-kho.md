# Test design FLOW-022: Kiểm kê Kho (Stocktake) & Đối soát Sai lệch Tồn kho (Reconcile)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-STOCK`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | P0 | Kiểm kê chênh lệch | [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | Không ([]) |
| [TC-022-002](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-002) | P1 | Confirm/cancel lại | [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | Không ([]) |
| [TC-022-003](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-003) | P0 | Tồn thay đổi sau snapshot | [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | Không ([]) |
| [TC-022-004](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-004) | P0 | Reconcile và fix | [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | Không ([]) |
| [TC-022-005](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-005) | P0 | Tenant và hai người chốt | [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | Không ([]) |
| [TC-022-900](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | Không ([]) |

<a id="tc-022-001"></a>

## TC-022-001 — Kiểm kê chênh lệch

- **Phụ thuộc nghiệp vụ**: [TC-021-001](../flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Sổ 10, đếm 8 tại snapshot phiếu
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-022-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo; cập nhật lines; confirm
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chênh -2; movement hợp lệ; tồn và trạng thái phiếu nhất quán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-022-002"></a>

## TC-022-002 — Confirm/cancel lại

- **Phụ thuộc nghiệp vụ**: [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Phiếu CONFIRMED hoặc CANCELLED riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-022-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sửa lines/confirm/cancel không hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không ghi thêm movement; state guard đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-022-003"></a>

## TC-022-003 — Tồn thay đổi sau snapshot

- **Phụ thuộc nghiệp vụ**: [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Có giao dịch kho giữa tạo phiếu và confirm
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-022-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xác nhận kiểm kê
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Giữ/đối soát snapshot theo contract; không làm mất giao dịch mới
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-022-004"></a>

## TC-022-004 — Reconcile và fix

- **Phụ thuộc nghiệp vụ**: [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tiêm lệch tổng batch/summary trong DB test riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-022-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Reconcile; fix; reconcile lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ sửa sai lệch có quyền; lần sau không còn lệch; không double adjustment
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-022-005"></a>

## TC-022-005 — Tenant và hai người chốt

- **Phụ thuộc nghiệp vụ**: [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Phiếu A; actor B; hai owner A cùng confirm
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-022-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thực hiện trong context độc lập
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- B không chạm A; xác nhận đồng thời không tạo hai điều chỉnh
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-022-900"></a>

## TC-022-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-022-001](../flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-STOCK.
- **Isolation**: `runId/workerId/TC-022-900/attempt`; không truyền artifact sang case khác.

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
| `OP-bfc063d62347` | `GET /api/v1/sales/stock/reconcile` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 337) |
| `OP-b94ac7117050` | `POST /api/v1/sales/stock/reconcile/fix` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 344) |
| `OP-dabf5fc3709f` | `GET /api/v1/sales/stocktakes` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 375) |
| `OP-e2dc63fd70ed` | `GET /api/v1/sales/stocktakes/:id` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 382) |
| `OP-fc317b78fd36` | `POST /api/v1/sales/stocktakes` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 389) |
| `OP-38941375cff3` | `PATCH /api/v1/sales/stocktakes/:id/lines` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 396) |
| `OP-1024313e1b96` | `POST /api/v1/sales/stocktakes/:id/confirm` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 407) |
| `OP-d45844da20e6` | `POST /api/v1/sales/stocktakes/:id/cancel` | [apps/api/src/sales/sales.controller.ts](../../../apps/api/src/sales/sales.controller.ts) (dòng 414) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E07-005](../SCENARIOS.md#tc-e07-005) | [TC-E07-004](../SCENARIOS.md#tc-e07-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E07-006](../SCENARIOS.md#tc-e07-006) | [TC-E07-005](../SCENARIOS.md#tc-e07-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
