# Test design FLOW-038: Sáng tạo Nội dung AI, Giọng văn Cá nhân & Kiểm duyệt Chính sách Facebook

> Thiết kế 10/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-CONTENT`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | P0 | Sinh bài theo brand/voice | [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001) | Không ([]) |
| [TC-038-002](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-002) | P0 | Ý tưởng/tiêu đề cục bộ | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-038-003](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-003) | P0 | Provider lỗi và dữ liệu sai | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-038-004](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-004) | P1 | Policy check/rewrite/media | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-038-005](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-005) | P0 | URL job/SSRF/tenant | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-038-006](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-006) | P0 | CRUD ngành và preference | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-038-101](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-101) | P1 | Đổi ngữ cảnh khi gợi ý cũ còn đang tải | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |
| [TC-038-900](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001) | Không ([]) |

<a id="tc-038-001"></a>

## TC-038-001 — Sinh bài theo brand/voice

- **Phụ thuộc nghiệp vụ**: [TC-011-001](../flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Industry và voice profile A; AI stub JSON hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate advanced/opinion
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Prompt đúng A; nội dung có cấu trúc; credit đúng request
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-002"></a>

## TC-038-002 — Ý tưởng/tiêu đề cục bộ

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Form chủ đề cũ đã chọn title
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đổi theme; random subtopic; gợi ý local
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Reset lựa chọn phụ thuộc; local không tự gọi provider/trừ credit
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-003"></a>

## TC-038-003 — Provider lỗi và dữ liệu sai

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: AI timeout/JSON sai/đầu vào quá dài riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate/rewrite
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lưu nội dung hỏng; credit release/charge theo ledger thực
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-004"></a>

## TC-038-004 — Policy check/rewrite/media

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Text và ảnh mẫu có tín hiệu vi phạm biết trước
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Check; rewrite; analyze media
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Kết quả rủi ro theo hợp đồng; không tự hứa Meta phê duyệt
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-005"></a>

## TC-038-005 — URL job/SSRF/tenant

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: URL private; ad job B; URL public stub
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Analyze; poll; cancel
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn nội mạng/đọc job B; cancel/state không nhân đôi charge
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-006"></a>

## TC-038-006 — CRUD ngành và preference

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Staff và admin; industry ẩn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Thêm/sửa/ẩn ngành; chọn preference
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Quyền quản trị đúng; preference user không sửa catalog toàn sàn
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-101"></a>

## TC-038-101 — Đổi ngữ cảnh khi gợi ý cũ còn đang tải

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Form chủ đề A có request đang chờ; người dùng đổi sang B và title/selection mới
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: UI (Tương tác và trạng thái giao diện), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [apps/web/src/app/(app)/content-marketing/page.tsx](../../../apps/web/src/app/%28app%29/content-marketing/page.tsx).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Trả response A sau response B; kiểm tra trước khi generate
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- UI không ghép tiêu đề/chủ đề cũ vào yêu cầu B; kết quả stale không tự chọn lại dữ liệu đã reset; không gọi generate/trừ credit chỉ vì response gợi ý tới muộn
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-038-900"></a>

## TC-038-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-038-001](../flows/TD-038-sang-tao-noi-dung-ai-giong-van-ca-nhan-kiem-duyet-chinh-sach-f.md#tc-038-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-CONTENT.
- **Isolation**: `runId/workerId/TC-038-900/attempt`; không truyền artifact sang case khác.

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
| `OP-fe55d2e2fc87` | `GET /api/v1/content-marketing/status` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 78) |
| `OP-ee0e4e3b606a` | `GET /api/v1/content-marketing/industries` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 83) |
| `OP-2ec95d811d37` | `POST /api/v1/content-marketing/industry-suggestions` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 88) |
| `OP-323aab8d6fbb` | `GET /api/v1/content-marketing/industry-preference` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 93) |
| `OP-0cab21bb98ff` | `PUT /api/v1/content-marketing/industry-preference` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 98) |
| `OP-0e20a00abf4d` | `GET /api/v1/content-marketing/admin/industries` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 106) |
| `OP-943c9e8536e3` | `POST /api/v1/content-marketing/admin/industries` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 112) |
| `OP-af0886d191d8` | `PATCH /api/v1/content-marketing/admin/industries/:id` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 118) |
| `OP-67ee1eaba871` | `POST /api/v1/content-marketing/admin/industries/:id/hide` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 124) |
| `OP-2a30595104e9` | `POST /api/v1/content-marketing/generate-advanced` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 131) |
| `OP-e6564b675488` | `POST /api/v1/content-marketing/advanced/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 137) |
| `OP-f00ffc86a294` | `POST /api/v1/content-marketing/advanced/optimize-cta` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 143) |
| `OP-9a85a7d78d66` | `POST /api/v1/content-marketing/advanced/titles` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 149) |
| `OP-4e6292969ba6` | `POST /api/v1/content-marketing/advanced/suggest-field` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 155) |
| `OP-1735a1627896` | `POST /api/v1/content-marketing/generate` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 161) |
| `OP-17e0b1336f80` | `POST /api/v1/content-marketing/check-policy` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 173) |
| `OP-4906560e092f` | `POST /api/v1/content-marketing/score` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 179) |
| `OP-1f00892fb6d1` | `POST /api/v1/content-marketing/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 185) |
| `OP-cf391b2c9e9d` | `POST /api/v1/content-marketing/suggest-insights` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 191) |
| `OP-02e2da650d7b` | `POST /api/v1/content-marketing/suggest-cta` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 197) |
| `OP-b062d8511cfc` | `POST /api/v1/content-marketing/ad-url-analyze` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 203) |
| `OP-7b0a01850804` | `GET /api/v1/content-marketing/ad-url-analyze/:id` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 208) |
| `OP-98b3ba7dfb59` | `POST /api/v1/content-marketing/ad-url-analyze/:id/cancel` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 213) |
| `OP-72c100b332af` | `POST /api/v1/content-marketing/suggest-personal-ideas` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 219) |
| `OP-10554d71dc9e` | `POST /api/v1/content-marketing/suggest-personal-titles` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 225) |
| `OP-e3677b3262c4` | `POST /api/v1/content-marketing/analyze-opinion-story` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 231) |
| `OP-5ac3495ce9a5` | `POST /api/v1/content-marketing/opinion/analyze` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 237) |
| `OP-62be3e828f5e` | `POST /api/v1/content-marketing/opinion/generate` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 243) |
| `OP-1b9e970f5e09` | `POST /api/v1/content-marketing/opinion/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 249) |
| `OP-10dfe7df1a21` | `POST /api/v1/content-marketing/opinion/score-naturalness` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 254) |
| `OP-0166a04a0d70` | `POST /api/v1/content-marketing/opinion/suggest-field` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 259) |
| `OP-3647e2cc54dd` | `GET /api/v1/content-marketing/opinion/voice-profile` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 264) |
| `OP-e51f531964e3` | `PUT /api/v1/content-marketing/opinion/voice-profile` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 269) |
| `OP-82020b0d2b69` | `POST /api/v1/content-marketing/facebook-policy/check` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 296) |
| `OP-d1d822a2b15b` | `POST /api/v1/content-marketing/facebook-policy/rewrite` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 302) |
| `OP-b732d44006a1` | `POST /api/v1/content-marketing/facebook-policy/import-url` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 307) |
| `OP-8c77a612e176` | `POST /api/v1/content-marketing/facebook-policy/analyze-media` | [apps/api/src/content-marketing/content-marketing.controller.ts](../../../apps/api/src/content-marketing/content-marketing.controller.ts) (dòng 313) |

## Case E2E liên quan (có phụ thuộc thực thi)

Không có bước E2E riêng được chọn cho Flow này; regression ở trên chạy độc lập. Không suy ra Flow không cần E2E trong các lần mở rộng sau.
