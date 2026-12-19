# Test design FLOW-028: Tiếp nhận Lead, Khử trùng lặp & Hợp nhất Định danh Khách hàng 360

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CRM`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | P0 | Tạo và tìm customer/lead | [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001) | Không ([]) |
| [TC-028-002](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-002) | P0 | Chuẩn hóa và nghi trùng | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-028-003](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-003) | P0 | Merge và undo identity | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-028-004](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-004) | P0 | Cross tenant và ghi chú | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-028-005](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-005) | P0 | Hai lead cùng danh tính đồng thời | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-028-101](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-101) | P0 | Merge giữ tham chiếu đúng phạm vi hiện có | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-028-102](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-102) | P0 | Phân loại khách hàng đa tín hiệu có bằng chứng và tách hợp nhất an toàn | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-028-900](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |

<a id="tc-028-001"></a>

## TC-028-001 — Tạo và tìm customer/lead

- **Phụ thuộc nghiệp vụ**: [TC-007-001](../flows/TD-007-thiet-lap-to-chuc-ho-so-thuong-hieu-doanh-nghiep.md#tc-007-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Customer A có phone chuẩn; dữ liệu nhập mới
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create; list/search; mở 360/history
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dữ liệu đúng nguồn/tenant; lịch sử nối đúng customer
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-002"></a>

## TC-028-002 — Chuẩn hóa và nghi trùng

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Phone có khoảng trắng/+84/0 và email khác case
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Nhập từng biến thể; xem duplicates
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Khớp quy tắc chuẩn hóa; không gộp nhầm hai người chỉ vì tên giống
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-003"></a>

## TC-028-003 — Merge và undo identity

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai identity cùng tenant; merge log hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Merge; undo ở endpoint hỗ trợ
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quan hệ/lịch sử đúng; không gán quyền undo cho cơ chế không hỗ trợ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-004"></a>

## TC-028-004 — Cross tenant và ghi chú

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Customer B; staff A có quyền riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Read/edit/note/delete/merge ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không dữ liệu/side effect B; 360 không leak lịch sử chéo
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-005"></a>

## TC-028-005 — Hai lead cùng danh tính đồng thời

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Phone/email giống nhau; request riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create song song; kiểm tra linkage
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vi phạm unique/khử trùng theo contract; outbox/customer link không mồ côi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-101"></a>

## TC-028-101 — Merge giữ tham chiếu đúng phạm vi hiện có

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai customer cùng tenant; có Lead, Appointment, Order dịch vụ, CrmTask, AutomationLog và SalesOrder riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: RECON (Đối soát số liệu bằng oracle độc lập), ST (Chuyển trạng thái).
- **Nguồn đối chiếu**: [apps/api/src/crm/customer-360.service.ts](../../../apps/api/src/crm/customer-360.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Merge vào customer đích; so từng FK và 360 với snapshot đầu
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Lead/Appointment/Order/CrmTask/AutomationLog chuyển sang primary; secondary inactive/mergedIntoId và có log snapshot; SalesOrder chưa được update trong hàm này phải ghi nhận là giới hạn, không tuyên bố đã gộp mọi đơn POS
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-102"></a>

## TC-028-102 — Phân loại khách hàng đa tín hiệu có bằng chứng và tách hợp nhất an toàn

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Khách có Order/SalesOrder, lịch hẹn, hội thoại đa kênh và log merge cũ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [packages/shared/src/customer-classification.ts](../../../packages/shared/src/customer-classification.ts), [packages/shared/src/customer-classification-signals.ts](../../../packages/shared/src/customer-classification-signals.ts), [apps/api/src/customers/customer-classification.service.ts](../../../apps/api/src/customers/customer-classification.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Chấm classification, override, unmerge và kiểm tra lịch sử merge
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Bắt buộc kèm bằng chứng thật, không bịa trạng thái khi thiếu dữ liệu; giữ nguyên tách biệt quyền OPTED_IN khi hợp nhất/tách bản ghi
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-028-900"></a>

## TC-028-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-028-900/attempt`; không truyền artifact sang case khác.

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
| `OP-c279a7dcc459` | `GET /api/v1/crm/customers/:id/360` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 237) |
| `OP-7d2d99db0e54` | `GET /api/v1/crm/customers/:id/duplicates` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 243) |
| `OP-b3c1e6833db0` | `POST /api/v1/crm/customers/merge` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 249) |
| `OP-9870da566b51` | `GET /api/v1/crm/customers/:id/merge-logs` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 260) |
| `OP-3f8cdca68bb3` | `POST /api/v1/crm/customers/merge-logs/:logId/unmerge` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 266) |
| `OP-10b979ebf63c` | `GET /api/v1/crm/customers/:id/classification` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 272) |
| `OP-5a05b41d1fd3` | `POST /api/v1/crm/customers/:id/classification/override` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 278) |
| `OP-2429ed1b4411` | `DELETE /api/v1/crm/customers/:id/classification/override` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 294) |
| `OP-23f13fd774ea` | `GET /api/v1/crm/leads/:leadId/journey` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 300) |
| `OP-b859bc3c8f12` | `GET /api/v1/customers/sources` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 27) |
| `OP-02fa417231a1` | `GET /api/v1/customers/classification-options` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 33) |
| `OP-4ea525252a22` | `GET /api/v1/customers` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 39) |
| `OP-f21c034a1d07` | `GET /api/v1/customers/:id/history` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 45) |
| `OP-8665d388d866` | `POST /api/v1/customers/:id/notes` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 51) |
| `OP-51012401260f` | `GET /api/v1/customers/:id` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 61) |
| `OP-6803d012e2c8` | `POST /api/v1/customers` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 67) |
| `OP-f2b612de404a` | `PATCH /api/v1/customers/:id` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 73) |
| `OP-31c2b0bc76d0` | `DELETE /api/v1/customers/:id` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 79) |
| `OP-8a73a1b4a20e` | `GET /api/v1/contacts` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 92) |
| `OP-f2d6d3282ad0` | `POST /api/v1/contacts` | [apps/api/src/customers/customers.controller.ts](../../../apps/api/src/customers/customers.controller.ts) (dòng 97) |
| `OP-f39ed17a01bd` | `GET /api/v1/leads` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 46) |
| `OP-e7aa47acf858` | `GET /api/v1/leads/kanban` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 52) |
| `OP-ff2a1ca9317c` | `GET /api/v1/leads/kanban/:status` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 58) |
| `OP-83d0c5c07bdb` | `GET /api/v1/leads/alerts/stale` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 68) |
| `OP-4a40c5cb9330` | `GET /api/v1/leads/funnel/stats` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 74) |
| `OP-42e2230ccffb` | `GET /api/v1/leads/pipeline-counts` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 80) |
| `OP-cbec344db991` | `GET /api/v1/leads/funnel/analytics` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 86) |
| `OP-36cbc4b37f49` | `GET /api/v1/leads/:id/journey` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 92) |
| `OP-4cc1055e637c` | `GET /api/v1/leads/saved-views` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 98) |
| `OP-35206e96825a` | `POST /api/v1/leads/saved-views` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 104) |
| `OP-15b79acc6fe2` | `PATCH /api/v1/leads/saved-views/:id` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 110) |
| `OP-0b59234c16ef` | `DELETE /api/v1/leads/saved-views/:id` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 120) |
| `OP-ffeae70a9a33` | `POST /api/v1/leads/bulk` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 126) |
| `OP-779b7b184a5a` | `GET /api/v1/leads/:id` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 132) |
| `OP-ff21e820c24c` | `POST /api/v1/leads` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 138) |
| `OP-f93998cc7a73` | `PATCH /api/v1/leads/:id` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 144) |
| `OP-d6deae2e7ca4` | `PATCH /api/v1/leads/:id/status` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 150) |
| `OP-8685f782b678` | `POST /api/v1/leads/:id/convert-customer` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 166) |
| `OP-996f9af32b01` | `GET /api/v1/leads/:id/activity` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 172) |
| `OP-0d5a08bb6834` | `POST /api/v1/leads/:id/notes` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 178) |
| `OP-3ff756f5b65f` | `DELETE /api/v1/leads/:id` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 188) |
| `OP-504aeb9e1fca` | `GET /api/v1/messaging-identities` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 21) |
| `OP-8f6b9ce00dbd` | `GET /api/v1/messaging-identities/merge-logs` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 27) |
| `OP-9d6edecf1cdd` | `GET /api/v1/messaging-identities/:id` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 36) |
| `OP-c912fbf3004d` | `GET /api/v1/messaging-identities/:id/suggest-links` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 42) |
| `OP-2c1a1d936b6d` | `POST /api/v1/messaging-identities/upsert` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 48) |
| `OP-0e2b5f48cc54` | `PATCH /api/v1/messaging-identities/:id/link` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 54) |
| `OP-47909effe655` | `POST /api/v1/messaging-identities/:id/link-verified-phone` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 60) |
| `OP-6a6d7d1f332d` | `POST /api/v1/messaging-identities/merge` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 66) |
| `OP-f7d603033bcf` | `POST /api/v1/messaging-identities/merge-logs/:logId/undo` | [apps/api/src/messaging-identity/messaging-identity.controller.ts](../../../apps/api/src/messaging-identity/messaging-identity.controller.ts) (dòng 72) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E10-006](../SCENARIOS.md#tc-e10-006) | [TC-E10-005](../SCENARIOS.md#tc-e10-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
