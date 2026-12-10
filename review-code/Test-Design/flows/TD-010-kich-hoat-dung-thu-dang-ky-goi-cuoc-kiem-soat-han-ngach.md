# Test design FLOW-010: Kích hoạt Dùng thử, Đăng ký Gói cước & Kiểm soát Hạn ngạch (Subscription)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-BILLING`, `FX-PROVIDERS`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | P1 | Xem gói và tạo order | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-010-002](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-002) | P1 | Trial đủ/không đủ điều kiện | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-010-003](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-003) | P1 | Quota và gói hết hạn | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-010-004](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-004) | P1 | Đổi hạng có lịch tương lai | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-010-005](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-005) | P1 | Pricing UI và trạng thái order | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-010-101](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-101) | P0 | Quyền gói ngay tại thời điểm hết hạn | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-010-900](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |

<a id="tc-010-001"></a>

## TC-010-001 — Xem gói và tạo order

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org chưa có order pending; catalog hiện hành
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xem 1/6/12 tháng; chọn plan hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Giá/bonus/hạn dùng theo server; order QR đúng planId/amount
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-010-002"></a>

## TC-010-002 — Trial đủ/không đủ điều kiện

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org/fingerprint từng trường hợp riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Activate trial; gọi lặp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ claim đủ điều kiện; không nhận trial hai lần; chưa mua không tự có paid quota
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-010-003"></a>

## TC-010-003 — Quota và gói hết hạn

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org ở đúng quota; clock qua hạn subscription
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo tài nguyên ở n-1/n/n+1 và sau expiry
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt quota; route đọc/bỏ subscription theo đúng chính sách
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-010-004"></a>

## TC-010-004 — Đổi hạng có lịch tương lai

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Subscription đã trả phí còn hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thanh toán plan khác; đọc current/scheduled
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không cắt mất thời hạn cũ; ngày bắt đầu/kết thúc đúng thuật toán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-010-005"></a>

## TC-010-005 — Pricing UI và trạng thái order

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Order PENDING/PAID/EXPIRED/CANCELLED riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Poll và mở/đóng modal; đổi tab chu kỳ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Hiển thị đúng trạng thái; không báo thành công khi chỉ tạo order; invalidate đúng dữ liệu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-010-101"></a>

## TC-010-101 — Quyền gói ngay tại thời điểm hết hạn

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Subscription ACTIVE duy nhất có expiresAt E; không scheduled/trial khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [apps/api/src/billing/billing.service.ts](../../../apps/api/src/billing/billing.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đọc entitlement tại E-1ms, E, E+1ms trong context riêng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- E-1ms còn hiệu lực; E và E+1ms expired; quyền ghi theo gói không tiếp tục chỉ vì UI cache vẫn ACTIVE
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-010-900"></a>

## TC-010-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-010-900/attempt`; không truyền artifact sang case khác.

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
| `OP-10ac6224169e` | `GET /api/v1/billing/plans` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 41) |
| `OP-9ec6239fa41b` | `GET /api/v1/billing/subscription` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 46) |
| `OP-4bb3d0881770` | `GET /api/v1/billing/entitlements` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 63) |
| `OP-c6d236f13bf3` | `GET /api/v1/billing/trial/status` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 71) |
| `OP-681b7fd2917e` | `POST /api/v1/billing/trial/activate` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 89) |
| `OP-97dfd42c7a27` | `POST /api/v1/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 100) |
| `OP-211889495b14` | `GET /api/v1/billing/orders` | [apps/api/src/billing/billing.controller.ts](../../../apps/api/src/billing/billing.controller.ts) (dòng 112) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E03-001](../SCENARIOS.md#tc-e03-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E12-003](../SCENARIOS.md#tc-e12-003) | [TC-E12-002](../SCENARIOS.md#tc-e12-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
