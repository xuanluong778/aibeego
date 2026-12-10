# Test design FLOW-071: Kế hoạch AI: sửa bản nháp, xác nhận và tạo chuỗi task

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK-AI`, `FX-OUTBOX`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | P0 | Plan draft sửa và confirm | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001), [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001) | Không ([]) |
| [TC-071-002](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-002) | P0 | Bước trùng/cycle/out-of-range | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |
| [TC-071-003](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-003) | P1 | Hết hạn/version/user khác | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |
| [TC-071-004](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-004) | P1 | Confirm lặp và hai worker | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |
| [TC-071-005](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-005) | P1 | Lỗi sau một bước và retry | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |
| [TC-071-006](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-006) | P0 | Cancel đua worker và mất quyền | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |
| [TC-071-101](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-101) | P0 | Hash nội dung đã duyệt bị lệch trước handler | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |
| [TC-071-900](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | Không ([]) |

<a id="tc-071-001"></a>

## TC-071-001 — Plan draft sửa và confirm

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001), [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Project có quyền tạo; AI policy đủ; draft 3 bước hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate/edit/confirm; xử lý job
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- APPROVED/APPLIED đúng; 3 task liên kết phụ thuộc; hash bản duyệt đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-002"></a>

## TC-071-002 — Bước trùng/cycle/out-of-range

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Plan0/21 bước; ID trùng; dependency vòng riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Edit/confirm
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject; không enqueue hoặc tạo task từ nháp lỗi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-003"></a>

## TC-071-003 — Hết hạn/version/user khác

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Draft expired/stale hoặc chủ B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm/cancel
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không áp; conflict/permission theo contract; owner/version giữ nguyên
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-004"></a>

## TC-071-004 — Confirm lặp và hai worker

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng plan approvedHash
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm/process đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không duplicate task/edges; APPLIED trả kết quả hiện hữu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-005"></a>

## TC-071-005 — Lỗi sau một bước và retry

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Job đã tạo task bước1, lỗi bước2
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Retry với operationKey ổn định
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Giữ task đã có; tạo đủ phần thiếu; không cam kết rollback nguyên plan
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-006"></a>

## TC-071-006 — Cancel đua worker và mất quyền

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Plan APPROVED; actor/project bị thu hồi/archived
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Cancel/process
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- State guard/hủy đúng lúc; không ghi ngoài quyền; không giả xóa task đã tạo
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-101"></a>

## TC-071-101 — Hash nội dung đã duyệt bị lệch trước handler

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Plan APPROVED có approvedHash; trong DB test cố ý thay nội dung một bước mà không đổi hash
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: FI (Tiêm lỗi và phục hồi), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-plan.service.ts](../../../apps/api/src/work-management/work-plan.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Process WORK_PLAN trong test process riêng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Phát hiện nội dung không còn khớp bản duyệt; không tạo task từ nội dung bị thay; lưu trạng thái/lý do truy vết; không tự tái duyệt bản mới
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-071-900"></a>

## TC-071-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-071-001](../flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-OUTBOX, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-071-900/attempt`; không truyền artifact sang case khác.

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
| `OP-df0d222853a9` | `GET /api/v1/work-management/plans` | [apps/api/src/work-management/work-plan.controller.ts](../../../apps/api/src/work-management/work-plan.controller.ts) (dòng 24) |
| `OP-ea11b2263d28` | `POST /api/v1/work-management/plans` | [apps/api/src/work-management/work-plan.controller.ts](../../../apps/api/src/work-management/work-plan.controller.ts) (dòng 27) |
| `OP-6f495dfe9c82` | `GET /api/v1/work-management/plans/:id` | [apps/api/src/work-management/work-plan.controller.ts](../../../apps/api/src/work-management/work-plan.controller.ts) (dòng 30) |
| `OP-9eef5cac11b1` | `PATCH /api/v1/work-management/plans/:id` | [apps/api/src/work-management/work-plan.controller.ts](../../../apps/api/src/work-management/work-plan.controller.ts) (dòng 33) |
| `OP-11e626d0630f` | `POST /api/v1/work-management/plans/:id/confirm` | [apps/api/src/work-management/work-plan.controller.ts](../../../apps/api/src/work-management/work-plan.controller.ts) (dòng 40) |
| `OP-f569316a198b` | `POST /api/v1/work-management/plans/:id/cancel` | [apps/api/src/work-management/work-plan.controller.ts](../../../apps/api/src/work-management/work-plan.controller.ts) (dòng 47) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E13-002](../SCENARIOS.md#tc-e13-002) | [TC-E13-001](../SCENARIOS.md#tc-e13-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E13-003](../SCENARIOS.md#tc-e13-003) | [TC-E13-002](../SCENARIOS.md#tc-e13-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E13-004](../SCENARIOS.md#tc-e13-004) | [TC-E13-003](../SCENARIOS.md#tc-e13-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
