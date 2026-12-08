# Test design FLOW-023: Khởi tạo Landing Page: Template Packs, AI Generator, Crawl URL & Page Doctor

> Thiết kế 03/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-LP`, `FX-CREDIT`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | P1 | Tạo LP từ template | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-023-002](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-002) | P0 | AI/crawl URL lỗi | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-003](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-003) | P0 | Quota tạo trang và trùng request | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-004](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-004) | P0 | Template pack/version | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-005](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-005) | P1 | Doctor/apply/history | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-900](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |

<a id="tc-023-001"></a>

## TC-023-001 — Tạo LP từ template

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Template hợp lệ và quota còn chỗ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chọn template; tạo LP; tải builder
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trang draft có spec đúng và ID riêng; không sửa template gốc
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-002"></a>

## TC-023-002 — AI/crawl URL lỗi

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: AI JSON sai; URL private; timeout ở fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate/crawl
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lưu spec hỏng; SSRF bị chặn; credit theo trạng thái commit thực
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-003"></a>

## TC-023-003 — Quota tạo trang và trùng request

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org tại n-1 tài nguyên; hai create
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo đồng thời với identity riêng/trùng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt quota; retry không tạo bản ghi ngoài chính sách
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-004"></a>

## TC-023-004 — Template pack/version

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pack hợp lệ và pack hỏng; template v1/v2
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import/export/bulk; publish/restore
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Nội dung/version/asset đúng; pack sai không phá catalog; quyền quản trị đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-005"></a>

## TC-023-005 — Doctor/apply/history

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Draft có đề xuất và base version
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Doctor; apply; duplicate/archive/restore
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ apply có chủ đích; version truy vết được; tài nguyên khác không đổi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-900"></a>

## TC-023-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-900/attempt`; không truyền artifact sang case khác.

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
| `OP-7f534d9f2c16` | `GET /api/v1/landing-pages/public/template-html/:templateId` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 46) |
| `OP-998688f522ca` | `GET /api/v1/landing-pages/public/template-assets/:templateId/:file` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 56) |
| `OP-7d2dd5549752` | `POST /api/v1/landing-pages/generate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 113) |
| `OP-3dfa8c71fe8d` | `POST /api/v1/landing-pages/ai-suggest-brief` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 120) |
| `OP-5a084bba6764` | `POST /api/v1/landing-pages/:id/ai-template-content` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 127) |
| `OP-74d12897b224` | `POST /api/v1/landing-pages/:id/ai-template-content/validate-images` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 133) |
| `OP-8474ee05d773` | `POST /api/v1/landing-pages/:id/ai-template-content/read-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 139) |
| `OP-544ed6f62012` | `POST /api/v1/landing-pages/:id/ai-template-content/import-url-image` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 145) |
| `OP-45251c81a719` | `POST /api/v1/landing-pages/crawl-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 151) |
| `OP-1f34e6bc9109` | `GET /api/v1/landing-pages/templates` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 157) |
| `OP-f99fb2fe0533` | `POST /api/v1/landing-pages/templates/packs` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 166) |
| `OP-f066ebfffbe7` | `POST /api/v1/landing-pages/templates/packs/bulk` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 174) |
| `OP-12192d47a840` | `GET /api/v1/landing-pages/templates/packs/export-all` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 185) |
| `OP-2986adae082b` | `GET /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 197) |
| `OP-7206d222c428` | `POST /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 212) |
| `OP-50a993bad565` | `GET /api/v1/landing-pages/templates/:idOrSlug/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 231) |
| `OP-873091be30ce` | `POST /api/v1/landing-pages/templates/:idOrSlug/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 238) |
| `OP-af70c6de169c` | `GET /api/v1/landing-pages/templates/:idOrSlug` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 251) |
| `OP-9bfe43290b1c` | `GET /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 257) |
| `OP-51bb13f712d6` | `POST /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 263) |
| `OP-a8d7fe5513fb` | `GET /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 269) |
| `OP-91d7ff15a7be` | `POST /api/v1/landing-pages/:id/apply-business-profile` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 285) |
| `OP-56a06ce04024` | `POST /api/v1/landing-pages/:id/page-doctor` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 307) |
| `OP-3d2db6cab8cc` | `POST /api/v1/landing-pages/:id/page-doctor/apply` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 313) |
| `OP-2f5e81848fb0` | `GET /api/v1/landing-pages/:id/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 323) |
| `OP-6fdb1c1e1e09` | `GET /api/v1/landing-pages/:id/versions/:version` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 329) |
| `OP-49d493f89656` | `POST /api/v1/landing-pages/:id/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 343) |
| `OP-d084e18319d4` | `POST /api/v1/landing-pages/:id/duplicate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 475) |
| `OP-bd21947cd562` | `POST /api/v1/landing-pages/:id/archive` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 481) |
| `OP-d419f49afa5c` | `POST /api/v1/landing-pages/bulk-delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 487) |
| `OP-966c36431ff4` | `DELETE /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 493) |
| `OP-edc43e952db1` | `POST /api/v1/landing-pages/:id/delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 499) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-001](../SCENARIOS.md#tc-e02-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
