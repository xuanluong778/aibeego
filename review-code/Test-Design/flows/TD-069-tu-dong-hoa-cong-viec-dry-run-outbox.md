# Test design FLOW-069: Quy tắc tự động hóa công việc, dry-run và nhật ký áp dụng

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-069-tu-dong-hoa-cong-viec-dry-run-outbox.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`, `FX-OUTBOX`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | P1 | Rule khớp và actions giới hạn | [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001) | Không ([]) |
| [TC-069-002](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-002) | P1 | Dry-run không mutation | [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | Không ([]) |
| [TC-069-003](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-003) | P1 | Cooldown/depth/dedupe | [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | Không ([]) |
| [TC-069-004](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-004) | P0 | Rule sửa sau event và actor mất quyền | [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | Không ([]) |
| [TC-069-005](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-005) | P0 | Chính sách admin/flag/action sai | [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | Không ([]) |
| [TC-069-006](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-006) | P1 | Biên số rule/action | [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | Không ([]) |
| [TC-069-900](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001) | Không ([]) |

<a id="tc-069-001"></a>

## TC-069-001 — Rule khớp và actions giới hạn

- **Phụ thuộc nghiệp vụ**: [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Rule trigger/task filter khớp; cooldown0
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Phát event; process outbox
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- SET_PRIORITY/NOTIFY_OWNER đúng; WorkAutomationRun/audit chỉ một hiệu ứng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-069-002"></a>

## TC-069-002 — Dry-run không mutation

- **Phụ thuộc nghiệp vụ**: [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task/version/notifications chụp trước
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dry-run definition khớp/không khớp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- matches/actions đúng; mutated=false; task/version/queue không bị đổi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-069-003"></a>

## TC-069-003 — Cooldown/depth/dedupe

- **Phụ thuộc nghiệp vụ**: [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng eventKey; cooldown đang hiệu lực; depth khác0
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Replay/process
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vòng lặp/notify bão; skipped reason đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-069-004"></a>

## TC-069-004 — Rule sửa sau event và actor mất quyền

- **Phụ thuộc nghiệp vụ**: [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Event cũ; rule updatedAt mới; actor revoked
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Process event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không áp rule sai thời điểm hoặc quyền cũ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-069-005"></a>

## TC-069-005 — Chính sách admin/flag/action sai

- **Phụ thuộc nghiệp vụ**: [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: WORK_MEMBER; automation false; action DELETE_TASK
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Save/process từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không cấu hình trái quyền; flag chặn; action ngoài danh sách bị từ chối
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-069-006"></a>

## TC-069-006 — Biên số rule/action

- **Phụ thuộc nghiệp vụ**: [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 100 rule hoặc actions0/6; message quá dài
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Save definition
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Validation rõ; không bỏ qua max/cooldown; bản cũ giữ nguyên khi reject
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-069-900"></a>

## TC-069-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-069-001](../flows/TD-069-tu-dong-hoa-cong-viec-dry-run-outbox.md#tc-069-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK, FX-OUTBOX.
- **Isolation**: `runId/workerId/TC-069-900/attempt`; không truyền artifact sang case khác.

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
| `OP-95d1ca5ba040` | `GET /api/v1/work-management/automation` | [apps/api/src/work-management/work-automation.controller.ts](../../../apps/api/src/work-management/work-automation.controller.ts) (dòng 34) |
| `OP-751cddde2b5d` | `POST /api/v1/work-management/automation` | [apps/api/src/work-management/work-automation.controller.ts](../../../apps/api/src/work-management/work-automation.controller.ts) (dòng 37) |
| `OP-e09f03d12322` | `POST /api/v1/work-management/automation/dry-run` | [apps/api/src/work-management/work-automation.controller.ts](../../../apps/api/src/work-management/work-automation.controller.ts) (dòng 40) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
