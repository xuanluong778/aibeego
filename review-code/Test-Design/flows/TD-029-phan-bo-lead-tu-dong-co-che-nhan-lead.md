# Test design FLOW-029: Phân bổ Lead Tự động (Assignment Rules) & Cơ chế Nhận Lead (Claim)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CRM`, `FX-HRM`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001) | P0 | Phân bổ lead theo rule | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001), [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-029-002](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-002) | P1 | Hai người claim một lead | [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001) | Không ([]) |
| [TC-029-003](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-003) | P1 | Rule không khớp/nhân viên nghỉ | [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001) | Không ([]) |
| [TC-029-004](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-004) | P0 | Rule và lead chéo org | [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001) | Không ([]) |
| [TC-029-005](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-005) | P1 | Round-robin và retry | [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001) | Không ([]) |
| [TC-029-900](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001) | Không ([]) |

<a id="tc-029-001"></a>

## TC-029-001 — Phân bổ lead theo rule

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001), [TC-054-001](../flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Rule và 2 sales cùng tenant, đủ quyền
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM, FX-HRM.
- **Isolation**: `runId/workerId/TC-029-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo lead nguồn khớp rule
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Assignee đúng rule; activity/notification đúng người
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-029-002"></a>

## TC-029-002 — Hai người claim một lead

- **Phụ thuộc nghiệp vụ**: [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lead chưa có assignee; hai sales
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM, FX-HRM.
- **Isolation**: `runId/workerId/TC-029-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Claim đồng thời
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không hai chủ trái chính sách; thua nhận lỗi rõ; activity không mâu thuẫn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-029-003"></a>

## TC-029-003 — Rule không khớp/nhân viên nghỉ

- **Phụ thuộc nghiệp vụ**: [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Rule lọc khác nguồn; assignee inactive
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM, FX-HRM.
- **Isolation**: `runId/workerId/TC-029-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dispatch hoặc assign thủ công
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gán người không đủ điều kiện; fallback theo service có thể kiểm chứng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-029-004"></a>

## TC-029-004 — Rule và lead chéo org

- **Phụ thuộc nghiệp vụ**: [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor A; rule/lead/employee B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM, FX-HRM.
- **Isolation**: `runId/workerId/TC-029-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Create rule/assign/claim
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không ghi chéo; chỉ owner có quyền cấu hình theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-029-005"></a>

## TC-029-005 — Round-robin và retry

- **Phụ thuộc nghiệp vụ**: [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Rule có danh sách ứng viên thứ tự cố định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM, FX-HRM.
- **Isolation**: `runId/workerId/TC-029-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dispatch nhiều lead; replay cùng event
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Phân phối theo thuật toán; retry không phân công lại cùng lead tùy tiện
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-029-900"></a>

## TC-029-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-029-001](../flows/TD-029-phan-bo-lead-tu-dong-co-che-nhan-lead.md#tc-029-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM, FX-HRM.
- **Isolation**: `runId/workerId/TC-029-900/attempt`; không truyền artifact sang case khác.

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
| `OP-8398119ca965` | `GET /api/v1/crm/assignment-rules` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 192) |
| `OP-62a93a19f261` | `POST /api/v1/crm/assignment-rules` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 198) |
| `OP-16294112d196` | `DELETE /api/v1/crm/assignment-rules/:id` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 204) |
| `OP-a91bf09d2f11` | `POST /api/v1/crm/leads/:id/claim` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 210) |
| `OP-70fedd0904e1` | `PATCH /api/v1/leads/:id/assign` | [apps/api/src/leads/leads.controller.ts](../../../apps/api/src/leads/leads.controller.ts) (dòng 160) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
