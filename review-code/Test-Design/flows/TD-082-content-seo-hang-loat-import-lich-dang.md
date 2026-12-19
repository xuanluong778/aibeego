# Test design FLOW-082: Content SEO hàng loạt: nhập từ khóa, viết bài và lịch đăng

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-082-content-seo-hang-loat-import-lich-dang.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORDPRESS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001) | P0 | Import từ khóa nhiều định dạng và giới hạn | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001), [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-082-002](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-002) | P1 | Bulk viết một bài lỗi không che bài thành công | [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001) | Không ([]) |
| [TC-082-003](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-003) | P1 | Chọn ID khác chủ và hủy job | [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001) | Không ([]) |
| [TC-082-004](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-004) | P1 | Lịch đăng và hủy theo clock | [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001) | Không ([]) |
| [TC-082-005](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-005) | P1 | Hai scheduler và timeout sau remote write | [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001) | Không ([]) |
| [TC-082-900](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001) | Không ([]) |

<a id="tc-082-001"></a>

## TC-082-001 — Import từ khóa nhiều định dạng và giới hạn

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001), [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: CSV/XLSX fixture 3 dòng với 1 dòng sai; file đúng 10MB và lớn hơn 1 byte
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-082-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import mode được parser hỗ trợ, đọc kết quả từng dòng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Header/dòng hợp lệ đúng mapping; dòng sai có báo cáo; file vượt 10MB bị từ chối, không mất board đã có
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-082-002"></a>

## TC-082-002 — Bulk viết một bài lỗi không che bài thành công

- **Phụ thuộc nghiệp vụ**: [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 3 project A, provider lần lượt success/error/success; B có project riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-082-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Bulk write A rồi poll job tới terminal
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Counter total/succeeded/failed khớp 3/2/1 và trạng thái từng bài theo contract; B giữ nguyên
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-082-003"></a>

## TC-082-003 — Chọn ID khác chủ và hủy job

- **Phụ thuộc nghiệp vụ**: [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B mỗi bên có project đang viết và ready
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-082-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. A bulk write/delete/cancel theo tập trộn A/B ở các fixture riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đọc/ghi project B; hủy không reset nhầm project ready; input bị từ chối không tạo job ngoài phạm vi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-082-004"></a>

## TC-082-004 — Lịch đăng và hủy theo clock

- **Phụ thuộc nghiệp vụ**: [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 2 bài ready, WP sink, clock 2026-12-12T10:00:00+07:00, lịch T+60s
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-082-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lưu lịch; kiểm tra trước hạn; hủy một lịch; quét tại/sau hạn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không đăng trước hạn; chỉ lịch còn scheduled được chạy; lịch hủy không gửi provider và bài về ready theo contract
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-082-005"></a>

## TC-082-005 — Hai scheduler và timeout sau remote write

- **Phụ thuộc nghiệp vụ**: [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 2 API instance sandbox cùng lịch, WP sink đếm remote writes
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-082-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Cho hai scanner chạy đồng thời; tiêm timeout sau sink nhận bài
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đối chiếu remote count và trạng thái DB; duplicate/thiếu atomic claim phải FAILED, không thay số lần expected để đạt PASS
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-082-900"></a>

## TC-082-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-082-001](../flows/TD-082-content-seo-hang-loat-import-lich-dang.md#tc-082-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-082-900/attempt`; không truyền artifact sang case khác.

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
| `OP-dbc8215aac95` | `GET /api/v1/content-ai/jobs/:id` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 247) |
| `OP-45f52c74e558` | `POST /api/v1/content-ai/jobs/:id/cancel` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 253) |
| `OP-c8f04356fc0b` | `GET /api/v1/content-ai/bulk/board` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 299) |
| `OP-1d1ae8755d81` | `POST /api/v1/content-ai/bulk/add-keywords` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 305) |
| `OP-fdad32133b38` | `POST /api/v1/content-ai/bulk/import-file` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 311) |
| `OP-d7d117995d7e` | `POST /api/v1/content-ai/bulk/write` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 327) |
| `OP-09b410cab432` | `POST /api/v1/content-ai/bulk/fetch-images` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 333) |
| `OP-6cfe1697c123` | `POST /api/v1/content-ai/bulk/delete` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 339) |
| `OP-9b1623571e93` | `POST /api/v1/content-ai/bulk/publish` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 345) |
| `OP-4ccdbfe35271` | `GET /api/v1/content-ai/bulk/schedules` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 351) |
| `OP-c7b40e0578b2` | `POST /api/v1/content-ai/bulk/schedule` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 357) |
| `OP-8c14e97eec96` | `POST /api/v1/content-ai/bulk/cancel-schedule` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 363) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
