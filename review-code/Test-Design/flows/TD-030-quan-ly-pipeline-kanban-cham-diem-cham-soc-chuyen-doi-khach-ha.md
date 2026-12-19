# Test design FLOW-030: Quản lý Pipeline Kanban, Chấm điểm, Chăm sóc & Chuyển đổi Khách hàng

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CRM`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | P1 | Lead đi qua pipeline | [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | Không ([]) |
| [TC-030-002](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-002) | P1 | Stage không thuộc pipeline | [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |
| [TC-030-003](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-003) | P1 | Saved view và phân trang | [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |
| [TC-030-004](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-004) | P1 | Stale alert | [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |
| [TC-030-005](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-005) | P0 | Convert lặp/permission | [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |
| [TC-030-101](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-101) | P0 | Dừng nhắc hỏi giá đúng cơ hội/sản phẩm và kiểm tra trước gửi | [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |
| [TC-030-900](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |

<a id="tc-030-001"></a>

## TC-030-001 — Lead đi qua pipeline

- **Phụ thuộc nghiệp vụ**: [TC-028-001](../flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lead NEW, stages cùng pipeline
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Ghi note; đổi stage; convert customer
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Stage/status/activity nhất quán; conversion không tạo customer thừa
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-030-002"></a>

## TC-030-002 — Stage không thuộc pipeline

- **Phụ thuộc nghiệp vụ**: [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lead A; stage pipeline/org khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đổi stage/status
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reject; không phá pipeline hoặc lịch sử
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-030-003"></a>

## TC-030-003 — Saved view và phân trang

- **Phụ thuộc nghiệp vụ**: [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Nhiều lead khác nguồn/trạng thái
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lưu filter; reload; đi qua các trang
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Filter và counts đúng; không mất/lặp lead qua trang theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-030-004"></a>

## TC-030-004 — Stale alert

- **Phụ thuộc nghiệp vụ**: [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Clock trước/đúng/sau ngưỡng lead chưa tương tác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Quét cảnh báo; ghi hoạt động rồi quét
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng ngưỡng; không cảnh báo lặp ngoài dedupe; hoạt động mới được tính
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-030-005"></a>

## TC-030-005 — Convert lặp/permission

- **Phụ thuộc nghiệp vụ**: [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Lead đủ điều kiện; actor thiếu quyền ở context riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Convert đồng thời/lặp; thử edit trái quyền
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo dữ liệu trùng; thiếu quyền không đổi note/stage/customer
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-030-101"></a>

## TC-030-101 — Dừng nhắc hỏi giá đúng cơ hội/sản phẩm và kiểm tra trước gửi

- **Phụ thuộc nghiệp vụ**: [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Khách hỏi hai dịch vụ độc lập, một dịch vụ vừa mua (gồm COD thu/chưa thu), cùng task thủ công
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [packages/shared/src/quote-followup-workflow.ts](../../../packages/shared/src/quote-followup-workflow.ts), [packages/shared/src/transaction-stop-followup.ts](../../../packages/shared/src/transaction-stop-followup.ts), [apps/api/src/automation/quote-followup.service.ts](../../../apps/api/src/automation/quote-followup.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Xử lý sự kiện giao dịch, phát lại trùng event và duyệt gửi nháp
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chỉ dừng nháp/job/task khớp cơ hội/sản phẩm đã mua sau báo giá; giữ cơ hội khác và task thủ công; loại PLATFORM_BILLING & COD chưa thu; kiểm tra lại trước outbound
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-030-900"></a>

## TC-030-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-SCHEMA, FX-AUTH, FX-ORG, FX-CRM.
- **Isolation**: `runId/workerId/TC-030-900/attempt`; không truyền artifact sang case khác.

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
| `OP-4ec89ffda26b` | `GET /api/v1/crm/pipeline` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 189) |
| `OP-dc3b4a319ca8` | `GET /api/v1/crm/pipelines` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 195) |
| `OP-b9e2b58c59dc` | `POST /api/v1/crm/pipeline/stages` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 201) |
| `OP-617b8690739b` | `PATCH /api/v1/crm/pipeline/stages/:id/deactivate` | [apps/api/src/crm/crm.controller.ts](../../../apps/api/src/crm/crm.controller.ts) (dòng 207) |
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

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-005](../SCENARIOS.md#tc-e02-005) | [TC-E02-004](../SCENARIOS.md#tc-e02-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
