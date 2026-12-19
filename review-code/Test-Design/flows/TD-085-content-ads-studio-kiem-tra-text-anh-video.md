# Test design FLOW-085: Content Ads Studio: kiểm tra văn bản, hình ảnh và video

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-085-content-ads-studio-kiem-tra-text-anh-video.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ADS-STUDIO`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | P1 | Text bằng chứng theo chế độ | [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | Không ([]) |
| [TC-085-002](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-002) | P1 | Ảnh và video giữ coverage cùng timestamp | [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |
| [TC-085-003](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-003) | P0 | Consent STT và credit | [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |
| [TC-085-004](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-004) | P1 | Giới hạn, lỗi provider và cleanup | [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |
| [TC-085-005](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-005) | P0 | Owner, TTL và snapshot input | [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |
| [TC-085-900](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |

<a id="tc-085-001"></a>

## TC-085-001 — Text bằng chứng theo chế độ

- **Phụ thuộc nghiệp vụ**: [TC-004-001](../flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Copy Bạn đang bị nám da, mô tả sản phẩm hợp lệ và hai mode meta_ads/facebook_post
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-085-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Check cả hai mode trên fixture policy cố định
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Findings/rule/evidence đúng đoạn và mode; không kết luận luôn cấm một từ thiếu ngữ cảnh; no_findings không được gọi Meta-approved
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-085-002"></a>

## TC-085-002 — Ảnh và video giữ coverage cùng timestamp

- **Phụ thuộc nghiệp vụ**: [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: PNG/JPEG thật, video 2s có chữ rủi ro ở frame thứ hai và audio rủi ro
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-085-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Upload; poll; check; đối chiếu vùng OCR/mốc video/transcript
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Phát hiện fixture risk có bằng chứng đúng; sampling được ghi rõ; không gọi mọi frame đã quét
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-085-003"></a>

## TC-085-003 — Consent STT và credit

- **Phụ thuộc nghiệp vụ**: [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Video có âm thanh, pricing fixture100 credit/phút, hai bản consent false/true
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-085-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Analyze hai fixture độc lập và đối chiếu provider/ledger
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không STT và không tính credit audio khi false; true tính duration qua pricing/reservation đúng, không dùng phí cố định bịa
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-085-004"></a>

## TC-085-004 — Giới hạn, lỗi provider và cleanup

- **Phụ thuộc nghiệp vụ**: [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: 6 assets hợp lệ và file thứ7; video181s/ảnh quá10MB/file sai header, provider timeout
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-085-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi từng biến thể; poll; ghi thư mục/key trước/sau cleanup
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn vượt giới hạn theo contract; lỗi media/provider giữ incomplete/failed và không xanh giả; temp file dọn trong finally
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-085-005"></a>

## TC-085-005 — Owner, TTL và snapshot input

- **Phụ thuộc nghiệp vụ**: [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B khác org và C cùng org A; check A, clock E-1ms/E/E+1ms
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-085-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc asset/check bằng B/C; đổi copy/asset; hết TTL
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn khác user/tenant; không dùng check đã hết hạn hoặc stale như check hiện tại; không lộ private media
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-085-900"></a>

## TC-085-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-085-900/attempt`; không truyền artifact sang case khác.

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
| `OP-406db57b901c` | `GET /api/v1/content-marketing/content-ads-studio/capabilities` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 52) |
| `OP-7ee7fe795223` | `POST /api/v1/content-marketing/content-ads-studio/assets` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 55) |
| `OP-df9d9181dc01` | `GET /api/v1/content-marketing/content-ads-studio/assets/:id` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 66) |
| `OP-ea7dd47d71a4` | `POST /api/v1/content-marketing/content-ads-studio/check` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 69) |
| `OP-d62cdb87a5f1` | `GET /api/v1/content-marketing/content-ads-studio/checks/:id` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 74) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E16-001](../SCENARIOS.md#tc-e16-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E16-002](../SCENARIOS.md#tc-e16-002) | [TC-E16-001](../SCENARIOS.md#tc-e16-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E16-003](../SCENARIOS.md#tc-e16-003) | [TC-E16-002](../SCENARIOS.md#tc-e16-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E16-006](../SCENARIOS.md#tc-e16-006) | [TC-E16-005](../SCENARIOS.md#tc-e16-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
