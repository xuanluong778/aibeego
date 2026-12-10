# Test design FLOW-054: Quản lý Nhân sự, Phòng ban, Hợp đồng, Hồ sơ & Cấp tài khoản Hệ thống

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-HRM`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | P0 | Nhân sự/phòng ban/hợp đồng | [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001), [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001) | Không ([]) |
| [TC-054-002](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-002) | P1 | Cấp tài khoản đúng nhân viên | [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-054-003](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-003) | P0 | Document upload và download | [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-054-004](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-004) | P1 | Scope quản lý và chéo org | [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-054-005](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-005) | P1 | Deactivate và task còn chủ | [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-054-900](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |

<a id="tc-054-001"></a>

## TC-054-001 — Nhân sự/phòng ban/hợp đồng

- **Phụ thuộc nghiệp vụ**: [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001), [TC-009-001](../flows/TD-009-phan-quyen-rbac-bao-ve-tai-nguyen-he-thong.md#tc-009-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner/HR A; branch A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-054-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo employee; department; contract; mở detail
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quan hệ tenant đúng; list/detail ghi đúng hồ sơ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-054-002"></a>

## TC-054-002 — Cấp tài khoản đúng nhân viên

- **Phụ thuộc nghiệp vụ**: [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Employee email duy nhất; tài khoản chưa liên kết
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-054-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Account invite/reset-password
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Gắn đúng user/employee; không gửi mật khẩu plaintext/log; không chiếm user khác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-054-003"></a>

## TC-054-003 — Document upload và download

- **Phụ thuộc nghiệp vụ**: [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: File hợp lệ; file sai loại/quá cỡ riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-054-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Upload/list/download/delete
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quyền và upload policy đúng; file riêng tư không public
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-054-004"></a>

## TC-054-004 — Scope quản lý và chéo org

- **Phụ thuộc nghiệp vụ**: [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Manager có cây reports; employee ngoài cây/B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-054-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. List/read/edit/deactivate
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Phạm vi theo contract; dữ liệu nhạy cảm không rò qua detail/export
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-054-005"></a>

## TC-054-005 — Deactivate và task còn chủ

- **Phụ thuộc nghiệp vụ**: [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Employee liên quan membership/task
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-054-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Deactivate; mở tài khoản/workspace/task
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trạng thái truy cập đúng; không tự chuyển chủ/xóa task nếu không có quy trình
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-054-900"></a>

## TC-054-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-HRM.
- **Isolation**: `runId/workerId/TC-054-900/attempt`; không truyền artifact sang case khác.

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
| `OP-08e027dbb879` | `GET /api/v1/employees` | [apps/api/src/employees/employees.controller.ts](../../../apps/api/src/employees/employees.controller.ts) (dòng 31) |
| `OP-e7198dbe9516` | `GET /api/v1/employees/:id/performance` | [apps/api/src/employees/employees.controller.ts](../../../apps/api/src/employees/employees.controller.ts) (dòng 37) |
| `OP-5bdb5a7c480a` | `GET /api/v1/employees/:id` | [apps/api/src/employees/employees.controller.ts](../../../apps/api/src/employees/employees.controller.ts) (dòng 47) |
| `OP-98dde93e825e` | `POST /api/v1/employees` | [apps/api/src/employees/employees.controller.ts](../../../apps/api/src/employees/employees.controller.ts) (dòng 53) |
| `OP-99c58658b398` | `PATCH /api/v1/employees/:id` | [apps/api/src/employees/employees.controller.ts](../../../apps/api/src/employees/employees.controller.ts) (dòng 66) |
| `OP-c7d43f12ddbf` | `DELETE /api/v1/employees/:id` | [apps/api/src/employees/employees.controller.ts](../../../apps/api/src/employees/employees.controller.ts) (dòng 81) |
| `OP-081e480a9dbe` | `PATCH /api/v1/hrm/contracts/:id` | [apps/api/src/hrm/hrm-contracts.controller.ts](../../../apps/api/src/hrm/hrm-contracts.controller.ts) (dòng 17) |
| `OP-abffa56eba9c` | `GET /api/v1/hrm/departments` | [apps/api/src/hrm/hrm-departments.controller.ts](../../../apps/api/src/hrm/hrm-departments.controller.ts) (dòng 17) |
| `OP-f0acf5349d69` | `POST /api/v1/hrm/departments` | [apps/api/src/hrm/hrm-departments.controller.ts](../../../apps/api/src/hrm/hrm-departments.controller.ts) (dòng 23) |
| `OP-747e864fde0f` | `GET /api/v1/hrm/documents/:id/download` | [apps/api/src/hrm/hrm-documents.controller.ts](../../../apps/api/src/hrm/hrm-documents.controller.ts) (dòng 17) |
| `OP-41d856b4ee88` | `DELETE /api/v1/hrm/documents/:id` | [apps/api/src/hrm/hrm-documents.controller.ts](../../../apps/api/src/hrm/hrm-documents.controller.ts) (dòng 34) |
| `OP-43bece4e85a0` | `GET /api/v1/hrm/employees` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 46) |
| `OP-8820ffd671ac` | `POST /api/v1/hrm/employees` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 52) |
| `OP-1227c7545a6e` | `POST /api/v1/hrm/employees/:id/deactivate` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 65) |
| `OP-52fb33803465` | `POST /api/v1/hrm/employees/:id/account` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 79) |
| `OP-63fc31c57e1d` | `POST /api/v1/hrm/employees/:id/account/reset-password` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 94) |
| `OP-2abb98bdb3ea` | `GET /api/v1/hrm/employees/:id/contracts` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 109) |
| `OP-7a53d995d806` | `POST /api/v1/hrm/employees/:id/contracts` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 115) |
| `OP-9f535853b007` | `GET /api/v1/hrm/employees/:id/documents` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 129) |
| `OP-043fefab2e3d` | `POST /api/v1/hrm/employees/:id/documents/upload` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 135) |
| `OP-cf3391c86d80` | `POST /api/v1/hrm/employees/:id/documents` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 159) |
| `OP-ad0d014f8fe8` | `PATCH /api/v1/hrm/employees/:id` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 174) |
| `OP-36ed21c4e10b` | `GET /api/v1/hrm/employees/:id` | [apps/api/src/hrm/hrm-employees.controller.ts](../../../apps/api/src/hrm/hrm-employees.controller.ts) (dòng 189) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E11-001](../SCENARIOS.md#tc-e11-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
