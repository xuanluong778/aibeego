# Test design FLOW-079: Website đa nền tảng, ghép nối plugin và xuất bản WordPress

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-WORDPRESS`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | P0 | Lưu website đa nền tảng không giả kết nối | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-079-002](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-002) | P0 | Popup chỉ đóng X và không tạo trùng | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-079-003](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-003) | P1 | WP REST và HMAC đúng phạm vi | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-079-004](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-004) | P1 | WP lỗi và retry cần đối soát | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-079-005](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-005) | P1 | URL và ownership không hợp lệ | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-079-101](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-101) | P1 | Cấu hình Haravan API theo trường hợp lệ và thu hồi kết nối plugin WordPress | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |
| [TC-079-900](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | Không ([]) |

<a id="tc-079-001"></a>

## TC-079-001 — Lưu website đa nền tảng không giả kết nối

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B, URL public fixture; 7 platform ngoài WP
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo từng platform không credential; kiểm tra lại và đọc danh sách
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Lưu URL, status warning, mô tả chưa đăng tự động; không yêu cầu/lưu token hoặc hiện Verified WP
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-079-002"></a>

## TC-079-002 — Popup chỉ đóng X và không tạo trùng

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Browser mới, form Thêm website
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Nhập form; click nền, Escape, lưu rồi lưu tiếp; cuối cùng X
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ X đóng; dữ liệu giữ khi click ngoài/Escape/lỗi; lần lưu tiếp PATCH cùng ID; trở lại focus nút thêm
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-079-003"></a>

## TC-079-003 — WP REST và HMAC đúng phạm vi

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: WP sink riêng có credential test và plugin ghép nối, A/B có site khác nhau
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Verify hai nhánh; publish draft rồi cập nhật remote ID đó
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng WP account/site, draft chưa live; cập nhật đúng bài, ID/URL/status phản ánh remote; không lộ secret
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-079-004"></a>

## TC-079-004 — WP lỗi và retry cần đối soát

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Sink nhận bài nhưng phản hồi timeout, hoặc lỗi auth ở fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đăng rồi đối soát remote; thử lại theo nhánh REST/HMAC cụ thể
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không báo publish thành công khi remote chưa được xác nhận; ghi bằng chứng duplicate/idempotency từng nhánh, không giả định exactly-once
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-079-005"></a>

## TC-079-005 — URL và ownership không hợp lệ

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Site thuộc B; localhost/metadata/URL có credential và scheme ftp ở fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. A sửa/xóa/verify site B; tạo site bằng URL lỗi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Từ chối owner sai; URL bị chặn theo production safe-fetch; không thay site/credential/schedule của B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-079-101"></a>

## TC-079-101 — Cấu hình Haravan API theo trường hợp lệ và thu hồi kết nối plugin WordPress

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Cửa hàng Haravan có/thiếu shopDomain-accessToken-blogId; site WordPress đang paired và request disconnect/revoke
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/seo-settings/seo-settings.service.ts](../../../apps/api/src/seo-settings/seo-settings.service.ts), [apps/api/src/seo-settings/wp-plugin-status.ts](../../../apps/api/src/seo-settings/wp-plugin-status.ts), [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts).
- **Mốc bổ sung**: 16/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Lưu site Haravan nhiều biến thể và thu hồi/ngắt kết nối plugin WP
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Validate đủ trường bắt buộc của Haravan khi dùng API; không hiển thị ô nhập thừa lệch hàng; thu hồi/disconnect WP hủy hiệu lực ký/tương tác ngay
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-079-900"></a>

## TC-079-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-079-001](../flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-SEO, FX-WORDPRESS.
- **Isolation**: `runId/workerId/TC-079-900/attempt`; không truyền artifact sang case khác.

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
| `OP-84f7ec119963` | `POST /api/v1/content-ai/publish-wordpress` | [apps/api/src/content-ai/content-ai.controller.ts](../../../apps/api/src/content-ai/content-ai.controller.ts) (dòng 289) |
| `OP-f0570b683166` | `GET /api/v1/seo-settings/bootstrap` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 32) |
| `OP-9a502c45b49c` | `POST /api/v1/seo-settings/publishing-sites/test-connection` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 148) |
| `OP-fc947277faa5` | `POST /api/v1/seo-settings/publishing-sites` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 154) |
| `OP-e3af8cb007f1` | `PATCH /api/v1/seo-settings/publishing-sites/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 160) |
| `OP-da89676d5ebb` | `DELETE /api/v1/seo-settings/publishing-sites/:id` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 170) |
| `OP-0e40810c7753` | `POST /api/v1/seo-settings/publishing-sites/:id/verify` | [apps/api/src/seo-settings/seo-settings.controller.ts](../../../apps/api/src/seo-settings/seo-settings.controller.ts) (dòng 176) |
| `OP-7befd8f510d6` | `GET /api/v1/wordpress-plugin/download` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 15) |
| `OP-3945da9c7252` | `POST /api/v1/wordpress-plugin/pairing-code` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 46) |
| `OP-8359d58339c2` | `POST /api/v1/wordpress-plugin/pair` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 52) |
| `OP-09717673620c` | `GET /api/v1/wordpress-plugin/entitlement` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 62) |
| `OP-2db7adfafe27` | `POST /api/v1/wordpress-plugin/updates/check` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 67) |
| `OP-14f3da4109e7` | `POST /api/v1/wordpress-plugin/publish-guard/intent-checks` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 73) |
| `OP-e68045324a7c` | `GET /api/v1/wordpress-plugin/publish-guard/intent-checks/:jobId` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 79) |
| `OP-155981325ef7` | `POST /api/v1/wordpress-plugin/disconnect` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 83) |
| `OP-4e590b31daec` | `POST /api/v1/wordpress-plugin/connections/:siteId/revoke` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 89) |
| `OP-e7f8e356f111` | `POST /api/v1/wordpress-plugin/ai-seo/suggestions` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 96) |
| `OP-111d638a94e9` | `GET /api/v1/wordpress-plugin/ai-seo/suggestions/:jobId` | [apps/api/src/seo-settings/wordpress-plugin.controller.ts](../../../apps/api/src/seo-settings/wordpress-plugin.controller.ts) (dòng 102) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E15-002](../SCENARIOS.md#tc-e15-002) | [TC-E15-001](../SCENARIOS.md#tc-e15-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E15-006](../SCENARIOS.md#tc-e15-006) | [TC-E15-005](../SCENARIOS.md#tc-e15-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
