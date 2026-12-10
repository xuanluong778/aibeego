# Test design FLOW-070: AI hỗ trợ task, chính sách người dùng và ngân sách credit

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORK-AI`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | P0 | AI assist dạng nháp | [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001), [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001) | Không ([]) |
| [TC-070-002](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-002) | P0 | Budget/policy/flag không cho phép | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-070-003](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-003) | P1 | Request key lặp/đổi nội dung | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-070-004](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-004) | P1 | 429 và concurrency | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-070-005](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-005) | P0 | Provider lỗi/JSON sai/prompt injection | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-070-006](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-006) | P0 | Thu hồi quyền giữa cuộc gọi | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-070-101](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-101) | P0 | Hai người tranh phần ngân sách còn lại | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-070-900](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |

<a id="tc-070-001"></a>

## TC-070-001 — AI assist dạng nháp

- **Phụ thuộc nghiệp vụ**: [TC-065-001](../flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001), [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor EDIT được approve; ngân sách/credit đủ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Assist với requestId duy nhất và stub JSON chuẩn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trả summary/checklist/risks; không tự sửa task/ACL; ghi request/cost
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-002"></a>

## TC-070-002 — Budget/policy/flag không cho phép

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org/member limit cạn; user chưa approve; ai=false riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Assist
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không gọi provider/charge; reason đúng; không bỏ ACL nhờ có ngân sách
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-003"></a>

## TC-070-003 — Request key lặp/đổi nội dung

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một request SUCCEEDED và request RUNNING riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Replay cùng/khác inputHash
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Cached đúng nội dung; conflict cho key khác nội dung/đang chạy; không double charge
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-004"></a>

## TC-070-004 — 429 và concurrency

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 3 request RUNNING; 5 request trong phút
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi request vượt ngưỡng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- 429 theo contract; không tạo charge dư; window reset đúng clock
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-005"></a>

## TC-070-005 — Provider lỗi/JSON sai/prompt injection

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Stub timeout/sai JSON; description chứa lệnh đổi quyền
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Assist từng trường hợp
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Validate output; không chạy tool/link; ledger/status phản ánh charge thực
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-006"></a>

## TC-070-006 — Thu hồi quyền giữa cuộc gọi

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Actor hợp lệ trước call, ACL/policy đổi trước return
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Hoàn tất response stub
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Tái kiểm tra quyền; không lộ kết quả; cost không giả hoàn nếu đã commit
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-101"></a>

## TC-070-101 — Hai người tranh phần ngân sách còn lại

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Budget org còn20, hai member mỗi người còn20; hai request ước tính20; ví đủ cho cả hai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: CONC (Tranh chấp đồng thời), BVA (Giá trị biên).
- **Nguồn đối chiếu**: [apps/api/src/work-management/work-ai.service.ts](../../../apps/api/src/work-management/work-ai.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Giữ barrier trước provider rồi gửi đồng thời
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Org không cho hai request cùng tiêu ngân sách20; tính cả RUNNING/reserved; request bị từ chối không gọi provider hoặc charge; usage cuối khớp ledger
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-070-900"></a>

## TC-070-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-070-001](../flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-HRM, FX-CREDIT, FX-WORKSPACE, FX-WORK, FX-WORK-AI.
- **Isolation**: `runId/workerId/TC-070-900/attempt`; không truyền artifact sang case khác.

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
| `OP-8f7626feb268` | `GET /api/v1/work-management/ai/policy` | [apps/api/src/work-management/work-ai.controller.ts](../../../apps/api/src/work-management/work-ai.controller.ts) (dòng 35) |
| `OP-f4552491b233` | `PATCH /api/v1/work-management/ai/policy` | [apps/api/src/work-management/work-ai.controller.ts](../../../apps/api/src/work-management/work-ai.controller.ts) (dòng 38) |
| `OP-f7c273acf5b7` | `POST /api/v1/work-management/ai/assist` | [apps/api/src/work-management/work-ai.controller.ts](../../../apps/api/src/work-management/work-ai.controller.ts) (dòng 41) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E13-001](../SCENARIOS.md#tc-e13-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
