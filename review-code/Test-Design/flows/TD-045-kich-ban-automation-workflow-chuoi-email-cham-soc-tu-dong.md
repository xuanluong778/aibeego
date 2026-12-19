# Test design FLOW-045: Kịch bản Automation Workflow & Chuỗi Email Chăm sóc Tự động

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-AUTOMATION`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | P1 | Workflow CRM nhiều bước | [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001), [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | Không ([]) |
| [TC-045-002](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-002) | P1 | Flow chưa duyệt/tạm dừng | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |
| [TC-045-003](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-003) | P1 | Trigger replay và delay | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |
| [TC-045-004](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-004) | P0 | Biến và kênh không hợp lệ | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |
| [TC-045-005](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-005) | P0 | Email recipe và CRUD | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |
| [TC-045-101](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-101) | P1 | Pause flow trong lúc delay đang chờ | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |
| [TC-045-102](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-102) | P0 | Chăm sóc sau mua bốn giai đoạn an toàn theo consent, hoàn trả và khiếu nại | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |
| [TC-045-900](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001) | Không ([]) |

<a id="tc-045-001"></a>

## TC-045-001 — Workflow CRM nhiều bước

- **Phụ thuộc nghiệp vụ**: [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001), [TC-030-001](../flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Flow có trigger, delay, template và channel test
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Simulate; approve; dispatch trigger
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Simulate không gửi thật; approve/dispatch tạo đúng execution/steps
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-002"></a>

## TC-045-002 — Flow chưa duyệt/tạm dừng

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Flow DRAFT/PAUSED riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dispatch cùng trigger
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gửi ngoài trạng thái cho phép; log lý do rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-003"></a>

## TC-045-003 — Trigger replay và delay

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cùng dedupeKey; virtual clock trước/sau delay
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Dispatch hai lần; tick
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không chạy bước lặp ngoài policy; đúng thời điểm, đúng người
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-004"></a>

## TC-045-004 — Biến và kênh không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Template thiếu biến; channel B hoặc hết token
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Preview/execute
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không rò dữ liệu/credentials; không render sai người hoặc gửi tùy ý
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-005"></a>

## TC-045-005 — Email recipe và CRUD

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Recipe/CRM stage hợp lệ; version riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. From-recipe; sửa; run; pause/delete
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Dữ liệu theo recipe và quyền; không coi run/simulate đồng nghĩa delivery
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-101"></a>

## TC-045-101 — Pause flow trong lúc delay đang chờ

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Execution đã qua bước đầu và có delayed step chưa tới giờ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [apps/api/src/automation/automation.service.ts](../../../apps/api/src/automation/automation.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Pause flow; advance virtual clock; process delayed job đã tồn tại
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Job kiểm tra lại trạng thái flow trước side effect; không gửi bước tiếp khi flow đã pause; log phân biệt deferred/skipped với sent; không nói đã thu hồi bước gửi trước đó
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-102"></a>

## TC-045-102 — Chăm sóc sau mua bốn giai đoạn an toàn theo consent, hoàn trả và khiếu nại

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Đơn mua nhiều sản phẩm, khách OPTED_IN/UNKNOWN, bản mẫu chứa tự giảm giá/upsell, hoàn một phần và tin khiếu nại
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [packages/shared/src/post-purchase-care.ts](../../../packages/shared/src/post-purchase-care.ts), [apps/api/src/automation/post-purchase-care.service.ts](../../../apps/api/src/automation/post-purchase-care.service.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Tạo nháp 4 chặng, xử lý hoàn trả/khiếu nại và thử approve gửi pre-outbound
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chặn 403 mọi cấu hình tự tạo ưu đãi/hoàn tiền/upsell/bật tự động hoặc mẫu chưa duyệt; chặn REPURCHASE_TIMING khi thiếu OPTED_IN; hủy ngay khi hoàn/khiếu nại trước gửi
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-045-900"></a>

## TC-045-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-045-001](../flows/TD-045-kich-ban-automation-workflow-chuoi-email-cham-soc-tu-dong.md#tc-045-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-EMAIL, FX-MESSAGING, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-045-900/attempt`; không truyền artifact sang case khác.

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
| `OP-f6fd4c27e7dc` | `GET /api/v1/automation/variables` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 55) |
| `OP-d1c37182f3f0` | `GET /api/v1/automation/quote-followup/contract` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 61) |
| `OP-5bfd5b71e6b3` | `POST /api/v1/automation/quote-followup/draft` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 67) |
| `OP-6d2dc9aab7f0` | `POST /api/v1/automation/quote-followup/evaluate-preview` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 76) |
| `OP-5aba42e32ad3` | `GET /api/v1/automation/quote-followup/drafts` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 82) |
| `OP-f618cfb9b215` | `POST /api/v1/automation/quote-followup/drafts/:id/approve-and-send` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 88) |
| `OP-2555aa26f17c` | `POST /api/v1/automation/quote-followup/drafts/:id/dismiss` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 94) |
| `OP-520709b29688` | `POST /api/v1/automation/quote-followup/quote-event` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 104) |
| `OP-ed157d9e857a` | `GET /api/v1/automation/templates` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 124) |
| `OP-fe4431cd06fe` | `POST /api/v1/automation/templates` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 130) |
| `OP-faf32c07988b` | `PATCH /api/v1/automation/templates/:id` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 136) |
| `OP-301300a82eea` | `POST /api/v1/automation/templates/:id/preview` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 146) |
| `OP-582699b6a516` | `DELETE /api/v1/automation/templates/:id` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 156) |
| `OP-062e99ea6b87` | `GET /api/v1/automation/funnels` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 162) |
| `OP-74fe26f29c50` | `GET /api/v1/automation/flows` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 168) |
| `OP-f73ce678f9a5` | `POST /api/v1/automation/flows` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 174) |
| `OP-0f527413ab2a` | `PATCH /api/v1/automation/flows/:id` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 180) |
| `OP-be762fcc0ae5` | `POST /api/v1/automation/flows/:id/approve` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 190) |
| `OP-a434aef27680` | `DELETE /api/v1/automation/flows/:id` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 196) |
| `OP-7c3ae6aa7763` | `PATCH /api/v1/automation/flows/:id/pause` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 202) |
| `OP-e00dde098f97` | `POST /api/v1/automation/flows/:id/simulate` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 212) |
| `OP-be1b90953692` | `GET /api/v1/automation/logs` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 222) |
| `OP-acf7eb0cefc5` | `POST /api/v1/automation/quote-followup/process-transaction-event` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 229) |
| `OP-b06bb1498a06` | `GET /api/v1/automation/quote-followup/stop-reasons` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 245) |
| `OP-5ae52fbf6b79` | `GET /api/v1/automation/post-purchase/contract` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 252) |
| `OP-dc4e51ba62b3` | `POST /api/v1/automation/post-purchase/draft-flow` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 259) |
| `OP-3087441ada64` | `POST /api/v1/automation/post-purchase/drafts-from-transaction` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 269) |
| `OP-e8752ff37b3b` | `POST /api/v1/automation/post-purchase/adjust-for-event` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 279) |
| `OP-6cb2e355ff09` | `GET /api/v1/automation/post-purchase/drafts` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 289) |
| `OP-b959ac08a23c` | `POST /api/v1/automation/post-purchase/drafts/:id/approve-send` | [apps/api/src/automation/automation.controller.ts](../../../apps/api/src/automation/automation.controller.ts) (dòng 296) |
| `OP-7adb0bde0518` | `GET /api/v1/email-marketing/automations/recipes` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 416) |
| `OP-af73f9f11608` | `GET /api/v1/email-marketing/automations/crm-stages` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 422) |
| `OP-76e084c64e83` | `GET /api/v1/email-marketing/automations` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 428) |
| `OP-d68a0bd7f784` | `POST /api/v1/email-marketing/automations/from-recipe` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 434) |
| `OP-5abe4d2e57bc` | `POST /api/v1/email-marketing/automations` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 443) |
| `OP-ebf6e71f5a22` | `PATCH /api/v1/email-marketing/automations/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 449) |
| `OP-0fe7d0a33eb8` | `DELETE /api/v1/email-marketing/automations/:id` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 459) |
| `OP-f7ca221bb3a2` | `POST /api/v1/email-marketing/automations/:id/run` | [apps/api/src/email-marketing/email-marketing.controller.ts](../../../apps/api/src/email-marketing/email-marketing.controller.ts) (dòng 465) |
| `OP-c1c9b203dc96` | `GET /api/v1/organizations/vertical-templates` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 31) |
| `OP-200aa3ecc6a1` | `POST /api/v1/organizations/vertical-templates/apply` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 36) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
