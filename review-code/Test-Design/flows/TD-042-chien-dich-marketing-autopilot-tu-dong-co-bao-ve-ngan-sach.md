# Test design FLOW-042: Chiến dịch Marketing Autopilot Tự động Có Bảo vệ Ngân sách (Missions & Guardrails)

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ADS`, `FX-AUTOMATION`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | P1 | Mission có phê duyệt | [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001), [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001), [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | Không ([]) |
| [TC-042-002](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-002) | P1 | Budget simulation và stop-loss | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-003](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-003) | P0 | Proposal stale/approve lại | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-004](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-004) | P1 | Lỗi một asset và resume | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-005](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-005) | P0 | Tenant/context và project CRUD | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-006](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-006) | P1 | Learning không tự quyết định mới | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-101](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-101) | P0 | Gói duyệt Autopilot khóa phiên bản phạm vi và chặn thực thi sau thu hồi | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-102](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-102) | P0 | Thực thi Autopilot nối AutoPost thật và phân biệt bốn trạng thái kết quả | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |
| [TC-042-900](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001) | Không ([]) |

<a id="tc-042-001"></a>

## TC-042-001 — Mission có phê duyệt

- **Phụ thuộc nghiệp vụ**: [TC-041-001](../flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001), [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001), [TC-044-001](../flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Project/context A; planner/provider stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Autofill/plan/confirm/approve
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Assets được tạo theo bản duyệt; execution log liên kết project/mission
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-002"></a>

## TC-042-002 — Budget simulation và stop-loss

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Mốc spend/ROAS trước/đúng/sau ngưỡng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Quét outcome và mô phỏng budget
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt guardrail; stop-loss theo phép tính xác định; không auto resume
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-003"></a>

## TC-042-003 — Proposal stale/approve lại

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Outcome proposal version cũ hoặc đã apply
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Approve lặp và sau dữ liệu thay đổi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không thay ngân sách trùng; yêu cầu review khi điều kiện thay
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-004"></a>

## TC-042-004 — Lỗi một asset và resume

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LP tạo được nhưng email/ads stub lỗi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Execute; resume có kiểm soát
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Giữ dấu vết bước xong; không nhân đôi asset; trạng thái không xanh giả
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-005"></a>

## TC-042-005 — Tenant/context và project CRUD

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai org có context/mission riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Filter/edit/delete/poll bằng A với ID B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không rò ngữ cảnh hoặc asset B; state guard áp dụng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-006"></a>

## TC-042-006 — Learning không tự quyết định mới

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Mission đã có bài học/outcome
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo plan/proposal mới và chưa duyệt
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Phân biệt gợi ý với hành động; không chạy provider trước phê duyệt cần thiết
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-101"></a>

## TC-042-101 — Gói duyệt Autopilot khóa phiên bản phạm vi và chặn thực thi sau thu hồi

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Gói chờ duyệt đủ/thiếu tồn kho-lịch trống; hai actor duyệt đồng thời hoặc thu hồi trước chạy
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [packages/shared/src/marketing-autopilot-approval.ts](../../../packages/shared/src/marketing-autopilot-approval.ts), [apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts](../../../apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts), [apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts](../../../apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Preview gói, duyệt theo version/scope, sửa rồi chạy lại bản duyệt cũ
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Khóa snapshot version/scope; duyệt trùng hoặc thu hồi phải từ chối nhất quán; thiếu tồn/lịch báo rõ lý do trước khi tạo job thực thi
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-102"></a>

## TC-042-102 — Thực thi Autopilot nối AutoPost thật và phân biệt bốn trạng thái kết quả

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Mission đã duyệt có bước phụ thuộc, cờ production guard, provider thành công/lỗi/timeout từng phần
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [packages/shared/src/marketing-autopilot-approval.ts](../../../packages/shared/src/marketing-autopilot-approval.ts), [apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts](../../../apps/api/src/marketing-autopilot/orchestrator/approval-package-readiness.util.ts), [apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts](../../../apps/api/src/marketing-autopilot/orchestrator/approval-snapshot-state.util.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Chạy mission orchestrator và đọc trạng thái cuối cùng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Nối AutoPostService thật không giả thành công; dừng bước chưa chạy khi lỗi phụ thuộc; phân biệt COMPLETED, BLOCKED, UNKNOWN và PARTIAL_FAILURE
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-042-900"></a>

## TC-042-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-042-001](../flows/TD-042-chien-dich-marketing-autopilot-tu-dong-co-bao-ve-ngan-sach.md#tc-042-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-EMAIL, FX-MESSAGING, FX-ADS, FX-AUTOMATION.
- **Isolation**: `runId/workerId/TC-042-900/attempt`; không truyền artifact sang case khác.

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
| `OP-c72fa416d7b1` | `GET /api/v1/marketing-autopilot/context` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 47) |
| `OP-68b3cc9b5b87` | `POST /api/v1/marketing-autopilot/context/refresh` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 52) |
| `OP-a979d6be5ef1` | `GET /api/v1/marketing-autopilot/status` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 57) |
| `OP-a30ce76fb8a2` | `GET /api/v1/marketing-autopilot/form-options` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 62) |
| `OP-a570739b9ab7` | `POST /api/v1/marketing-autopilot/autofill` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 68) |
| `OP-bf1a8b11a98b` | `GET /api/v1/marketing-autopilot/projects/filter-options` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 73) |
| `OP-5099cb4472ae` | `GET /api/v1/marketing-autopilot/projects` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 78) |
| `OP-dbe184d7a2a9` | `GET /api/v1/marketing-autopilot/projects/:id` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 83) |
| `OP-16e53ce32193` | `POST /api/v1/marketing-autopilot/projects` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 88) |
| `OP-bb4b19dcdad1` | `PATCH /api/v1/marketing-autopilot/projects/:id` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 93) |
| `OP-791c6ca3211f` | `DELETE /api/v1/marketing-autopilot/projects/:id` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 102) |
| `OP-510b366efb56` | `GET /api/v1/marketing-autopilot/projects/:id/plan` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 107) |
| `OP-c2b962680740` | `POST /api/v1/marketing-autopilot/projects/:id/content-ideas/regenerate` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 113) |
| `OP-15ce1f8ff4c8` | `POST /api/v1/marketing-autopilot/projects/:id/content-ideas/:ideaIndex/save-studio` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 122) |
| `OP-45306c258959` | `GET /api/v1/marketing-autopilot/projects/:id/content-ideas` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 131) |
| `OP-3e3f91d8a42e` | `POST /api/v1/marketing-autopilot/projects/:id/confirm` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 136) |
| `OP-f3173c1a9747` | `GET /api/v1/marketing-autopilot/projects/:id/mission` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 148) |
| `OP-bd09fb431d48` | `GET /api/v1/marketing-autopilot/missions/:missionId` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 153) |
| `OP-eb3fd95c8ecb` | `POST /api/v1/marketing-autopilot/missions/:missionId/resume` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 158) |
| `OP-037548d6284a` | `POST /api/v1/marketing-autopilot/missions/:missionId/approve` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 164) |
| `OP-691c4aed50a6` | `POST /api/v1/marketing-autopilot/missions/:missionId/revoke` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 176) |
| `OP-337b9852d5f7` | `POST /api/v1/marketing-autopilot/missions/:missionId/stop-remaining` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 186) |
| `OP-dad34658acca` | `GET /api/v1/marketing-autopilot/business-learnings` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 195) |
| `OP-70a6d5f77f1a` | `GET /api/v1/marketing-autopilot/outcome-tracks` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 200) |
| `OP-6c4a7b558b88` | `POST /api/v1/marketing-autopilot/outcome-tracks/evaluate-due` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 205) |
| `OP-e8a518ae032e` | `GET /api/v1/marketing-autopilot/missions/:missionId/outcome-loop` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 211) |
| `OP-cea7db51b84d` | `GET /api/v1/marketing-autopilot/missions/:missionId/optimization-proposals` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 216) |
| `OP-8e77ba0cb69c` | `POST /api/v1/marketing-autopilot/optimization-proposals/:proposalId/approve` | [apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts](../../../apps/api/src/marketing-autopilot/marketing-autopilot.controller.ts) (dòng 222) |
| `OP-b20415c1aa09` | `GET /api/v1/organizations/readiness` | [apps/api/src/organizations/organizations.controller.ts](../../../apps/api/src/organizations/organizations.controller.ts) (dòng 26) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
