# Test design FLOW-084: Knowledge, topical map và thư viện Writing Skills cho Content SEO

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-084-content-seo-knowledge-topical-map-writing-skill.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SEO`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | P1 | Knowledge context đúng phạm vi | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-084-002](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-002) | P1 | Topical map lưu dưới knowledge document | [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | Không ([]) |
| [TC-084-003](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-003) | P1 | Skill mặc định và none | [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | Không ([]) |
| [TC-084-004](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-004) | P0 | Import/export Markdown và slug trùng | [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | Không ([]) |
| [TC-084-005](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-005) | P1 | AI skill draft và preset không tự áp dụng | [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | Không ([]) |
| [TC-084-900](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | Không ([]) |

<a id="tc-084-001"></a>

## TC-084-001 — Knowledge context đúng phạm vi

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: SEO KB A/B và RAG org A/B chứa chuỗi ground truth riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-084-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Options/preview theo từng mode và ID trộn quyền
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đưa marker B vào context A; nguồn/đoạn trích đúng; fallback/không có nguồn có nhãn rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-084-002"></a>

## TC-084-002 — Topical map lưu dưới knowledge document

- **Phụ thuộc nghiệp vụ**: [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A có KB, map gồm pillar và 2 cluster; B có map riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-084-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate stub, lưu, mở lại, gắn project rồi xóa map A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- JSON sourceType topical_map đúng, linkage/status đúng dự án A; không có bảng map giả hoặc thay dữ liệu B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-084-003"></a>

## TC-084-003 — Skill mặc định và none

- **Phụ thuộc nghiệp vụ**: [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 2 skill A, 1 preset, 1 skill B; default A1
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-084-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chọn A2, none, default ở từng lần viết riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Resolved prompt đúng lựa chọn; none không chèn skill mặc định; B không được truy cập hoặc clone trái phép
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-084-004"></a>

## TC-084-004 — Import/export Markdown và slug trùng

- **Phụ thuộc nghiệp vụ**: [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: File skill hợp lệ/sai frontmatter, hai skill cùng tên trong A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-084-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import, clone và export lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Slug được xử lý theo contract, prompt giữ đúng nội dung; file lỗi có thông báo; không thực thi lệnh trong tài liệu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-084-005"></a>

## TC-084-005 — AI skill draft và preset không tự áp dụng

- **Phụ thuộc nghiệp vụ**: [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A chưa có skill mới, AI fixture trả draft; preset đã cài một lần
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-084-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate draft; hủy; cài lại preset theo contract
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tự đổi default/skill đã dùng khi chưa lưu; xử lý cài lặp đúng; không công bố AI draft là policy hệ thống
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-084-900"></a>

## TC-084-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-084-001](../flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-084-900/attempt`; không truyền artifact sang case khác.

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
| `OP-fdd5a1b08013` | `GET /api/v1/content-ai/knowledge/options` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 76) |
| `OP-6e954fe51cfc` | `POST /api/v1/content-ai/knowledge/preview` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 82) |
| `OP-f033891dcfd6` | `GET /api/v1/content-ai/topical-maps/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 88) |
| `OP-3785a3011166` | `POST /api/v1/content-ai/topical-maps/generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 94) |
| `OP-8be69bcb7e88` | `POST /api/v1/content-ai/topical-maps` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 100) |
| `OP-9c2b7a294e29` | `DELETE /api/v1/content-ai/topical-maps/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 106) |
| `OP-8b6a380e72b1` | `GET /api/v1/content-ai/skills` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 116) |
| `OP-6786b577fa66` | `POST /api/v1/content-ai/skills` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 122) |
| `OP-8b2f28348efc` | `POST /api/v1/content-ai/skills/ai-generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 128) |
| `OP-f9425687384a` | `POST /api/v1/content-ai/skills/import-markdown` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 134) |
| `OP-bcd2b6499da6` | `POST /api/v1/content-ai/skills/default` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 140) |
| `OP-9be8164cd11b` | `POST /api/v1/content-ai/skills/presets/:presetSlug/install` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 146) |
| `OP-ead234f92672` | `GET /api/v1/content-ai/skills/:id/export` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 152) |
| `OP-235f4e4029bd` | `POST /api/v1/content-ai/skills/:id/clone` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 158) |
| `OP-0e2be19276f3` | `GET /api/v1/content-ai/skills/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 164) |
| `OP-1ae50a39758a` | `PATCH /api/v1/content-ai/skills/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 170) |
| `OP-e38008c79449` | `DELETE /api/v1/content-ai/skills/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 180) |
| `OP-565376b9a7f8` | `POST /api/v1/seo-settings/knowledge-bases` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 78) |
| `OP-c3f1898d41e9` | `PATCH /api/v1/seo-settings/knowledge-bases/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 84) |
| `OP-46de850e0b40` | `DELETE /api/v1/seo-settings/knowledge-bases/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 94) |
| `OP-dea8015c84ad` | `POST /api/v1/seo-settings/knowledge-bases/:id/clone` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 100) |
| `OP-8fbaa67218ce` | `GET /api/v1/seo-settings/knowledge-bases/:id/documents` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 110) |
| `OP-9475bf2dd7ea` | `POST /api/v1/seo-settings/knowledge-bases/:id/import-text` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 116) |
| `OP-4c50fd422cde` | `POST /api/v1/seo-settings/knowledge-bases/:id/import-url` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 126) |
| `OP-2d327c829620` | `DELETE /api/v1/seo-settings/knowledge-bases/:id/documents/:docId` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 132) |
| `OP-ab9fb5da4570` | `POST /api/v1/seo-settings/knowledge-bases/:id/search` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 142) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E15-003](../SCENARIOS.md#tc-e15-003) | [TC-E15-002](../SCENARIOS.md#tc-e15-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
