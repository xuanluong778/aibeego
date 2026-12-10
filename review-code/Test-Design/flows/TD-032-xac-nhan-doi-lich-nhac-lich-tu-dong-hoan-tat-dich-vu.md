# Test design FLOW-032: Xác nhận, Dời lịch, Nhắc lịch Tự động & Hoàn tất Dịch vụ

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-APPOINTMENT`, `FX-AUTOMATION`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001) | P1 | Đổi lịch và trạng thái đúng schema | [TC-031-001](../flows/TD-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md#tc-031-001) | Không ([]) |
| [TC-032-002](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-002) | P1 | Reschedule vào slot bận | [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001) | Không ([]) |
| [TC-032-003](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-003) | P1 | Nhắc lịch là giả lập | [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001) | Không ([]) |
| [TC-032-004](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-004) | P1 | Hủy/no-show và trigger | [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001) | Không ([]) |
| [TC-032-005](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-005) | P0 | Tenant và nhắc lặp | [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001) | Không ([]) |
| [TC-032-900](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001) | Không ([]) |

<a id="tc-032-001"></a>

## TC-032-001 — Đổi lịch và trạng thái đúng schema

- **Phụ thuộc nghiệp vụ**: [TC-031-001](../flows/TD-031-dat-lich-hen-dich-vu-spa-kiem-tra-xung-dot-phong-giuong-ky-thu.md#tc-031-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Appointment SCHEDULED; slot mới trống
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-APPOINTMENT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-032-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Confirm; reschedule; ARRIVED; COMPLETED
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lưu status/thời gian đúng; lead/audit/attribution đồng bộ theo service
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-032-002"></a>

## TC-032-002 — Reschedule vào slot bận

- **Phụ thuộc nghiệp vụ**: [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai lịch cùng resource có giờ xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-APPOINTMENT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-032-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dời lịch vào giờ overlap
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject; lịch cũ và lịch bận giữ nguyên
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-032-003"></a>

## TC-032-003 — Nhắc lịch là giả lập

- **Phụ thuộc nghiệp vụ**: [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lịch có template automation test
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-APPOINTMENT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-032-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Remind thủ công; chạy scanner 24h/2h
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Log simulated=true và realtime theo code; không tuyên bố gửi provider thật
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-032-004"></a>

## TC-032-004 — Hủy/no-show và trigger

- **Phụ thuộc nghiệp vụ**: [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Appointment có lead; trigger spy
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-APPOINTMENT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-032-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chuyển CANCELLED/NO_SHOW riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng mapping pipeline/trigger; không tự sinh Order khi chưa có thao tác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-032-005"></a>

## TC-032-005 — Tenant và nhắc lặp

- **Phụ thuộc nghiệp vụ**: [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor A; appointment B; scanner chạy hai lần
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-APPOINTMENT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-032-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thao tác chéo org; scan lại cùng cửa sổ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- B không đổi; dedupe log/nhắc theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-032-900"></a>

## TC-032-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-032-001](../flows/TD-032-xac-nhan-doi-lich-nhac-lich-tu-dong-hoan-tat-dich-vu.md#tc-032-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CATALOG, FX-CRM, FX-CREDIT, FX-APPOINTMENT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-032-900/attempt`; không truyền artifact sang case khác.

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
| `OP-2f8846d64dd4` | `PATCH /api/v1/appointments/:id/status` | [apps/api/src/appointments/appointments.controller.ts](../../../apps/api/src/appointments/appointments.controller.ts) (dòng 65) |
| `OP-26364792b627` | `POST /api/v1/appointments/:id/reschedule` | [apps/api/src/appointments/appointments.controller.ts](../../../apps/api/src/appointments/appointments.controller.ts) (dòng 74) |
| `OP-539a84f6387c` | `POST /api/v1/appointments/:id/remind` | [apps/api/src/appointments/appointments.controller.ts](../../../apps/api/src/appointments/appointments.controller.ts) (dòng 83) |
| `OP-6c1ad99abe5e` | `DELETE /api/v1/appointments/:id` | [apps/api/src/appointments/appointments.controller.ts](../../../apps/api/src/appointments/appointments.controller.ts) (dòng 88) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
