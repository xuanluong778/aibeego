# Test design FLOW-072: Gợi ý và tự phân công theo kỹ năng, tải việc, lịch sẵn sàng

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK-AI`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | P0 | Gợi ý theo kỹ năng và tải | [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001), [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-072-002](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-002) | P1 | Thiếu estimate/profile/tải ẩn | [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | Không ([]) |
| [TC-072-003](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-003) | P1 | Ngoài giờ/nghỉ/vượt tải | [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | Không ([]) |
| [TC-072-004](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-004) | P1 | Policy tắt/actor không sở hữu | [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | Không ([]) |
| [TC-072-005](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-005) | P0 | Hai job và version cũ | [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | Không ([]) |
| [TC-072-101](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-101) | P1 | Không có ứng viên fit phải giữ chưa giao | [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | Không ([]) |
| [TC-072-900](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001) | Không ([]) |

<a id="tc-072-001"></a>

## TC-072-001 — Gợi ý theo kỹ năng và tải

- **Phụ thuộc nghiệp vụ**: [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001), [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 2 ứng viên cùng quyền; một đúng skills/available/capacity
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Get recommendations; assign ứng viên phù hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- canFit và thứ tự đúng số liệu; primary/notification cập nhật đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-072-002"></a>

## TC-072-002 — Thiếu estimate/profile/tải ẩn

- **Phụ thuộc nghiệp vụ**: [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task thiếu estimate; workload bị ACL che
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Recommendations/auto-assignment
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- unknown/partial được báo; không tự coi tải thiếu bằng0 để giao
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-072-003"></a>

## TC-072-003 — Ngoài giờ/nghỉ/vượt tải

- **Phụ thuộc nghiệp vụ**: [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock theo timezone; awayUntil; maxTasks/capacity sát ngưỡng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Scan từng fixture
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không auto giao người không fit; biên tải/giờ đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-072-004"></a>

## TC-072-004 — Policy tắt/actor không sở hữu

- **Phụ thuộc nghiệp vụ**: [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Policy disabled/flag false hoặc task có primary
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Emit/process assignment
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tự giao lại; chỉ scope actor được policy cho phép
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-072-005"></a>

## TC-072-005 — Hai job và version cũ

- **Phụ thuộc nghiệp vụ**: [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Task v1; hai assign và workload đổi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Assign/process đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đè assignment mới; tái kiểm tra canFit/quyền; conflict rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-072-101"></a>

## TC-072-101 — Không có ứng viên fit phải giữ chưa giao

- **Phụ thuộc nghiệp vụ**: [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Policy bật, task chưa primary; mọi candidate đều away hoặc thiếu skills/quyền/estimate
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-assignment.service.ts](../../../apps/api/src/work-management/work-assignment.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Recommendations rồi process auto-assignment
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Không chọn ngẫu nhiên người đầu làm fallback; task vẫn chưa primary; có reason/unknown/partial phù hợp, không phát notification giao việc giả
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-072-900"></a>

## TC-072-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-072-001](../flows/TD-072-phan-cong-theo-ky-nang-tai-viec-lich-san-sang.md#tc-072-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-072-900/attempt`; không truyền artifact sang case khác.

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
| `OP-ee439e5c22af` | `GET /api/v1/work-management/assignment/settings` | [apps/api/src/work-management/work-assignment.controller.ts](../../../apps/api/src/work-management/work-assignment.controller.ts) (dòng 48) |
| `OP-27ab77222426` | `PATCH /api/v1/work-management/assignment/profile` | [apps/api/src/work-management/work-assignment.controller.ts](../../../apps/api/src/work-management/work-assignment.controller.ts) (dòng 51) |
| `OP-2820f61949fe` | `PATCH /api/v1/work-management/assignment/policy` | [apps/api/src/work-management/work-assignment.controller.ts](../../../apps/api/src/work-management/work-assignment.controller.ts) (dòng 54) |
| `OP-2eb3c1788c48` | `GET /api/v1/work-management/assignment/tasks/:id` | [apps/api/src/work-management/work-assignment.controller.ts](../../../apps/api/src/work-management/work-assignment.controller.ts) (dòng 57) |
| `OP-3aded319d91f` | `POST /api/v1/work-management/assignment/tasks/:id` | [apps/api/src/work-management/work-assignment.controller.ts](../../../apps/api/src/work-management/work-assignment.controller.ts) (dòng 60) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
