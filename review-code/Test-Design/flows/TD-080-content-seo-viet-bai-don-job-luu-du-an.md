# Test design FLOW-080: Content SEO viết bài đơn, theo dõi job và lưu dự án

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-080-content-seo-viet-bai-don-job-luu-du-an.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SEO`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | P1 | Viết bài đơn có project và job | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |
| [TC-080-002](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-002) | P0 | Bản nháp và mở lại đúng chủ | [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | Không ([]) |
| [TC-080-003](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-003) | P1 | Hủy job không làm hỏng bài khác | [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | Không ([]) |
| [TC-080-004](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-004) | P1 | Provider lỗi và process restart | [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | Không ([]) |
| [TC-080-005](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-005) | P0 | Gợi ý, outline và kiểm tra trùng có phạm vi | [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | Không ([]) |
| [TC-080-900](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | Không ([]) |

<a id="tc-080-001"></a>

## TC-080-001 — Viết bài đơn có project và job

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A có provider stub trả HTML/SEO cố định, keyword bình giữ nhiệt
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-080-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate; poll job đến terminal; đọc project
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trả projectId/jobId; queued/running tới completed; HTML và metadata đúng fixture, project ready và owner A
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-080-002"></a>

## TC-080-002 — Bản nháp và mở lại đúng chủ

- **Phụ thuộc nghiệp vụ**: [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Project A/B, URL p trỏ A, localStorage bản nháp A
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-080-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. F5; sửa/lưu A; đổi tài khoản B và mở ID A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- A khôi phục đúng bản theo quy tắc hydrate; B không lấy project/job A; bản nháp local không vượt quyền server
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-080-003"></a>

## TC-080-003 — Hủy job không làm hỏng bài khác

- **Phụ thuộc nghiệp vụ**: [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A có job đang chạy và project ready không thuộc job; B có job khác
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-080-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. A cancel đúng job; thử cancel job B; đợi provider fixture đang chạy
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Job đúng chuyển cancelled theo contract; bài ready/bài B giữ nguyên; không tự coi là hoàn phí hoặc hủy provider từ xa
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-080-004"></a>

## TC-080-004 — Provider lỗi và process restart

- **Phụ thuộc nghiệp vụ**: [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Job DB running có provider chờ trong sandbox
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-080-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tiêm lỗi provider; lần khác restart API process của sandbox khi job đang chạy
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lỗi provider dẫn tới failed/error; nhánh restart hiện không tự resume runner: job DB chưa được completed và không có lần gọi provider mới cho job cũ; ghi rõ giới hạn phục hồi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-080-005"></a>

## TC-080-005 — Gợi ý, outline và kiểm tra trùng có phạm vi

- **Phụ thuộc nghiệp vụ**: [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Kho A có keyword đã dùng, B có keyword riêng, URL outline sink
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-080-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gợi ý trường, duplicate-check và outline-reference
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Kết quả chỉ trong nguồn được phép; URL unsafe bị chặn; không tuyên bố đã so đạo văn toàn Internet
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-080-900"></a>

## TC-080-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-080-900/attempt`; không truyền artifact sang case khác.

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
| `OP-d058104d761f` | `GET /api/v1/content-ai/health` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 65) |
| `OP-82c0df3c7f6e` | `GET /api/v1/content-ai/bootstrap` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 70) |
| `OP-f89f6d7fbd7a` | `GET /api/v1/content-ai/projects` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 186) |
| `OP-8c001f8f6f66` | `GET /api/v1/content-ai/projects/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 205) |
| `OP-226ba1d4db8e` | `POST /api/v1/content-ai/projects` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 211) |
| `OP-646004a9063f` | `DELETE /api/v1/content-ai/projects/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 217) |
| `OP-c8d15e51e1b9` | `POST /api/v1/content-ai/duplicate-check` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 223) |
| `OP-774fda3a4a4f` | `POST /api/v1/content-ai/suggest` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 229) |
| `OP-bdd4e0f57084` | `POST /api/v1/content-ai/outline-reference` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 235) |
| `OP-67e1b32dd456` | `POST /api/v1/content-ai/generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 241) |
| `OP-dbc8215aac95` | `GET /api/v1/content-ai/jobs/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 247) |
| `OP-45f52c74e558` | `POST /api/v1/content-ai/jobs/:id/cancel` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 253) |
| `OP-84f7ec119963` | `POST /api/v1/content-ai/publish-wordpress` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 289) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E15-004](../SCENARIOS.md#tc-e15-004) | [TC-E15-003](../SCENARIOS.md#tc-e15-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
