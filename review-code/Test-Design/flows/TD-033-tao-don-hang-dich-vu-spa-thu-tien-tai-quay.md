# Test design FLOW-033: Tạo Đơn hàng Dịch vụ Spa & Thu tiền tại Quầy (Service Orders)

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SERVICE-ORDER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | P0 | Đơn dịch vụ và thu tiền | [TC-019-001](../flows/TD-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md#tc-019-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-033-002](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-002) | P1 | Thu một phần và hoàn | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | Không ([]) |
| [TC-033-003](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-003) | P0 | Hủy đơn đã thu tiền | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | Không ([]) |
| [TC-033-004](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-004) | P0 | Sai tiền/quyền/tenant | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | Không ([]) |
| [TC-033-005](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-005) | P1 | Payment reference lặp | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | Không ([]) |
| [TC-033-101](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-101) | P0 | Chuẩn hóa sự kiện giao dịch tách khách hàng và billing nền tảng | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | Không ([]) |
| [TC-033-900](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001) | Không ([]) |

<a id="tc-033-001"></a>

## TC-033-001 — Đơn dịch vụ và thu tiền

- **Phụ thuộc nghiệp vụ**: [TC-019-001](../flows/TD-019-quan-ly-dich-vu-spa-phong-giuong-thiet-bi.md#tc-019-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Service giá 100000 x2; discount 20000
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo Order; thu 180000
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Subtotal 200000, total 180000; payment/status đúng Order finance
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-033-002"></a>

## TC-033-002 — Thu một phần và hoàn

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order 180000; thu 50000
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Hoàn khoản được phép; kiểm tra balance/status
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không hoàn quá thực thu; PARTIALLY_PAID/REFUNDED theo trạng thái thực
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-033-003"></a>

## TC-033-003 — Hủy đơn đã thu tiền

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order có payment completed
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Cancel trực tiếp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- State guard buộc xử lý đúng; không xóa dấu vết tiền đã thu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-033-004"></a>

## TC-033-004 — Sai tiền/quyền/tenant

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Amount âm; service B; actor thiếu finance permission
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create/pay/refund từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không chuyển tiền/đơn trái quyền hoặc chéo org
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-033-005"></a>

## TC-033-005 — Payment reference lặp

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai request cùng reference cho một Order
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thu tiền lặp/đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không thu hai lần; order total và payment history nhất quán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-033-101"></a>

## TC-033-101 — Chuẩn hóa sự kiện giao dịch tách khách hàng và billing nền tảng

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn Order nhiều lần thu-hoàn, SalesOrder COD chưa thu/đã thu, PaymentOrder/CreditTransaction Aibeego
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [packages/shared/src/transaction-events.ts](../../../packages/shared/src/transaction-events.ts), [apps/api/src/finance/transaction-events.service.ts](../../../apps/api/src/finance/transaction-events.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Chuẩn hóa sự kiện và truy vấn danh sách mặc định theo org
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Bảo toàn nguyên sổ tiền khi nhiều thanh toán/hoàn; loại hoàn toàn billing Aibeego khỏi giao dịch khách; cross-tenant 404; persist snapshot idempotent
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-033-900"></a>

## TC-033-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-033-001](../flows/TD-033-tao-don-hang-dich-vu-spa-thu-tien-tai-quay.md#tc-033-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CATALOG, FX-CRM, FX-SERVICE-ORDER.
- **Isolation**: `runId/workerId/TC-033-900/attempt`; không truyền artifact sang case khác.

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
| `OP-075adb577191` | `GET /api/v1/finance/orders` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 57) |
| `OP-749eb6092557` | `POST /api/v1/finance/orders` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 64) |
| `OP-6fe00b38636a` | `POST /api/v1/finance/orders/:id/cancel` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 71) |
| `OP-f2f803dee66d` | `GET /api/v1/finance/payments` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 78) |
| `OP-522625d220a9` | `POST /api/v1/finance/payments` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 85) |
| `OP-60320b6aa361` | `POST /api/v1/finance/payments/:id/refund` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 92) |
| `OP-06a6c6ddf151` | `GET /api/v1/finance/transaction-events/contract` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 132) |
| `OP-efeee8aa76cd` | `GET /api/v1/finance/transaction-events` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 140) |
| `OP-671ca04ce61d` | `POST /api/v1/finance/transaction-events/normalize` | [apps/api/src/finance/finance.controller.ts](../../../apps/api/src/finance/finance.controller.ts) (dòng 151) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
