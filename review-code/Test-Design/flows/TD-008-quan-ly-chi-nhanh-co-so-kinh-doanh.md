# Test design FLOW-008: Quản lý Chi nhánh & Cơ sở Kinh doanh (Branches)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-BILLING`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001) | P0 | Tạo và sửa chi nhánh | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-008-002](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-002) | P0 | ID chi nhánh tenant khác | [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001) | Không ([]) |
| [TC-008-003](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-003) | P1 | Vượt quota chi nhánh | [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001) | Không ([]) |
| [TC-008-004](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-004) | P1 | Xóa branch đang tham chiếu | [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001) | Không ([]) |
| [TC-008-005](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-005) | P0 | Phân tách dữ liệu theo branch | [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001) | Không ([]) |
| [TC-008-900](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001) | Không ([]) |

<a id="tc-008-001"></a>

## TC-008-001 — Tạo và sửa chi nhánh

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner; org có quota phù hợp
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-008-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo branch; sửa địa chỉ/GPS; đọc lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Branch đúng tenant; dữ liệu được validate/lưu theo DTO
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-008-002"></a>

## TC-008-002 — ID chi nhánh tenant khác

- **Phụ thuộc nghiệp vụ**: [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Owner A; branch B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-008-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sửa/xóa/lọc với branchId B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không sửa/xem được dữ liệu B; không tạo quan hệ chéo
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-008-003"></a>

## TC-008-003 — Vượt quota chi nhánh

- **Phụ thuộc nghiệp vụ**: [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org tại giới hạn gói
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-008-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi hai create đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt quota; số branch chính xác; lỗi không tạo bản ghi dở
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-008-004"></a>

## TC-008-004 — Xóa branch đang tham chiếu

- **Phụ thuộc nghiệp vụ**: [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Branch có appointment/employee/stock
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-008-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi delete theo contract service
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn hoặc xử lý đúng quy tắc; FK/lịch sử không bị mồ côi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-008-005"></a>

## TC-008-005 — Phân tách dữ liệu theo branch

- **Phụ thuộc nghiệp vụ**: [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai branch cùng org có dữ liệu khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-008-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lọc lịch hẹn/kho/nhân viên theo branch
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lẫn kết quả; bộ lọc không bỏ qua tenant
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-008-900"></a>

## TC-008-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-008-001](../flows/TD-008-quan-ly-chi-nhanh-co-so-kinh-doanh.md#tc-008-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING.
- **Isolation**: `runId/workerId/TC-008-900/attempt`; không truyền artifact sang case khác.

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
| `OP-849e8ea99008` | `GET /api/v1/organizations/branches` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 32) |
| `OP-f6bccb1bc33d` | `POST /api/v1/organizations/branches` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 37) |
| `OP-95b4e2c6fda4` | `PATCH /api/v1/organizations/branches/:id` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 44) |
| `OP-625a635f42e7` | `DELETE /api/v1/organizations/branches/:id` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 55) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
