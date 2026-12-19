# Test design FLOW-086: Content Ads Studio: sửa bằng AI, tối ưu nội dung và chuyển bản nháp

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-ADS-STUDIO`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | P1 | Sửa selected đúng span và giữ dữ kiện | [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |
| [TC-086-002](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-002) | P1 | 3 biến thể, 5 mở đầu và 3 CTA có nhãn nguồn | [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | Không ([]) |
| [TC-086-003](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-003) | P1 | Ưu đãi xác nhận và không tự bịa khan hiếm | [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | Không ([]) |
| [TC-086-004](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-004) | P0 | Handoff khóa stale/risk/coverage/mode | [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | Không ([]) |
| [TC-086-005](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-005) | P1 | Version và draft đích không chạy provider | [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | Không ([]) |
| [TC-086-900](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | Không ([]) |

<a id="tc-086-001"></a>

## TC-086-001 — Sửa selected đúng span và giữ dữ kiện

- **Phụ thuộc nghiệp vụ**: [TC-085-001](../flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Copy có 2 lỗi, giá299000 và brand QA; chọn finding1
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-086-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Optimize selected, so diff rồi hủy/áp dụng ở fixture riêng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ span finding1 đổi trong selected repair; giá/brand giữ; hủy giữ bản gốc, áp dụng yêu cầu check lại
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-086-002"></a>

## TC-086-002 — 3 biến thể, 5 mở đầu và 3 CTA có nhãn nguồn

- **Phụ thuộc nghiệp vụ**: [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Input đầy đủ fact; AI configured/unavailable ở hai fixture
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-086-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Optimize/creative theo mục tiêu messages
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- AI fixture hợp lệ trả 3 biến thể, 5 hook và 3 CTA; thiếu AI thì optimize không có variant và creative dùng source template; không tạo điểm chuyển đổi giả
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-086-003"></a>

## TC-086-003 — Ưu đãi xác nhận và không tự bịa khan hiếm

- **Phụ thuộc nghiệp vụ**: [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Offer gift Tặng túi vải với điều kiện đơn299000, confirmed false/true
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-086-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Optimize ở hai trạng thái; sửa điều kiện sau xác nhận
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chưa xác nhận không dùng làm fact; thay điều kiện hủy xác nhận; không tự thêm còn3 suất hoặc deadline không có
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-086-004"></a>

## TC-086-004 — Handoff khóa stale/risk/coverage/mode

- **Phụ thuộc nghiệp vụ**: [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Check A còn hạn với các biến thể high/prohibited/review/incomplete, mode post/ads
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-086-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Handoff target ads/auto_post và confirmed false/true theo bảng quyết định
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chặn high/prohibited/incomplete/stale/expired; ads yêu cầu mode meta_ads; review cần xác nhận; không tự publish
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-086-005"></a>

## TC-086-005 — Version và draft đích không chạy provider

- **Phụ thuộc nghiệp vụ**: [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A lưu version, B thử mở; Ads URL có/không contentAdsDraft
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-086-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở lại version cùng owner, vào Ads/Auto Post qua handoff
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng copy/check hash và TTL, B bị chặn; Ads thường không chèn nháp; handoff không tạo campaign hoặc gửi provider thật
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-086-900"></a>

## TC-086-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-086-001](../flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-ADS-STUDIO.
- **Isolation**: `runId/workerId/TC-086-900/attempt`; không truyền artifact sang case khác.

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
| `OP-e70742ef3019` | `POST /api/v1/content-marketing/content-ads-studio/optimize` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 77) |
| `OP-de2621b9350d` | `POST /api/v1/content-marketing/content-ads-studio/creative` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 87) |
| `OP-4a371ece5800` | `POST /api/v1/content-marketing/content-ads-studio/handoff` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 92) |
| `OP-3762c2976230` | `POST /api/v1/content-marketing/content-ads-studio/versions` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 101) |
| `OP-ffe934db6497` | `GET /api/v1/content-marketing/content-ads-studio/versions/:id` | [apps/api/src/content-marketing/content-ads-studio/studio.controller.ts](../../../apps/api/src/content-marketing/content-ads-studio/studio.controller.ts) (dòng 104) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E16-004](../SCENARIOS.md#tc-e16-004) | [TC-E16-003](../SCENARIOS.md#tc-e16-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E16-005](../SCENARIOS.md#tc-e16-005) | [TC-E16-004](../SCENARIOS.md#tc-e16-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E16-007](../SCENARIOS.md#tc-e16-007) | [TC-E16-006](../SCENARIOS.md#tc-e16-006) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
