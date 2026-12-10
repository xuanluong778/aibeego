# Test design FLOW-055: Chính sách Ca làm việc (`WorkShiftPolicy`) & Lịch Phân ca (`ShiftAssignment`)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-055-chinh-sach-ca-lam-viec-lich-phan-ca.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-HRM`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | P1 | Policy ca và phân ca | [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-055-002](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-002) | P1 | Sửa policy giữ lịch sử | [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | Không ([]) |
| [TC-055-003](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-003) | P1 | Bulk có dòng sai | [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | Không ([]) |
| [TC-055-004](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-004) | P1 | Active/deactivate và xóa | [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | Không ([]) |
| [TC-055-005](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-005) | P0 | Trùng ca và scope quyền | [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | Không ([]) |
| [TC-055-900](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | Không ([]) |

<a id="tc-055-001"></a>

## TC-055-001 — Policy ca và phân ca

- **Phụ thuộc nghiệp vụ**: [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Policy 08:00–17:00; employee A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-055-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo policy; assign ngày; xem calendar
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Giờ/ngày/branch và assignment đúng; version policy được giữ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-055-002"></a>

## TC-055-002 — Sửa policy giữ lịch sử

- **Phụ thuộc nghiệp vụ**: [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Ngày công cũ dùng policy v1
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-055-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sửa thành v2; đọc ngày công cũ/mới
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lịch sử không bị tính lại theo giờ mới trái contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-055-003"></a>

## TC-055-003 — Bulk có dòng sai

- **Phụ thuộc nghiệp vụ**: [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Batch gồm employee B/ca overlap/ngày sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-055-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Bulk assign
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Atomic/partial result đúng hợp đồng; không ghi chéo hoặc bỏ lỗi im lặng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-055-004"></a>

## TC-055-004 — Active/deactivate và xóa

- **Phụ thuộc nghiệp vụ**: [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Policy đang có assignment
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-055-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Deactivate/delete/assign thêm
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- State/FK theo service; không xóa mất dữ liệu công cũ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-055-005"></a>

## TC-055-005 — Trùng ca và scope quyền

- **Phụ thuộc nghiệp vụ**: [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai request gán cùng ngày; staff không manage
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-055-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Assign đồng thời và edit trái quyền
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không trùng ngoài quy tắc; staff không thay ca của người khác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-055-900"></a>

## TC-055-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-055-001](../flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-055-900/attempt`; không truyền artifact sang case khác.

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
| `OP-e89c72b0e79d` | `GET /api/v1/hrm/shift-assignments/calendar` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../../apps/api/src/hrm/hrm-shift-assignments.controller.ts) (dòng 33) |
| `OP-4293512c7248` | `GET /api/v1/hrm/shift-assignments` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../../apps/api/src/hrm/hrm-shift-assignments.controller.ts) (dòng 39) |
| `OP-0b104e9fdb74` | `POST /api/v1/hrm/shift-assignments` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../../apps/api/src/hrm/hrm-shift-assignments.controller.ts) (dòng 45) |
| `OP-c7445eac1a29` | `POST /api/v1/hrm/shift-assignments/bulk` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../../apps/api/src/hrm/hrm-shift-assignments.controller.ts) (dòng 60) |
| `OP-91e5b572000d` | `PATCH /api/v1/hrm/shift-assignments/:id` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../../apps/api/src/hrm/hrm-shift-assignments.controller.ts) (dòng 75) |
| `OP-a6e67aacbafc` | `DELETE /api/v1/hrm/shift-assignments/:id` | [apps/api/src/hrm/hrm-shift-assignments.controller.ts](../../../apps/api/src/hrm/hrm-shift-assignments.controller.ts) (dòng 91) |
| `OP-ee8662b8dac0` | `GET /api/v1/hrm/shift-policies` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 27) |
| `OP-6ff83c564e1f` | `POST /api/v1/hrm/shift-policies` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 40) |
| `OP-94baef946b5b` | `GET /api/v1/hrm/shift-policies/:id` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 55) |
| `OP-8f67a3bb885f` | `PATCH /api/v1/hrm/shift-policies/:id` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 61) |
| `OP-cc65c2b9d882` | `POST /api/v1/hrm/shift-policies/:id/deactivate` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 77) |
| `OP-3848edc29acb` | `POST /api/v1/hrm/shift-policies/:id/activate` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 92) |
| `OP-fb3434246f71` | `DELETE /api/v1/hrm/shift-policies/:id` | [apps/api/src/hrm/hrm-shift-policies.controller.ts](../../../apps/api/src/hrm/hrm-shift-policies.controller.ts) (dòng 103) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E11-002](../SCENARIOS.md#tc-e11-002) | [TC-E11-001](../SCENARIOS.md#tc-e11-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
