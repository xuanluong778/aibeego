# Test design FLOW-058: Thực thi Checklist Giao riêng Theo Hạng mục, Log Thời gian & Duyệt Hoàn thành Task

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | P0 | Checklist và log giờ độc lập | [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001) | Không ([]) |
| [TC-058-002](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-002) | P1 | Quản trị checklist khác tick | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-058-003](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-003) | P1 | Assignee/ngày và version | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-058-004](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-004) | P0 | Comment và file riêng tư | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-058-005](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-005) | P1 | Đồng hồ đúp và file lỗi | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-058-006](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-006) | P1 | Chuyển checklist thành task | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-058-101](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-101) | P1 | Timer và manual log qua nửa đêm | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-058-900](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |

<a id="tc-058-001"></a>

## TC-058-001 — Checklist và log giờ độc lập

- **Phụ thuộc nghiệp vụ**: [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task có checklist, assignee EDIT, chưa DONE
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tick; start/pause/stop; thêm manual hợp lệ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tiến độ/checklist/time-log đúng; không cộng trùng khoảng thời gian
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-002"></a>

## TC-058-002 — Quản trị checklist khác tick

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: VIEW/watcher/EDIT không chủ; owner riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tick; thêm/xóa/giao checklist
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng capability từng action; EDIT không tự manageChecklist
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-003"></a>

## TC-058-003 — Assignee/ngày và version

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Due trước start; employee B; expectedVersion cũ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. PATCH checklist từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject không đổi task/version ngoài chính sách; không gửi notification sai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-004"></a>

## TC-058-004 — Comment và file riêng tư

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Comment/file A; user B; EDIT không deleteFiles
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Read/reply/edit/delete/download
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- ACL theo nội dung; chỉ quyền riêng mới xóa file; không sửa comment trái quyền
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-005"></a>

## TC-058-005 — Đồng hồ đúp và file lỗi

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đã có timer; file quá lớn/MIME sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Start hai lần; stop/retry; upload
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không double time; lỗi file không để orphan hoặc trừ storage sai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-006"></a>

## TC-058-006 — Chuyển checklist thành task

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner; item có ngày/người nhận
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chuyển item qua UI; reload hai task
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dữ liệu liên quan theo contract; không nhân đôi/chuyển nhầm mục khi retry
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-101"></a>

## TC-058-101 — Timer và manual log qua nửa đêm

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock từ 23:50 đến 00:10 Việt Nam; một timer riêng; manual log duration hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-management.service.ts](../../../apps/api/src/work-management/work-management.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Start/stop timer, đọc time-logs và export; thử stop lặp
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Tổng20 phút được lưu đúng task/actor; không âm thời lượng hoặc đếm40 phút khi stop lặp; ngày hiển thị và tổng raw duration đối chiếu được
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-058-900"></a>

## TC-058-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-058-900/attempt`; không truyền artifact sang case khác.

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
| `OP-71334b63a77c` | `PATCH /api/v1/work-management/tasks/:id/checklist/:itemId` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 248) |
| `OP-9baa9ba51084` | `GET /api/v1/work-management/tasks/:id/comments` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 299) |
| `OP-b22ea4635b5b` | `POST /api/v1/work-management/tasks/:id/comments` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 305) |
| `OP-982fe26bdebf` | `PATCH /api/v1/work-management/comments/:id` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 315) |
| `OP-230b54f2076d` | `DELETE /api/v1/work-management/comments/:id` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 325) |
| `OP-1779c9974160` | `GET /api/v1/work-management/tasks/:id/files` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 333) |
| `OP-ef1fe406ecaa` | `POST /api/v1/work-management/tasks/:id/files` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 339) |
| `OP-118b8ad6a172` | `GET /api/v1/work-management/files/:id/download` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 354) |
| `OP-ef06aa04d9e7` | `DELETE /api/v1/work-management/files/:id` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 369) |
| `OP-1fb497bd89c5` | `GET /api/v1/work-management/tasks/:id/time-logs` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 463) |
| `OP-0e2ba78ceec4` | `POST /api/v1/work-management/tasks/:id/time/start` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 469) |
| `OP-f1e02dd944ea` | `POST /api/v1/work-management/tasks/:id/time/pause` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 475) |
| `OP-b6ea82bff16e` | `POST /api/v1/work-management/tasks/:id/time/stop` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 481) |
| `OP-50f872a7a1e0` | `POST /api/v1/work-management/tasks/:id/time/manual` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 487) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E04-006](../SCENARIOS.md#tc-e04-006) | [TC-E04-005](../SCENARIOS.md#tc-e04-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
