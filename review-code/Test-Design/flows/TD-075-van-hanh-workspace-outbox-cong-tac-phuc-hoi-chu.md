# Test design FLOW-075: Vận hành workspace, outbox bền vững, công tắc và phục hồi chủ

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-OUTBOX`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | P0 | Outbox claim và hoàn tất | [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-075-002](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-002) | P0 | Crash/lease/backoff tối đa | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-003](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-003) | P0 | Công tắc có version/lý do | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-004](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-004) | P0 | Retry job trái trạng thái/tenant | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-005](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-005) | P0 | Phục hồi chủ mất khả dụng | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-006](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-006) | P0 | Không chiếm nội dung còn chủ | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-007](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-007) | P0 | Scheduler bucket và restart | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-101](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-101) | P0 | Worker cũ ack sau khi lease đã chuyển chủ | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |
| [TC-075-900](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | Không ([]) |

<a id="tc-075-001"></a>

## TC-075-001 — Outbox claim và hoàn tất

- **Phụ thuộc nghiệp vụ**: [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một event PENDING trong DB test riêng; handler stub idempotent
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Hai worker claim/process
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một lease hợp lệ xử lý; DONE và side effect đúng; không ack bằng lock token cũ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-002"></a>

## TC-075-002 — Crash/lease/backoff tối đa

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Event PROCESSING hết lock; attempts tại4/5
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Virtual tick/retry handler
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Thu hồi lease đúng; backoff hữu hạn; FAILED/CANCELLED theo loại lỗi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-003"></a>

## TC-075-003 — Công tắc có version/lý do

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner; settings version đúng/cũ; reason ngắn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. PATCH flags rồi process job
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Validation/version đúng; flag chỉ kiểm soát các điểm được code dùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-004"></a>

## TC-075-004 — Retry job trái trạng thái/tenant

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: FAILED/CANCELLED/PROCESSING/B job riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. POST retry bằng owner/staff
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ trạng thái/quyền cho phép; reset attempts đúng; audit lý do
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-005"></a>

## TC-075-005 — Phục hồi chủ mất khả dụng

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task/project chủ inactive; chủ mới có quyền; version đúng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Recover owner
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chuyển đúng; revoke pending invite; audit; dữ liệu khác không đổi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-006"></a>

## TC-075-006 — Không chiếm nội dung còn chủ

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner còn active hoặc newOwner thiếu quyền
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Recover/version stale/export
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn chiếm; conflict; export chỉ scope và không lộ payload secret
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-007"></a>

## TC-075-007 — Scheduler bucket và restart

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock xác định; API scheduler riêng; queue đã persist
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-007/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tick trước/sau bucket; restart
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Outbox30s/scan bucket đúng code; không mất job; không kích hoạt cron ngoài phân hệ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-101"></a>

## TC-075-101 — Worker cũ ack sau khi lease đã chuyển chủ

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Worker A claim tokenA; lease hết; B claim tokenB; handler A trả muộn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-outbox.service.ts](../../../apps/api/src/work-management/work-outbox.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Thử A ack/fail với tokenA trong khi B xử lý; rồi B ack
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- A không đổi trạng thái/attempt/lease của B; B hoàn tất bằng tokenB; hiệu ứng nghiệp vụ idempotent, không kết luận exactly-once external call từ lease DB
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-075-900"></a>

## TC-075-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-075-001](../flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-075-900/attempt`; không truyền artifact sang case khác.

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
| `OP-c3da9bbef2c0` | `GET /api/v1/work-management/operations` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 48) |
| `OP-a3173de31264` | `PATCH /api/v1/work-management/operations/flags` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 51) |
| `OP-96a0125be5b1` | `GET /api/v1/work-management/operations/jobs` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 54) |
| `OP-f880b9bc2834` | `POST /api/v1/work-management/operations/jobs/:id/retry` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 57) |
| `OP-4533126f2fb6` | `GET /api/v1/work-management/operations/orphans` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 64) |
| `OP-094a6477051b` | `POST /api/v1/work-management/operations/tasks/:id/recover-owner` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 67) |
| `OP-4ae55db0de5d` | `POST /api/v1/work-management/operations/projects/:id/recover-owner` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 74) |
| `OP-f3ea3350f338` | `GET /api/v1/work-management/operations/export` | [apps/api/src/work-management/work-operations.controller.ts](../../../apps/api/src/work-management/work-operations.controller.ts) (dòng 81) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E05-003](../SCENARIOS.md#tc-e05-003) | [TC-E05-002](../SCENARIOS.md#tc-e05-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E06-003](../SCENARIOS.md#tc-e06-003) | [TC-E06-002](../SCENARIOS.md#tc-e06-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E13-005](../SCENARIOS.md#tc-e13-005) | [TC-E13-004](../SCENARIOS.md#tc-e13-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
