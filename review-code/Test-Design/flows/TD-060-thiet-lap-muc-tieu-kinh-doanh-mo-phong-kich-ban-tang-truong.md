# Test design FLOW-060: Thiết lập Mục tiêu Kinh doanh & Mô phỏng Kịch bản Tăng trưởng

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ORG`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001) | P1 | Tính kịch bản không cần doanh thu thật | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-060-002](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-002) | P1 | Tỷ lệ và mẫu số biên | [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001) | Không ([]) |
| [TC-060-003](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-003) | P1 | So nhiều kịch bản | [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001) | Không ([]) |
| [TC-060-004](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-004) | P0 | Tenant và quyền xóa | [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001) | Không ([]) |
| [TC-060-005](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-005) | P1 | Làm tròn và đơn vị | [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001) | Không ([]) |
| [TC-060-900](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001) | Không ([]) |

<a id="tc-060-001"></a>

## TC-060-001 — Tính kịch bản không cần doanh thu thật

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org dữ liệu trống; AOV/conversion/budget hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG.
- **Isolation**: `runId/workerId/TC-060-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Calculate rồi save/get
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Kết quả theo công thức; lưu đúng input; không đòi đơn thực tế
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-060-002"></a>

## TC-060-002 — Tỷ lệ và mẫu số biên

- **Phụ thuộc nghiệp vụ**: [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Conversion 0/âm/>100; AOV 0; số rất lớn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG.
- **Isolation**: `runId/workerId/TC-060-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Calculate các biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject hoặc xử lý đúng DTO; không NaN/Infinity/số lead âm
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-060-003"></a>

## TC-060-003 — So nhiều kịch bản

- **Phụ thuộc nghiệp vụ**: [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai scenario input khác nhau cùng user
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG.
- **Isolation**: `runId/workerId/TC-060-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. List/filter/detail/delete một scenario
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không ghi đè kịch bản khác; kết quả không cache nhầm input
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-060-004"></a>

## TC-060-004 — Tenant và quyền xóa

- **Phụ thuộc nghiệp vụ**: [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Scenario B; actor A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG.
- **Isolation**: `runId/workerId/TC-060-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. GET/DELETE ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không xem/xóa B; không lộ giả định kinh doanh
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-060-005"></a>

## TC-060-005 — Làm tròn và đơn vị

- **Phụ thuộc nghiệp vụ**: [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đầu vào cho kết quả lead phân số; VND
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG.
- **Isolation**: `runId/workerId/TC-060-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Calculate; đối chiếu expected độc lập
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quy tắc làm tròn/đơn vị rõ; UI không đổi tỷ lệ phần trăm thành số sai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-060-900"></a>

## TC-060-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-060-001](../flows/TD-060-thiet-lap-muc-tieu-kinh-doanh-mo-phong-kich-ban-tang-truong.md#tc-060-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG.
- **Isolation**: `runId/workerId/TC-060-900/attempt`; không truyền artifact sang case khác.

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
| `OP-162047b092fd` | `GET /api/v1/business-goals` | [apps/api/src/business-goals/business-goals.controller.ts](../../../apps/api/src/business-goals/business-goals.controller.ts) (dòng 18) |
| `OP-ecabfee0d444` | `POST /api/v1/business-goals/calculate` | [apps/api/src/business-goals/business-goals.controller.ts](../../../apps/api/src/business-goals/business-goals.controller.ts) (dòng 23) |
| `OP-e7700cec30e2` | `POST /api/v1/business-goals` | [apps/api/src/business-goals/business-goals.controller.ts](../../../apps/api/src/business-goals/business-goals.controller.ts) (dòng 28) |
| `OP-ef721c19f092` | `GET /api/v1/business-goals/:id` | [apps/api/src/business-goals/business-goals.controller.ts](../../../apps/api/src/business-goals/business-goals.controller.ts) (dòng 33) |
| `OP-386573d0ab96` | `DELETE /api/v1/business-goals/:id` | [apps/api/src/business-goals/business-goals.controller.ts](../../../apps/api/src/business-goals/business-goals.controller.ts) (dòng 38) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
