# Test design FLOW-068: Mẫu công việc, lịch lặp và sinh task chống trùng

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | P1 | Sinh task từ mẫu | [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001) | Không ([]) |
| [TC-068-002](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-002) | P1 | Ngày tháng cuối và ngày làm việc | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |
| [TC-068-003](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-003) | P0 | Hai scheduler/replay occurrence | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |
| [TC-068-004](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-004) | P0 | Mất quyền hoặc archived template | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |
| [TC-068-005](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-005) | P0 | Tắt recurring khác nhân bản tay | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |
| [TC-068-101](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-101) | P1 | Sửa mẫu sau khi đã sinh occurrence | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |
| [TC-068-900](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |

<a id="tc-068-001"></a>

## TC-068-001 — Sinh task từ mẫu

- **Phụ thuộc nghiệp vụ**: [TC-057-001](../flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001), [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Mẫu có ngày/checklist/ACL đang hiệu lực
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview; instantiate ngày xác định
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- NEW; checklist reset; ngày dịch đúng; source/series key truy vết
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-068-002"></a>

## TC-068-002 — Ngày tháng cuối và ngày làm việc

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Anchor 31/01; Feb nhuận/không nhuận; weekend riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview DAILY/WEEKLY/MONTHLY theo timezone
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Ngày đúng quy tắc clamp/businessDays/until; không duplicate date
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-068-003"></a>

## TC-068-003 — Hai scheduler/replay occurrence

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng template/series/date
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Instantiate scheduled đồng thời và retry
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một task/occurrence; created=false khi đã có; không notification trùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-068-004"></a>

## TC-068-004 — Mất quyền hoặc archived template

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Assignee/reviewer revoked; mẫu/dự án archived riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tick scheduled/instantiate
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lọc người mất quyền; không sinh từ mẫu không hợp lệ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-068-005"></a>

## TC-068-005 — Tắt recurring khác nhân bản tay

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Flag recurring false; actor có quyền dùng mẫu
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tick scheduler rồi instantiate thủ công
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Nhánh scheduled bị chặn; thủ công theo quyền riêng, không suy cấm mọi copy
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-068-101"></a>

## TC-068-101 — Sửa mẫu sau khi đã sinh occurrence

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Mẫu có occurrence D đã tạo; task D có tiến độ riêng; sửa nội dung/ngày mẫu cho tương lai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-template.service.ts](../../../apps/api/src/work-management/work-template.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Preview/sinh occurrence E mới rồi đọc lại D
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- D không bị ghi đè nội dung/tiến độ bởi cập nhật mẫu; E dùng cấu hình hợp lệ mới; nguồn series/occurrence truy vết được và replay D không tạo bản thứ hai
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-068-900"></a>

## TC-068-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-068-001](../flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-068-900/attempt`; không truyền artifact sang case khác.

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
| `OP-612aa010e9fe` | `GET /api/v1/work-management/tasks/:id/template` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 68) |
| `OP-9c3063df4194` | `PATCH /api/v1/work-management/tasks/:id/template` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 77) |
| `OP-b18d512f6f94` | `POST /api/v1/work-management/tasks/:id/template/instantiate` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 86) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E06-001](../SCENARIOS.md#tc-e06-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
