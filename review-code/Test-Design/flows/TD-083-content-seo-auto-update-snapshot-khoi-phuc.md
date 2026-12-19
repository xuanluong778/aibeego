# Test design FLOW-083: Content Auto Update: snapshot, sửa bài, xuất bản và khôi phục

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-083-content-seo-auto-update-snapshot-khoi-phuc.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORDPRESS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | P0 | Fetch bài và snapshot gốc | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-083-002](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-002) | P0 | Biên tập và AI không ghi đè bản gốc | [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | Không ([]) |
| [TC-083-003](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-003) | P0 | Publish draft và update bài cũ | [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | Không ([]) |
| [TC-083-004](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-004) | P0 | Restore và thiếu linkage | [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | Không ([]) |
| [TC-083-005](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-005) | P0 | Bản gốc snapshot và giới hạn history | [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | Không ([]) |
| [TC-083-900](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | Không ([]) |

<a id="tc-083-001"></a>

## TC-083-001 — Fetch bài và snapshot gốc

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: WP sink có bài ID101, HTML checksum H1; A sở hữu site
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-083-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Scan/fetch URL rồi đọc snapshot
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Gắn đúng site/postId; originalHtml giữ H1, seoBefore đúng fixture; không tự cập nhật remote
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-083-002"></a>

## TC-083-002 — Biên tập và AI không ghi đè bản gốc

- **Phụ thuộc nghiệp vụ**: [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Snapshot H1 của A, updatedHtml H2 và provider cho H3
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-083-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Patch snapshot; AI dùng currentHtml; đọc lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Original vẫn H1; updatedHtml/seoAfter phản ánh bản đã sửa; history chỉ A
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-083-003"></a>

## TC-083-003 — Publish draft và update bài cũ

- **Phụ thuộc nghiệp vụ**: [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Snapshot A có site/postId101, remote đã có 101
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-083-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chọn draft rồi publish theo từng fixture
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Cập nhật đúng 101, không tạo bài mới ngoài contract; mode/status khớp remote; chỉ ghi thành công khi remote xác nhận
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-083-004"></a>

## TC-083-004 — Restore và thiếu linkage

- **Phụ thuộc nghiệp vụ**: [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Snapshot A/B, một snapshot thiếu site/postId, một snapshot có H1/H3
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-083-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Restore hợp lệ, thử restore snapshot B và thiếu remote ID
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ bản A đủ linkage được phục hồi HTML H1 trên đúng ID; hai trường hợp lỗi không ghi remote; kiểm tra rõ status publish và metadata thực tế
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-083-005"></a>

## TC-083-005 — Bản gốc snapshot và giới hạn history

- **Phụ thuộc nghiệp vụ**: [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Snapshot original H1; remote đã đổi H2; A có 51 snapshot với timestamp cố định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-083-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc snapshot/history; chưa gọi publish/restore
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Snapshot vẫn giữ HTML H1, không tự thay bằng H2; history đúng 50 bản mới nhất theo user, không lộ B; đọc không gây remote write
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-083-900"></a>

## TC-083-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-083-001](../flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-083-900/attempt`; không truyền artifact sang case khác.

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
| `OP-63c22c218fe4` | `POST /api/v1/content-ai/auto-update/scan-posts` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 373) |
| `OP-efd89524605d` | `POST /api/v1/content-ai/auto-update/fetch-url` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 379) |
| `OP-0ee9959104fb` | `POST /api/v1/content-ai/auto-update/generate` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 385) |
| `OP-b19bbdb6b544` | `PATCH /api/v1/content-ai/auto-update/snapshots/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 391) |
| `OP-9e00a88f0998` | `POST /api/v1/content-ai/auto-update/publish` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 401) |
| `OP-d75b6ac1be02` | `POST /api/v1/content-ai/auto-update/restore` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 407) |
| `OP-7396ed57d0a1` | `GET /api/v1/content-ai/auto-update/history` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 413) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E15-007](../SCENARIOS.md#tc-e15-007) | [TC-E15-006](../SCENARIOS.md#tc-e15-006) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E15-008](../SCENARIOS.md#tc-e15-008) | [TC-E15-007](../SCENARIOS.md#tc-e15-007) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
