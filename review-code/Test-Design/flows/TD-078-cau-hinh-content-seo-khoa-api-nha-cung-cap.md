# Test design FLOW-078: Cấu hình Content SEO: khóa API, nhà cung cấp AI và tùy chọn

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SEO`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | P0 | Khóa API riêng theo user và che secret | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-078-002](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-002) | P1 | Ưu tiên và fallback provider | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |
| [TC-078-003](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-003) | P0 | Giới hạn ngày và khóa disabled | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |
| [TC-078-004](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-004) | P1 | Sửa cấu hình và đọc lại | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |
| [TC-078-005](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-005) | P1 | Provider lỗi hoặc rỗng | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |
| [TC-078-900](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |

<a id="tc-078-001"></a>

## TC-078-001 — Khóa API riêng theo user và che secret

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: User A/B, key test OpenAI của A, provider stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-078-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo key A; bootstrap A/B; gọi lấy key B bằng A
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ A thấy metadata/keyMasked; không response plaintext; không đọc/ghi key B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-078-002"></a>

## TC-078-002 — Ưu tiên và fallback provider

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai key stub cùng provider, priority 1/2; key1 lỗi 429, key2 thành công
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-078-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sinh gợi ý bằng auto, ghi call log và số lần dùng key
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Thử đúng thứ tự và kết quả đến từ key2; lỗi được phân biệt; không gọi provider thật
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-078-003"></a>

## TC-078-003 — Giới hạn ngày và khóa disabled

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Key disabled, key đạt dailyLimit và key còn lượt ở ba fixture
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-078-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Yêu cầu sinh nội dung, inject clock cùng ngày/sang ngày mới
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không chọn key disabled/quá limit theo resolver; đếm key/ngày đúng; không đồng nhất số lần dùng key với credit ví
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-078-004"></a>

## TC-078-004 — Sửa cấu hình và đọc lại

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Preference mặc định auto, email off, JSON system riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-078-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lưu provider/email/system rồi bootstrap mới
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng giá trị lưu được hỗ trợ; không tự gửi email/xác thực Search Console; không đổi user B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-078-005"></a>

## TC-078-005 — Provider lỗi hoặc rỗng

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Chỉ key lỗi timeout/empty response, project A đã có HTML
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-078-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi sinh nội dung riêng cho từng biến thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trả lỗi hoặc job error đúng contract; không ghi nhận bài ready từ response rỗng hoặc làm mất bản đã lưu ngoài yêu cầu
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-078-900"></a>

## TC-078-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-078-001](../flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-078-900/attempt`; không truyền artifact sang case khác.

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
| `OP-846e314372ee` | `GET /api/v1/seo-settings/health` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 27) |
| `OP-f0570b683166` | `GET /api/v1/seo-settings/bootstrap` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 32) |
| `OP-2c830fec1a51` | `POST /api/v1/seo-settings/api-keys/verify` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 38) |
| `OP-9629e917a712` | `POST /api/v1/seo-settings/api-keys` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 44) |
| `OP-1971e649d0f1` | `PATCH /api/v1/seo-settings/api-keys/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 50) |
| `OP-91c99b8efa6d` | `DELETE /api/v1/seo-settings/api-keys/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 60) |
| `OP-5d577a709a63` | `POST /api/v1/seo-settings/api-keys/:id/test` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 66) |
| `OP-5c5880924d4a` | `PATCH /api/v1/seo-settings/ai-provider` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 72) |
| `OP-0141b24e97c5` | `PATCH /api/v1/seo-settings/preferences` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 182) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E15-001](../SCENARIOS.md#tc-e15-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
