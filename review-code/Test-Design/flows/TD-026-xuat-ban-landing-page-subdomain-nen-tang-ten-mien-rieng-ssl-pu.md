# Test design FLOW-026: Xuất bản Landing Page: Subdomain Nền tảng, Tên miền Riêng SSL & Public Cache

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-LP`, `FX-PROVIDERS`, `FX-BROWSER`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | P1 | Publish và public cache | [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | Không ([]) |
| [TC-026-002](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-002) | P0 | Preview token revoke/expire | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-003](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-003) | P1 | DNS/domain collision | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-004](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-004) | P0 | Cache revalidate lỗi/retry | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-005](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-005) | P0 | Unpublish và tenant | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-101](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-101) | P0 | Cache public phân tách hostname | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-102](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-102) | P0 | Subdomain nền tảng: chuẩn hóa, tên dành riêng, tranh chấp đồng thời và tháo binding | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-103](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-103) | P0 | Xác thực làm mới cache ISR và cacheRetryToken theo tổ chức sau xóa trang | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-104](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-104) | P1 | Vòng đời tên miền riêng: pending claim, TXT có/không ngoặc kép, HTTPS probe và tháo domain | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |
| [TC-026-900](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | Không ([]) |

<a id="tc-026-001"></a>

## TC-026-001 — Publish và public cache

- **Phụ thuộc nghiệp vụ**: [TC-024-001](../flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LP có autosave đã ack; slug/domain khả dụng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Publish; đọc live qua public origin
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Version/live spec là bản đã xác nhận; cache phản ánh đúng nội dung
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-002"></a>

## TC-026-002 — Preview token revoke/expire

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Token còn hạn/hết hạn/revoked riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Mở preview; revoke; mở lại
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ token hợp lệ truy cập; token cũ không đọc draft sau revoke
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-003"></a>

## TC-026-003 — DNS/domain collision

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Domain A đã gắn; DNS sai; subdomain đã có
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Kiểm tra availability/verify/publish
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không chiếm domain; SSL resolver chỉ cho domain đủ điều kiện
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-004"></a>

## TC-026-004 — Cache revalidate lỗi/retry

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Publish thành công nhưng stub cache lỗi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Retry cache rồi đọc live
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trạng thái publish/cache rõ; retry không tạo version trùng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-005"></a>

## TC-026-005 — Unpublish và tenant

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: A/B LP riêng; A unpublish A, thử domain B
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Đọc URL/cache cũ và thao tác chéo org
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Live bị gỡ theo contract; B giữ nguyên; không nhận domain của B
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-101"></a>

## TC-026-101 — Cache public phân tách hostname

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LP A/B nội dung khác nhau; domain riêng; một bản vừa publish thay đổi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: SEC (Quyền, dữ liệu và đầu vào không tin cậy), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-page-public-cache.service.ts](../../../apps/api/src/landing-pages/landing-page-public-cache.service.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Warm cache cả hai host; publish/unpublish A; đọc B rồi A qua từng host
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- B không nhận spec/cache invalidation nhầm của A; URL không hợp lệ không rơi về draft hoặc tenant khác; kiểm tra live version thay vì chỉ status publish
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-102"></a>

## TC-026-102 — Subdomain nền tảng: chuẩn hóa, tên dành riêng, tranh chấp đồng thời và tháo binding

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Flag LANDING_PAGE_PLATFORM_SUBDOMAINS_ENABLED=true; label 2/3/63/64 ký tự, xn-- punycode, tên hệ thống app/api; hai trang cùng org hoặc khác org
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), DT (Bảng quyết định), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-page-platform-domain.ts](../../../apps/api/src/landing-pages/landing-page-platform-domain.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Kiểm tra subdomain-availability và gửi publish đồng thời với publicationTarget=subdomain rồi publish lại bằng path
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Từ chối <3/>63 ký tự và xn--; SYSTEM_LABELS trả SUBDOMAIN_RESERVED; hai request trùng subdomain chỉ một thắng (SUBDOMAIN_TAKEN); chọn path tháo binding cũ
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-103"></a>

## TC-026-103 — Xác thực làm mới cache ISR và cacheRetryToken theo tổ chức sau xóa trang

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Route revalidate có secret cấu hình và biến thể thiếu secret; trang PUBLISHED của org A bị xóa trả cacheRetryToken
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-103/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: SEC (Quyền, dữ liệu và đầu vào không tin cậy), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [apps/web/src/app/api/landing-pages/revalidate/route.ts](../../../apps/web/src/app/api/landing-pages/revalidate/route.ts), [apps/api/src/landing-pages/landing-page-public-cache.service.ts](../../../apps/api/src/landing-pages/landing-page-public-cache.service.ts), [packages/shared/src/landing-page-public-cache.ts](../../../packages/shared/src/landing-page-public-cache.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi /api/landing-pages/revalidate không/sai/đúng Bearer và body sai UUID/slug; dùng token A bằng actor org A và org B
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Revalidate trả 503 khi thiếu cấu hình, 401 khi sai token, 400 khi scope sai, 200 kèm tags tính từ server; retry-public-cache chặn token của org A khi org B gọi (403)
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-104"></a>

## TC-026-104 — Vòng đời tên miền riêng: pending claim, TXT có/không ngoặc kép, HTTPS probe và tháo domain

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: LP A/B; DNS stub trả TXT có ngoặc kép kiểu FastPanel/BIND, IP private và HTTPS probe header x-lp-page-id; cooldown 5 giây
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-104/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: ST (Chuyển trạng thái), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-page-domain-manager.ts](../../../apps/api/src/landing-pages/landing-page-domain-manager.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Lưu domain, thử verify liên tiếp <5s, verify khi TXT/CNAME/HTTPS đủ điều kiện rồi gọi DELETE domain
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Pending không chiếm custom_domain; verified của trang khác bị chặn 409; TXT có ngoặc kép khớp chuẩn hóa; IP private bị loại; DELETE domain xóa sạch binding và trạng thái
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-026-900"></a>

## TC-026-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-026-001](../flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-BROWSER, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-LP.
- **Isolation**: `runId/workerId/TC-026-900/attempt`; không truyền artifact sang case khác.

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
| `OP-006459c740cb` | `GET /api/v1/landing-pages/public/domains/resolve` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 38) |
| `OP-1e9dbe6d28b4` | `GET /api/v1/landing-pages/public/domains/allow-certificate` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 48) |
| `OP-5fa68070a4b8` | `GET /api/v1/landing-pages/public/preview/:token` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 82) |
| `OP-17b238a1baf8` | `GET /api/v1/landing-pages/public/:slug/cache-scope` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 87) |
| `OP-6b6094a9629c` | `GET /api/v1/landing-pages/domains` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 100) |
| `OP-b6b6c89edfac` | `POST /api/v1/landing-pages/templates/:idOrSlug/publish` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 234) |
| `OP-62c5a48edfda` | `GET /api/v1/landing-pages/:id/preview-token` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 368) |
| `OP-1334fb41846e` | `POST /api/v1/landing-pages/:id/preview-token` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 374) |
| `OP-ded5d436f33f` | `POST /api/v1/landing-pages/:id/preview-token/revoke` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 386) |
| `OP-7febefac5997` | `GET /api/v1/landing-pages/:id/publication-options` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 445) |
| `OP-f764f3f34fae` | `GET /api/v1/landing-pages/:id/subdomain-availability` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 451) |
| `OP-b8c09528086d` | `POST /api/v1/landing-pages/:id/publish` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 461) |
| `OP-3ce051989eb9` | `POST /api/v1/landing-pages/:id/unpublish` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 471) |
| `OP-baab2328da36` | `POST /api/v1/landing-pages/:id/refresh-public-cache` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 477) |
| `OP-9acd81e94aa0` | `POST /api/v1/landing-pages/actions/retry-public-cache` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 483) |
| `OP-82f58e2a8de5` | `POST /api/v1/landing-pages/:id/domain` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 519) |
| `OP-7f6468de4b52` | `POST /api/v1/landing-pages/:id/domain/verify` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 529) |
| `OP-3149c13f273b` | `DELETE /api/v1/landing-pages/:id/domain` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 534) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-003](../SCENARIOS.md#tc-e02-003) | [TC-E02-002](../SCENARIOS.md#tc-e02-002) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E14-004](../SCENARIOS.md#tc-e14-004) | [TC-E14-003](../SCENARIOS.md#tc-e14-003) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E14-005](../SCENARIOS.md#tc-e14-005) | [TC-E14-004](../SCENARIOS.md#tc-e14-004) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E14-006](../SCENARIOS.md#tc-e14-006) | [TC-E14-005](../SCENARIOS.md#tc-e14-005) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
