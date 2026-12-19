# Test design FLOW-024: Chỉnh sửa Visual Builder: Free-Drag Frame, Row Move, Color Picker & LP Chatbot

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-LP`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | P1 | Sửa builder và autosave | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-024-002](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-002) | P1 | Frame và responsive | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-003](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-003) | P1 | Library/inspector/motion | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-004](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-004) | P1 | Autosave out-of-order/conflict | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-005](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-005) | P1 | Undo và isolation browser | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-006](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-006) | P0 | QA routes và access | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-101](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-101) | P1 | Bộ chọn màu dùng được bằng bàn phím | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-102](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-102) | P0 | Khôi phục bản nháp cục bộ tạo snapshot bảo vệ và không chạm bản công khai | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-103](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-103) | P0 | Cấu hình Chatbot LP trong builder: ràng buộc org/bot/tri thức và gate trial | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-024-900](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |

<a id="tc-024-001"></a>

## TC-024-001 — Sửa builder và autosave

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Draft riêng có text/image/box
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Sửa; drag/resize; autosave; reload
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Spec và vị trí lưu đúng; preview/reload khớp; không đổi LP khác
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-002"></a>

## TC-024-002 — Frame và responsive

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Ảnh nằm trong frame clip; desktop/tablet/mobile
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Kéo cả frame; đổi viewport; đo rect
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Frame/ảnh đi cùng; nội dung không mất; không tràn/chồng trái quy tắc layout
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-003"></a>

## TC-024-003 — Library/inspector/motion

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Section/element/icon/countdown/form hợp lệ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chèn/đổi màu/theme/motion; lưu/reload
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng phần tử/section; màu/gradient/motion được giữ; form mapping không mất
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-004"></a>

## TC-024-004 — Autosave out-of-order/conflict

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai revision và requestId xác định
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Gửi response ngược thứ tự; refresh/tab thứ hai
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không ghi đè bản mới bằng bản cũ; conflict/recover hiển thị rõ
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-005"></a>

## TC-024-005 — Undo và isolation browser

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai LP ở hai context; một EDIT một VIEW
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Edit/undo/redo; VIEW thử save
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- History chỉ của đúng trang; VIEW không persist; storage không lẫn namespace
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-006"></a>

## TC-024-006 — QA routes và access

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: NODE_ENV production/dev; env pilot bật/tắt
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-006/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở pilot và template-shot
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Pilot theo gate development; shot render đúng template; không lộ draft tenant
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-101"></a>

## TC-024-101 — Bộ chọn màu dùng được bằng bàn phím

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Draft có text/box/button; browser desktop và viewport 390px riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: UI (Tương tác và trạng thái giao diện), EP (Phân vùng tương đương).
- **Nguồn đối chiếu**: [apps/web/src/components/landing-pages/landing-page-color-picker-popover.tsx](../../../apps/web/src/components/landing-pages/landing-page-color-picker-popover.tsx).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Tab đến trigger; mở popover; nhập hex có alpha; Escape; lưu và reload
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Focus/trường nhập sử dụng được; màu alpha được giữ sau reload; popover không chặn thao tác lưu hoặc che hoàn toàn trường đang nhập; lỗi nhập không phá spec
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-102"></a>

## TC-024-102 — Khôi phục bản nháp cục bộ tạo snapshot bảo vệ và không chạm bản công khai

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Trang PUBLISHED có publishedSpec S, storedRevision R+2 và bản nháp máy baseRevision R; biến thể base khớp R+2
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), CONC (Tranh chấp đồng thời), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-pages.service.ts](../../../apps/api/src/landing-pages/landing-pages.service.ts), [apps/web/src/components/landing-pages/landing-page-draft-recovery.ts](../../../apps/web/src/components/landing-pages/landing-page-draft-recovery.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi POST recover-draft cho từng biến thể trong namespace riêng rồi đọc versions và GET public
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Khi base lệch tạo LandingPageVersion before-local-recovery và nâng revision max+1; khi base khớp đi nhánh autosave không tạo guard version; publishedSpec giữ nguyên S
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-103"></a>

## TC-024-103 — Cấu hình Chatbot LP trong builder: ràng buộc org/bot/tri thức và gate trial

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org A có bot ACTIVE đủ nguồn tri thức và bot chưa ACTIVE/thiếu tri thức; bot thuộc org B; cờ LP_CHATBOT_TRIAL_ENFORCE bật/tắt
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-103/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-pages.service.ts](../../../apps/api/src/landing-pages/landing-pages.service.ts), [apps/web/src/components/landing-pages/landing-page-draft-recovery.ts](../../../apps/web/src/components/landing-pages/landing-page-draft-recovery.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gửi autosave và publish với chatbot.enabled=true cho từng cấu hình; sau đó clone trang/template
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chặn bot khác org, bot chưa ACTIVE, bot thiếu tri thức và org ngoài allowlist trial (LP_CHATBOT_TRIAL_ORG_DENIED); clone template tự gỡ botId cũ (stripLandingPageChatbotOrgBindings)
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-024-900"></a>

## TC-024-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-024-900/attempt`; không truyền artifact sang case khác.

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
| `OP-8b010fa94746` | `PATCH /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 285) |
| `OP-d53b93b8e92c` | `POST /api/v1/landing-pages/:id/ai-suggest-field` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 306) |
| `OP-d38f6efa4bf2` | `POST /api/v1/landing-pages/:id/recover-draft` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 392) |
| `OP-ce9fd739e911` | `POST /api/v1/landing-pages/:id/autosave` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 402) |
| `OP-05e2ba64720a` | `POST /api/v1/landing-pages/:id/upload-image` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 412) |
| `OP-41f347d0377c` | `POST /api/v1/landing-pages/:id/upload-background` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 423) |
| `OP-0c3104ffb017` | `GET /api/v1/landing-pages/:id/media` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 434) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-002](../SCENARIOS.md#tc-e02-002) | [TC-E02-001](../SCENARIOS.md#tc-e02-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E14-003](../SCENARIOS.md#tc-e14-003) | [TC-E14-002](../SCENARIOS.md#tc-e14-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
