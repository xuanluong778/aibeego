# Test design FLOW-073: Sự kiện CRM/bán hàng tạo công việc từ mẫu

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`, `FX-CRM`, `FX-SALES`, `FX-OUTBOX`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | P0 | Lead event tạo task mẫu | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001), [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | Không ([]) |
| [TC-073-002](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-002) | P1 | Dry-run và filter | [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | Không ([]) |
| [TC-073-003](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-003) | P1 | Ba trigger được hỗ trợ | [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | Không ([]) |
| [TC-073-004](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-004) | P1 | Nguồn thay đổi trước handler | [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | Không ([]) |
| [TC-073-005](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-005) | P0 | Replay và mất quyền nguồn | [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | Không ([]) |
| [TC-073-101](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-101) | P0 | Scanner cursor qua nhiều trang audit cùng timestamp | [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | Không ([]) |
| [TC-073-900](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | Không ([]) |

<a id="tc-073-001"></a>

## TC-073-001 — Lead event tạo task mẫu

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001), [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001), [TC-035-001](../flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Rule LEAD_CREATED; mẫu và quyền CRM hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo audit event; scan/process
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một run/task đúng nguồn; status APPLIED; task link đúng lead
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-073-002"></a>

## TC-073-002 — Dry-run và filter

- **Phụ thuộc nghiệp vụ**: [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Event status không khớp/khớp riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview bằng auditEventId
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo task; matches/nguồn đúng; không tin event ID org khác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-073-003"></a>

## TC-073-003 — Ba trigger được hỗ trợ

- **Phụ thuộc nghiệp vụ**: [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LEAD_STATUS_CHANGED và SALES_PAYMENT_RECORDED; trigger lạ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Save/scan rule
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Hai nguồn hợp lệ xử lý theo contract; trigger ngoài danh sách reject
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-073-004"></a>

## TC-073-004 — Nguồn thay đổi trước handler

- **Phụ thuộc nghiệp vụ**: [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lead bị xóa; order CANCELLED/RETURNED; rule bị tắt
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Process event đã queue
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo task từ nguồn mất hiệu lực; run trạng thái/reason rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-073-005"></a>

## TC-073-005 — Replay và mất quyền nguồn

- **Phụ thuộc nghiệp vụ**: [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Run đã APPLIED; gói/ACL nguồn bị thu hồi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Process lại; xem taskSources
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không sinh trùng; task nhìn thấy không tự cho đọc PII nguồn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-073-101"></a>

## TC-073-101 — Scanner cursor qua nhiều trang audit cùng timestamp

- **Phụ thuộc nghiệp vụ**: [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Nhiều audit events lớn hơn một page, một số cùng createdAt; eventKey riêng; restart giữa hai page
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-integration.service.ts](../../../apps/api/src/work-management/work-integration.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Scan từng page; restart rồi tiếp tục/replay một page; đối chiếu tập event IDs
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không bỏ event chỉ vì trùng timestamp; không hai task hiệu lực cho một event/rule; cursor tiến sau khi run/outbox được ghi bền vững
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-073-900"></a>

## TC-073-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-073-001](../flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-HRM, FX-STOCK, FX-WORKSPACE, FX-SALES, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-073-900/attempt`; không truyền artifact sang case khác.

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
| `OP-1d556a3e6ef1` | `GET /api/v1/work-management/integrations` | [apps/api/src/work-management/work-integration.controller.ts](../../../apps/api/src/work-management/work-integration.controller.ts) (dòng 47) |
| `OP-7e39c3582b5f` | `GET /api/v1/work-management/integrations/events` | [apps/api/src/work-management/work-integration.controller.ts](../../../apps/api/src/work-management/work-integration.controller.ts) (dòng 50) |
| `OP-c825a8261d8b` | `POST /api/v1/work-management/integrations` | [apps/api/src/work-management/work-integration.controller.ts](../../../apps/api/src/work-management/work-integration.controller.ts) (dòng 53) |
| `OP-1abb326a7107` | `POST /api/v1/work-management/integrations/dry-run` | [apps/api/src/work-management/work-integration.controller.ts](../../../apps/api/src/work-management/work-integration.controller.ts) (dòng 56) |
| `OP-65b1e6130c1a` | `GET /api/v1/work-management/integrations/tasks/:id` | [apps/api/src/work-management/work-integration.controller.ts](../../../apps/api/src/work-management/work-integration.controller.ts) (dòng 59) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E06-002](../SCENARIOS.md#tc-e06-002) | [TC-E06-001](../SCENARIOS.md#tc-e06-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E06-004](../SCENARIOS.md#tc-e06-004) | [TC-E06-003](../SCENARIOS.md#tc-e06-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
