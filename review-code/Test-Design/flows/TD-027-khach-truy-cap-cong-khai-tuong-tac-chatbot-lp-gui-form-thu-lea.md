# Test design FLOW-027: Khách Truy cập Công khai, Tương tác Chatbot LP & Gửi Form Thu Lead

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-LP`, `FX-CHAT`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | P1 | Form công khai tạo lead | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-027-002](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-002) | P0 | Validation/spam/replay | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-003](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-003) | P1 | Trang nháp/unpublished | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-004](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-004) | P0 | Chatbot LP và CORS | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-005](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-005) | P1 | Tracking không chặn chuyển đổi | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-101](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-101) | P0 | Trùng slug đa tổ chức phải từ chối mơ hồ thay vì trả nhầm tenant và đối chiếu cacheScope | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-102](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-102) | P0 | Chatbot LP công khai: preview, CORS strict, limit_exceeded, takeover và dedup handoff 10 phút | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-103](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-103) | P0 | Form lead công khai: định tuyến CRM, webhook SSRF/HMAC, automation trigger và tracking XSS | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |
| [TC-027-900](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | Không ([]) |

<a id="tc-027-001"></a>

## TC-027-001 — Form công khai tạo lead

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: LP live; UTM/ref và số điện thoại mới
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Điền form qua trình duyệt; gửi
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Một lead đúng org/nguồn; attribution/ref được xử lý theo hợp đồng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-002"></a>

## TC-027-002 — Validation/spam/replay

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: SĐT thiếu/sai; bot/honeypot; payload replay
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Submit từng biến thể độc lập
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không tạo lead rác/trùng ngoài policy; rate limit có lý do
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-003"></a>

## TC-027-003 — Trang nháp/unpublished

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: LP chưa publish hoặc đã gỡ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. GET public; gửi form và chatbot
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lấy draft/nhận lead trái trạng thái công khai
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-004"></a>

## TC-027-004 — Chatbot LP và CORS

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Bot/KB A, origin được phép/không phép
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Lấy config/message/lead
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Đúng origin/tenant; không cho client đổi organizationId; không lộ prompt/token
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-005"></a>

## TC-027-005 — Tracking không chặn chuyển đổi

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Stub pixel/GTM lỗi mạng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. View/scroll/CTA rồi submit form
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Hành vi chính hoàn tất; tracking không nhân đôi submission/lead
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-101"></a>

## TC-027-101 — Trùng slug đa tổ chức phải từ chối mơ hồ thay vì trả nhầm tenant và đối chiếu cacheScope

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai org A/B cùng có trang PUBLISHED trùng slug S (legacy/seed); không dùng host custom domain
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: SEC (Quyền, dữ liệu và đầu vào không tin cậy), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-pages.service.ts](../../../apps/api/src/landing-pages/landing-pages.service.ts), [apps/web/src/app/p/[slug]/page.tsx](../../../apps/web/src/app/p/%5Bslug%5D/page.tsx).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi GET public/:slug và public/:slug/cache-scope có và không có ?organizationId
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Khi trùng slug mà thiếu scope org/domain thì trả 404 (không tự chọn bản mới nhất); có đúng organizationId trả đúng trang và cacheScope khớp tổ chức
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-102"></a>

## TC-027-102 — Chatbot LP công khai: preview, CORS strict, limit_exceeded, takeover và dedup handoff 10 phút

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LP có chatbot ACTIVE và customDomain verified; biến thể previewToken, conversation humanTakeover=true, org hết hạn mức AI và origin HTTP/HTTPS lạ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), SEC (Quyền, dữ liệu và đầu vào không tin cậy), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-page-chatbot.service.ts](../../../apps/api/src/landing-pages/landing-page-chatbot.service.ts), [apps/api/src/landing-pages/landing-page-chatbot-cors.ts](../../../apps/api/src/landing-pages/landing-page-chatbot-cors.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi OPTIONS/GET/POST chatbot config/message/lead từ origin hợp lệ và giả mạo; gửi 2 lead trùng trong 10 phút
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- CORS chỉ cấp cho HTTPS origin khớp domain đã verify và header Content-Type; preview không ghi lead/usage; takeover trả tin chờ nhân viên; limit_exceeded bật handoff; gửi lặp 10 phút trả deduped=true
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-103"></a>

## TC-027-103 — Form lead công khai: định tuyến CRM, webhook SSRF/HMAC, automation trigger và tracking XSS

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LP live có LeadForm cấu hình pipeline/stage/autoAssign/webhookUrl public và private (SSRF), webhookSecret; trackingConfig có dấu nháy đơn
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-103/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-pages.service.ts](../../../apps/api/src/landing-pages/landing-pages.service.ts), [packages/shared/src/landing-page-webhook.ts](../../../packages/shared/src/landing-page-webhook.ts), [apps/web/src/components/landing-pages/lp-tracking.ts](../../../apps/web/src/components/landing-pages/lp-tracking.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Submit form lần đầu và lần lặp (>12s) qua public/:slug/lead; kiểm tra trackingConfig lưu và render công khai
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Gán đúng pipeline/stage/tags; chặn webhook URL nội mạng (unsafe_url), gửi X-LP-Webhook-Secret cho URL an toàn; LANDING_PAGE_LEAD_CREATED chỉ bắn khi !isUpdate; ghi nhận vi phạm an toàn nếu tracking ID thoát chuỗi script
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-027-900"></a>

## TC-027-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-027-001](../flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / E2E; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CRM, FX-CREDIT, FX-LP, FX-KB, FX-MESSAGING, FX-CHAT.
- **Isolation**: `runId/workerId/TC-027-900/attempt`; không truyền artifact sang case khác.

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
| `OP-aa89e5c8ed06` | `GET /api/v1/landing-pages/public/:slug` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 102) |
| `OP-e1093638c46c` | `POST /api/v1/landing-pages/public/:slug/lead` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 116) |
| `OP-7dbb8f32d91f` | `GET /api/v1/landing-pages/public/:slug/chatbot/config` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 127) |
| `OP-48ff2e647f17` | `POST /api/v1/landing-pages/public/:slug/chatbot/message` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 139) |
| `OP-08bf4ac788fd` | `POST /api/v1/landing-pages/public/:slug/chatbot/lead` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 160) |
| `OP-1c1d44346445` | `POST /api/v1/landing-pages/public/:slug/events` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 188) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-004](../SCENARIOS.md#tc-e02-004) | [TC-E02-003](../SCENARIOS.md#tc-e02-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
