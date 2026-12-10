# Test design FLOW-067: Tiếp nhận, vướng mắc, phụ thuộc và nghiệm thu công việc

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | P0 | Nhận việc đến nghiệm thu | [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001), [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | Không ([]) |
| [TC-067-002](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-002) | P0 | Nhận/từ chối đúng primary | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-003](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-003) | P0 | Block và phụ thuộc chặn transition | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-004](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-004) | P0 | Chu trình và che phụ thuộc | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-005](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-005) | P0 | Checklist gate và kéo thả | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-006](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-006) | P0 | Hai reviewer và trạng thái sai | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-007](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-007) | P0 | Mở lại task và lưu trữ | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-101](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-101) | P0 | Vòng yêu cầu sửa rồi duyệt lại | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |
| [TC-067-900](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | Không ([]) |

<a id="tc-067-001"></a>

## TC-067-001 — Nhận việc đến nghiệm thu

- **Phụ thuộc nghiệp vụ**: [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001), [TC-058-001](../flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task IN_PROGRESS có checklist done, acceptance ACCEPTED, dependencies DONE
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Submit-review rồi approve trong cùng case
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- PENDING_REVIEW rồi DONE; progress100; completedAt/history/review đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-002"></a>

## TC-067-002 — Nhận/từ chối đúng primary

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task PENDING; primary và người khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. ACCEPT/DECLINE có/không reason bằng fixture riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ primary được phản hồi; decline thiếu lý do bị chặn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-003"></a>

## TC-067-003 — Block và phụ thuộc chặn transition

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task blocked hoặc dependency chưa DONE/deleted
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Move vào IN_PROGRESS/REVIEW/DONE
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt gate; không đổi column/completedAt hoặc phát approve giả
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-004"></a>

## TC-067-004 — Chu trình và che phụ thuộc

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A phụ thuộc B; B phụ thuộc C; C thử phụ thuộc A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Cập nhật dependencies; đọc bằng user thiếu quyền
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Cấm cycle/self-link; snapshot ẩn id/title task không được xem
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-005"></a>

## TC-067-005 — Checklist gate và kéo thả

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task yêu cầu checklist nhưng còn item chưa done
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Submit/drag vào REVIEW/DONE
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Cùng lifecycle gate áp dụng; không bypass qua move
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-006"></a>

## TC-067-006 — Hai reviewer và trạng thái sai

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task PENDING_REVIEW version v; hai reviewer
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Approve/request-fix đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một transition hiệu lực; revision/history/notification không nhân đôi; conflict tải lại
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-007"></a>

## TC-067-007 — Mở lại task và lưu trữ

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: DONE hoặc archived; actor edit nhưng không review
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-007/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Reopen/block/configure theo actor
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quyền/state đúng; không sửa lifecycle task lưu trữ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-101"></a>

## TC-067-101 — Vòng yêu cầu sửa rồi duyệt lại

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task PENDING_REVIEW revisionCount r; checklist hoàn tất và quyền hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-lifecycle.service.ts](../../../apps/api/src/work-management/work-lifecycle.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. REQUEST_FIX có note; sửa; SUBMIT_REVIEW; APPROVE với version mới từng bước
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- NEEDS_FIX rồi PENDING_REVIEW rồi DONE; revisionCount chỉ tăng theo lần yêu cầu sửa; review events giữ đủ note/actor/version, không tăng vì retry bị conflict
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-067-900"></a>

## TC-067-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-067-001](../flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-WORKSPACE, FX-WORK.
- **Isolation**: `runId/workerId/TC-067-900/attempt`; không truyền artifact sang case khác.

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
| `OP-9092a779abd2` | `GET /api/v1/work-management/tasks/:id/workflow` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 106) |
| `OP-b6300801314c` | `PATCH /api/v1/work-management/tasks/:id/workflow` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 111) |
| `OP-e4aa592b4a94` | `POST /api/v1/work-management/tasks/:id/move` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 206) |
| `OP-995538e4953c` | `POST /api/v1/work-management/tasks/:id/submit-review` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 259) |
| `OP-b1d484ca25ab` | `POST /api/v1/work-management/tasks/:id/approve` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 269) |
| `OP-464e649e8957` | `POST /api/v1/work-management/tasks/:id/request-fix` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 275) |
| `OP-6182112011b2` | `GET /api/v1/work-management/tasks/:id/status-history` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 285) |
| `OP-2bd73e906fe7` | `GET /api/v1/work-management/tasks/:id/review-events` | [apps/api/src/work-management/work-management.controller.ts](../../../apps/api/src/work-management/work-management.controller.ts) (dòng 291) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E04-005](../SCENARIOS.md#tc-e04-005) | [TC-E04-004](../SCENARIOS.md#tc-e04-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E04-007](../SCENARIOS.md#tc-e04-007) | [TC-E04-006](../SCENARIOS.md#tc-e04-006) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E04-008](../SCENARIOS.md#tc-e04-008) | [TC-E04-007](../SCENARIOS.md#tc-e04-007) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E13-006](../SCENARIOS.md#tc-e13-006) | [TC-E13-005](../SCENARIOS.md#tc-e13-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
