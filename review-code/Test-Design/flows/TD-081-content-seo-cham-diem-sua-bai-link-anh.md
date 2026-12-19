# Test design FLOW-081: Chấm SEO, tự sửa bài, internal link và hình ảnh

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-081-content-seo-cham-diem-sua-bai-link-anh.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-SEO`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | P1 | Chấm điểm SEO bằng oracle độc lập | [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | Không ([]) |
| [TC-081-002](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-002) | P1 | AI autofix giữ dữ kiện và cần xem lại | [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | Không ([]) |
| [TC-081-003](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-003) | P1 | Chèn internal link có chọn lọc | [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | Không ([]) |
| [TC-081-004](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-004) | P0 | Ảnh lỗi và quyền sử dụng chưa xác nhận | [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | Không ([]) |
| [TC-081-005](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-005) | P1 | Không ghi đè HTML khi autofix lỗi | [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | Không ([]) |
| [TC-081-900](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | Không ([]) |

<a id="tc-081-001"></a>

## TC-081-001 — Chấm điểm SEO bằng oracle độc lập

- **Phụ thuộc nghiệp vụ**: [TC-080-001](../flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Fixture HTML 1000 từ, keyword/title/meta/slug đã xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-081-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chấm API và local scorer; so từng rule/stat với bảng expected
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Rule/stat/score đúng phiên bản scorer; sai lệch client/server được báo, không chỉnh HTML để ép điểm PASS
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-081-002"></a>

## TC-081-002 — AI autofix giữ dữ kiện và cần xem lại

- **Phụ thuộc nghiệp vụ**: [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Bài có giá 299000, brand QA và lỗi heading; provider trả đề xuất
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-081-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Autofix, xem nội dung trước/sau, chấm lại và lưu nếu người dùng chọn
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tự publish; không coi điểm tăng là đảm bảo rank; đề xuất làm sai dữ kiện phải phát hiện khi review/test
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-081-003"></a>

## TC-081-003 — Chèn internal link có chọn lọc

- **Phụ thuộc nghiệp vụ**: [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Kho/link sink có URL A/B, nội dung đã có một anchor
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-081-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Suggest rồi chỉ chọn 1 URL/anchor hợp lệ để apply
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ link đã chọn xuất hiện đúng vị trí, không phá HTML/nhân đôi ngoài contract; URL B không bị lộ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-081-004"></a>

## TC-081-004 — Ảnh lỗi và quyền sử dụng chưa xác nhận

- **Phụ thuộc nghiệp vụ**: [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Nguồn ảnh fixture có ảnh hợp lệ, URL hỏng và nội dung không phải ảnh
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-081-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tìm/chèn/chọn ảnh đại diện, thử đăng với requireImage bật/tắt
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Phản hồi từng biến thể rõ; metadata/alt theo lựa chọn; không suy ra quyền bản quyền hoặc bypass kiểm tra media
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-081-005"></a>

## TC-081-005 — Không ghi đè HTML khi autofix lỗi

- **Phụ thuộc nghiệp vụ**: [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Project A có nội dung đã lưu và bản nháp cục bộ khác; provider timeout
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-081-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gọi autofix và hủy/đóng đề xuất
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Bản đã lưu giữ nguyên; lỗi có thông báo; không đánh dấu đã áp dụng hoặc xuất bản
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-081-900"></a>

## TC-081-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-081-001](../flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-SEO.
- **Isolation**: `runId/workerId/TC-081-900/attempt`; không truyền artifact sang case khác.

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
| `OP-02b9a4d61647` | `POST /api/v1/content-ai/seo-score` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 259) |
| `OP-88f69e814e3a` | `POST /api/v1/content-ai/seo-autofix` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 265) |
| `OP-3615f9f47f9f` | `POST /api/v1/content-ai/internal-links/suggest` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 271) |
| `OP-e8a314e3470c` | `POST /api/v1/content-ai/internal-links/apply` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 277) |
| `OP-c3158f772fd7` | `POST /api/v1/content-ai/web-images/search` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 283) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E15-005](../SCENARIOS.md#tc-e15-005) | [TC-E15-004](../SCENARIOS.md#tc-e15-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
