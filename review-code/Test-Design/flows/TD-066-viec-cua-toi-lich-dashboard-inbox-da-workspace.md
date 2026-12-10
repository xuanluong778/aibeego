# Test design FLOW-066: Việc của tôi, lịch, dashboard và hộp thư nhiều workspace

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | P1 | My Work và link đúng workspace | [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | Không ([]) |
| [TC-066-002](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-002) | P1 | Ranh giới ngày và trạng thái | [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | Không ([]) |
| [TC-066-003](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-003) | P1 | Hơn 500 task và inbox 100+ | [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | Không ([]) |
| [TC-066-004](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-004) | P0 | Thu hồi ACL/gói sau notification | [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | Không ([]) |
| [TC-066-005](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-005) | P1 | Unread và report/invitation | [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | Không ([]) |
| [TC-066-101](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-101) | P0 | Thu hồi membership khi browser đang mở inbox | [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | Không ([]) |
| [TC-066-900](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | Không ([]) |

<a id="tc-066-001"></a>

## TC-066-001 — My Work và link đúng workspace

- **Phụ thuộc nghiệp vụ**: [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-064-001](../flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai org cùng tên project; actor tham gia cả hai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gộp my-work; mở từng task từ link
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Workspace/project/task đúng; nhóm không bị cộng như tập duy nhất
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-066-002"></a>

## TC-066-002 — Ranh giới ngày và trạng thái

- **Phụ thuộc nghiệp vụ**: [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock 23:59/00:00 Việt Nam; due hôm nay/ngày mai/quá hạn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Load buckets/calendar
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- today/upcoming/overdue theo WORK_TZ; DONE xử lý đúng bộ lọc
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-066-003"></a>

## TC-066-003 — Hơn 500 task và inbox 100+

- **Phụ thuộc nghiệp vụ**: [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Dataset đủ nhiều có ACL khác nhau
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Page/export; lấy cursor đến cuối
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Totals không bị giới hạn page; không mất/lặp thông báo theo sort
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-066-004"></a>

## TC-066-004 — Thu hồi ACL/gói sau notification

- **Phụ thuộc nghiệp vụ**: [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Notification cũ; member bị revoke hoặc org hết quyền work
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Load inbox; mở task; markRead
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không leak nội dung cũ; không tạo quyền bằng notification
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-066-005"></a>

## TC-066-005 — Unread và report/invitation

- **Phụ thuộc nghiệp vụ**: [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Có 2 notif chưa đọc và 1 invite; WORK_ONLY riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Read một notif; accept/decline invite
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Count theo nguồn hợp lệ; markRead id người khác bị chặn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-066-101"></a>

## TC-066-101 — Thu hồi membership khi browser đang mở inbox

- **Phụ thuộc nghiệp vụ**: [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: A đang xem inbox/task workspace W; membership W bị revoke từ session owner khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: UI (Tương tác và trạng thái giao diện), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/web/src/components/work-management/work-report-panel.tsx](../../../apps/web/src/components/work-management/work-report-panel.tsx), [apps/api/src/work-management/work-inbox.service.ts](../../../apps/api/src/work-management/work-inbox.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Refresh inbox; mở deep link cũ; dùng back và đổi workspace
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không tiếp tục tải nội dung W bằng cache/link cũ; badge/count và thông báo không tạo quyền; workspace khác còn hợp lệ vẫn mở đúng
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-066-900"></a>

## TC-066-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-066-001](../flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-066-900/attempt`; không truyền artifact sang case khác.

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
| `OP-7ca06ec5248f` | `GET /api/v1/work-management/notifications` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 377) |
| `OP-98cb3627a39a` | `POST /api/v1/work-management/notifications/:id/read` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 387) |
| `OP-378c92dcc801` | `POST /api/v1/work-management/notifications/read-all` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 393) |
| `OP-2b41cd187fc3` | `GET /api/v1/work-management/my-work` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 413) |
| `OP-493bf371791b` | `GET /api/v1/work-management/calendar` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 421) |
| `OP-5d2d87ad8a97` | `GET /api/v1/work-management/dashboard` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 429) |
| `OP-13cc7feefe29` | `GET /api/v1/work-management/employees/:employeeId/stats` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 436) |
| `OP-12adb8fd6dd0` | `GET /api/v1/work-management/export-report` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 444) |
| `OP-fac219e6a39f` | `GET /api/v1/work-management/reports/export` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 445) |
| `OP-78a5c194e826` | `GET /api/v1/work-management/audit-logs` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 498) |
| `OP-0e94d14eb9ec` | `GET /api/v1/work-workspaces/projects` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 44) |
| `OP-c032ae9f3b7d` | `GET /api/v1/work-workspaces/my-work` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 67) |
| `OP-4992173d0db7` | `GET /api/v1/work-workspaces/inbox` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 106) |
| `OP-7253ecf78423` | `PATCH /api/v1/work-workspaces/inbox/:id/read` | [apps/api/src/work-management/work-workspace.controller.ts](../../../apps/api/src/work-management/work-workspace.controller.ts) (dòng 118) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E05-004](../SCENARIOS.md#tc-e05-004) | [TC-E05-003](../SCENARIOS.md#tc-e05-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E06-005](../SCENARIOS.md#tc-e06-005) | [TC-E06-004](../SCENARIOS.md#tc-e06-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
