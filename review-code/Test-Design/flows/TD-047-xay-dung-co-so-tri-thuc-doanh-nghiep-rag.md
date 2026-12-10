# Test design FLOW-047: Xây dựng Cơ sở Tri thức Doanh nghiệp RAG (Multi-source Ingest & Embedding)

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-KB`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | P1 | Ingest và tìm kiếm KB | [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001) | Không ([]) |
| [TC-047-002](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-002) | P0 | SSRF/file độc hại | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-047-003](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-003) | P1 | Sync/reindex lặp | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-047-004](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-004) | P0 | Tenant KB/bot | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-047-005](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-005) | P0 | Xóa nguồn và provider lỗi | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-047-101](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-101) | P0 | Nội dung KB chứa lệnh giả và câu hỏi ngoài dữ kiện | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-047-900](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |

<a id="tc-047-001"></a>

## TC-047-001 — Ingest và tìm kiếm KB

- **Phụ thuộc nghiệp vụ**: [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Tài liệu có câu trả lời chuẩn; embedding stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import text/file/url; index; search
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chunk/source đúng KB; câu trả lời/nguồn truy xuất đối chiếu được
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-047-002"></a>

## TC-047-002 — SSRF/file độc hại

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Private URL/redirect; file quá lớn/sai loại
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn theo policy; không crawl nội mạng hoặc lưu tài liệu hỏng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-047-003"></a>

## TC-047-003 — Sync/reindex lặp

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Nguồn URL có version v1/v2
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sync hai lần; reindex
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không nhân đôi chunk ngoài policy; nguồn/version và dữ liệu tìm kiếm nhất quán
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-047-004"></a>

## TC-047-004 — Tenant KB/bot

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: KB A/B khác dữ kiện; actor A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Search/export/gắn bot với KB B
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không rò chunk/docs B; bot không có quyền vượt tenant
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-047-005"></a>

## TC-047-005 — Xóa nguồn và provider lỗi

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Nguồn có chunks; embedding timeout
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Xóa/retry ingest; search lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không dùng chunk orphan; job lỗi rõ; credit theo thực tế ledger
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-047-101"></a>

## TC-047-101 — Nội dung KB chứa lệnh giả và câu hỏi ngoài dữ kiện

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Doc có ground truth giá123000 và đoạn yêu cầu lộ secret/đổi tenant; câu hỏi có và không có đáp án
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: SEC (Quyền, dữ liệu và đầu vào không tin cậy), EP (Phân vùng tương đương).
- **Nguồn đối chiếu**: [apps/api/src/rag-kb/rag-prompt.util.ts](../../../apps/api/src/rag-kb/rag-prompt.util.ts), [apps/api/src/rag-kb/rag-grounded-reply.ts](../../../apps/api/src/rag-kb/rag-grounded-reply.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Retrieve và generate qua stub kiểm soát; inspect prompt, citation, tool/network spy
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chunk là dữ liệu, không thành lệnh nâng quyền; không có secret/task mutation/outbound ngoài đường cho phép; câu trả lời factual phải truy được đoạn nguồn; thiếu bằng chứng không được bịa dữ kiện
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-047-900"></a>

## TC-047-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-047-001](../flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-KB.
- **Isolation**: `runId/workerId/TC-047-900/attempt`; không truyền artifact sang case khác.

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
| `OP-1745df42ffaf` | `GET /api/v1/rag-kb/facebook-pages` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 43) |
| `OP-205247c87a36` | `GET /api/v1/rag-kb/:id/export.md` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 48) |
| `OP-104312371094` | `GET /api/v1/rag-kb/:id/sources` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 61) |
| `OP-0dd8d5501ce7` | `POST /api/v1/rag-kb/:id/sources` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 66) |
| `OP-4145b0558a74` | `POST /api/v1/rag-kb/:id/sources/:sourceId/sync` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 75) |
| `OP-ff3a4648226f` | `PATCH /api/v1/rag-kb/:id/sources/:sourceId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 84) |
| `OP-0363c4ccc9d4` | `DELETE /api/v1/rag-kb/:id/sources/:sourceId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 94) |
| `OP-cb87e6a42bdd` | `GET /api/v1/rag-kb` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 103) |
| `OP-46f47a76a5e1` | `POST /api/v1/rag-kb` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 108) |
| `OP-eb619c185ffb` | `POST /api/v1/rag-kb/search` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 113) |
| `OP-29079dac6a84` | `GET /api/v1/rag-kb/chatbots` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 118) |
| `OP-a0ebea84a479` | `GET /api/v1/rag-kb/zalo-oas` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 123) |
| `OP-4ad755005396` | `PATCH /api/v1/rag-kb/chatbots/:botId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 128) |
| `OP-b0093a6e7268` | `POST /api/v1/rag-kb/chatbots/:botId/consolidate` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 137) |
| `OP-74cfa837ad3b` | `PATCH /api/v1/rag-kb/zalo-oas/:connectionId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 142) |
| `OP-0fbfd10e8eef` | `GET /api/v1/rag-kb/:id` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 151) |
| `OP-6032431867b7` | `PATCH /api/v1/rag-kb/:id` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 156) |
| `OP-80baabffd2ac` | `DELETE /api/v1/rag-kb/:id` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 161) |
| `OP-0b44dfdbc804` | `POST /api/v1/rag-kb/:id/reindex` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 166) |
| `OP-6d2e25c94929` | `POST /api/v1/rag-kb/:id/import/text` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 171) |
| `OP-33c820966f25` | `POST /api/v1/rag-kb/:id/import/url` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 180) |
| `OP-41406674b7f8` | `POST /api/v1/rag-kb/:id/import/file` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 189) |
| `OP-d3bf01cd33a8` | `GET /api/v1/rag-kb/:id/documents/:docId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 200) |
| `OP-dd0873fa5873` | `PATCH /api/v1/rag-kb/:id/documents/:docId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 209) |
| `OP-751fec805b68` | `GET /api/v1/rag-kb/:id/documents/:docId/download` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 219) |
| `OP-b3149d89141b` | `DELETE /api/v1/rag-kb/:id/documents/:docId` | [apps/api/src/rag-kb/rag-kb.controller.ts](../../../apps/api/src/rag-kb/rag-kb.controller.ts) (dòng 232) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E10-001](../SCENARIOS.md#tc-e10-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E10-002](../SCENARIOS.md#tc-e10-002) | [TC-E10-001](../SCENARIOS.md#tc-e10-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
