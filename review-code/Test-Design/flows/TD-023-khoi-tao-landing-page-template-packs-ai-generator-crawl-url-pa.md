# Test design FLOW-023: Khởi tạo Landing Page: Template Packs, AI Generator, Crawl URL & Page Doctor

> Thiết kế 17/12/2026. Trạng thái: DESIGNED / NOT_IMPLEMENTED. Chưa chạy test ứng dụng.

[Flow nguồn](../../Flow/FLOW-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md) · [Quy tắc chạy](../EXECUTION-POLICY.md) · [Fixture](../FIXTURES.md) · [Kỹ thuật thiết kế](../DESIGN-MATRICES.md) · [Mục lục](../README.md)

## Phạm vi và điều kiện chung

Mỗi case độc lập bên dưới tự dựng fixture theo `given`; không lấy dữ liệu hoặc kết quả PASSED của case nghiệp vụ khác. Phụ thuộc nghiệp vụ chỉ phục vụ trace/impact; `requiresPass = []` nên lỗi upstream không tự làm case này FAILED/BLOCKED.

**Fixture trực tiếp**: `FX-LP`, `FX-CREDIT`, `FX-PROVIDERS`.

Test input gồm trạng thái/actor trong given, namespace riêng và dữ liệu chuẩn của fixture. Các biến thể negative/boundary được chạy trong context mới cho từng hàng dữ liệu. Expected phải so cả response lẫn dữ liệu/side effect; không gọi lại hàm đang kiểm thử để tính expected.

## Danh sách test case

| Case | P | Tình huống | Phụ thuộc nghiệp vụ | Phụ thuộc thực thi |
| --- | --- | --- | --- | --- |
| [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | P1 | Tạo LP từ template | [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-023-002](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-002) | P0 | AI/crawl URL lỗi | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-003](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-003) | P0 | Quota tạo trang và trùng request | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-004](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-004) | P0 | Template pack/version | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-005](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-005) | P1 | Doctor/apply/history | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-101](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-101) | P0 | Bulk import có một pack hỏng | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-102](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-102) | P0 | Folder và ZIP cùng mẫu chỉ tính một | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-103](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-103) | P0 | Trùng slug khác nội dung cần chọn nguồn | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-104](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-104) | P0 | Chọn preferred source tường minh | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-105](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-105) | P0 | Giới hạn theo số mẫu sau dedupe | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-106](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-106) | P0 | ZIP traversal và giới hạn giải nén | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-107](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-107) | P0 | Import update giữ màu cũ khi thiếu themeTokens | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-108](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-108) | P1 | UI hiển thị bulk fail/partial/success | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-109](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-109) | P0 | AI Template Content theo slot, bảo vệ giá và Countdown, không tự ghi nháp | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-110](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-110) | P0 | Đọc URL công khai và nhập ảnh nguồn trong Template Content AI | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-111](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-111) | P1 | Hộp thoại Tạo nội dung AI cho mẫu: xem trước diff, xung đột slot và áp dụng chọn lọc | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-023-900](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-900) | P0 | Contract API theo từng operation ở Flow (tham số hóa) | [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |

<a id="tc-023-001"></a>

## TC-023-001 — Tạo LP từ template

- **Phụ thuộc nghiệp vụ**: [TC-010-001](../flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Template hợp lệ và quota còn chỗ
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-001/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Chọn template; tạo LP; tải builder
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Trang draft có spec đúng và ID riêng; không sửa template gốc
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-002"></a>

## TC-023-002 — AI/crawl URL lỗi

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: AI JSON sai; URL private; timeout ở fixture riêng
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-002/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Generate/crawl
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không lưu spec hỏng; SSRF bị chặn; credit theo trạng thái commit thực
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-003"></a>

## TC-023-003 — Quota tạo trang và trùng request

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Org tại n-1 tài nguyên; hai create
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-003/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Tạo đồng thời với identity riêng/trùng
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Không vượt quota; retry không tạo bản ghi ngoài chính sách
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-004"></a>

## TC-023-004 — Template pack/version

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Pack hợp lệ và pack hỏng; template v1/v2
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-004/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Import/export/bulk; publish/restore
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Nội dung/version/asset đúng; pack sai không phá catalog; quyền quản trị đúng
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-005"></a>

## TC-023-005 — Doctor/apply/history

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Draft có đề xuất và base version
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-005/attempt`; không truyền artifact sang case khác.

**Các bước**:

1. Dựng và assertReady fixture riêng đúng prestate; snapshot trước hành động.
2. Doctor; apply; duplicate/archive/restore
3. Đối chiếu response và dữ liệu/side effect trong cùng namespace; lưu evidence trước cleanup.

**Expected / oracle**:

- Chỉ apply có chủ đích; version truy vết được; tài nguyên khác không đổi
- Không thay đổi records, ví, queue, file, cache hoặc session của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-101"></a>

## TC-023-101 — Bulk import có một pack hỏng

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: ZIP collection gồm hai manifest-based templates hợp lệ và một pack manifest JSON sai
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-101/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Import bulk bằng SUPER_ADMIN; đọc results và catalog
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- total=3, created+updated=2, failed=1; từng lỗi có file/message; hai pack tốt được xử lý, không báo toàn lô thành công
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-102"></a>

## TC-023-102 — Folder và ZIP cùng mẫu chỉ tính một

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Một collection có folder mẫu slug S và ZIP đóng gói cùng S; có gallery index và __MACOSX
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-102/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Expand/dedupe rồi import; đếm template/version/asset
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Một logical template S, ưu tiên folder nguồn; gallery và metadata hệ điều hành không thành mẫu; không ghi version hai lần chỉ vì hai bản đóng gói
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-103"></a>

## TC-023-103 — Trùng slug khác nội dung cần chọn nguồn

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai pack cùng slug, cùng loại nguồn, fingerprint khác, không cấu hình preferred source
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-103/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Import một batch riêng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Báo xung đột chỉ rõ hai file; không âm thầm chọn file cuối; không bắt đầu ghi template từ queue chưa giải quyết xung đột
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-104"></a>

## TC-023-104 — Chọn preferred source tường minh

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Hai pack S khác nội dung; preferred mapping hợp lệ chọn alias B; biến thể mapping JSON lỗi
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-104/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Import từng cấu hình trong process/env riêng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Cấu hình hợp lệ chọn nội dung B; mapping lỗi bị báo; không để env lựa chọn của case này rò sang case khác
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-105"></a>

## TC-023-105 — Giới hạn theo số mẫu sau dedupe

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Batch có 299,300,301 slug khác nhau; biến thể hơn 300 file vật lý nhưng chỉ 300 logical templates
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-105/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Expand/import từng batch; giữ cả kết quả lỗi collection và lỗi queue cấp ngoài
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- 299/300 mẫu hợp lệ được nhận; 301 bị chặn ở tầng giới hạn; bản trùng không làm tăng logical count; phân biệt lỗi collection trong results với BadRequest của queue ngoài
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-106"></a>

## TC-023-106 — ZIP traversal và giới hạn giải nén

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: ZIP độc lập có ../, absolute path, 41 entries single pack; payload vượt 20MiB ZIP/40MiB unpack/8MiB asset
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-106/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: BVA (Giá trị biên), SEC (Quyền, dữ liệu và đầu vào không tin cậy).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Parse single pack từng biến thể; spy filesystem ngoài namespace
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Reject traversal và vượt từng hạn mức; không ghi file ngoài root; bài biên bằng hạn mức dùng cấu trúc hợp lệ để không nhầm lỗi dung lượng với lỗi format
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-107"></a>

## TC-023-107 — Import update giữ màu cũ khi thiếu themeTokens

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Template có primary #12ab34/background #123456; pack update một bản bỏ themeTokens, một bản ghi primary #aa00bb
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-107/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: DT (Bảng quyết định), RECON (Đối soát số liệu bằng oracle độc lập).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/template-pack-bulk.ts](../../../apps/api/src/landing-pages/template-pack-bulk.ts), [apps/api/src/landing-pages/landing-page-template-pack.service.ts](../../../apps/api/src/landing-pages/landing-page-template-pack.service.ts), [apps/api/src/landing-pages/template-pack.ts](../../../apps/api/src/landing-pages/template-pack.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Import-update trên hai bản clone; export và xem definition
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Bản bỏ tokens giữ màu cũ; bản chỉ định áp màu mới; password/accessToken/secret bị loại khỏi export theo sanitizer, không xóa nhầm themeTokens
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-108"></a>

## TC-023-108 — UI hiển thị bulk fail/partial/success

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Ba response stub riêng: total1/failed1; total2/updated1/failed1; total200/updated200/failed0
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-108/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: UI (Tương tác và trạng thái giao diện), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [apps/web/src/app/(app)/landing-pages/manage-templates/page.tsx](../../../apps/web/src/app/%28app%29/landing-pages/manage-templates/page.tsx), [apps/web/src/components/landing-pages/landing-page-template-bulk-upload-client.ts](../../../apps/web/src/components/landing-pages/landing-page-template-bulk-upload-client.ts).
- **Mốc bổ sung**: 10/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Upload qua manage-templates ở desktop và mobile; mở chi tiết lỗi
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Lần lượt báo thất bại, nhập một phần, hoàn tất 200; trường hợp toàn lỗi không hiện thông báo Xong; chi tiết file/lỗi đọc được và không bị che trên mobile
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-109"></a>

## TC-023-109 — AI Template Content theo slot, bảo vệ giá và Countdown, không tự ghi nháp

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Trang từ mẫu hợp lệ, bộ ảnh thư viện org và ảnh của org khác; box Pricing có pricingTargetId và block Countdown; khóa idempotencyKey
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-109/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: EP (Phân vùng tương đương), SEC (Quyền, dữ liệu và đầu vào không tin cậy), CONC (Tranh chấp đồng thời).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-pages.service.ts](../../../apps/api/src/landing-pages/landing-pages.service.ts), [apps/api/src/landing-pages/landing-page-ai.service.ts](../../../apps/api/src/landing-pages/landing-page-ai.service.ts), [packages/shared/src/landing-page-template-content.ts](../../../packages/shared/src/landing-page-template-content.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi validate-images (30/31 ảnh, ảnh chéo org) và ai-template-content ở hai requestHash giống/khác nhau
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Tối đa 30 ảnh và chỉ nhận ảnh thuộc org; khóa giá/Countdown trong protectedSlotIds; rate limit 8/min user và 24/min org; không tự ghi đè draftSpec
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-110"></a>

## TC-023-110 — Đọc URL công khai và nhập ảnh nguồn trong Template Content AI

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; DOMAIN.
- **Given / dữ liệu đầu vào**: Trang từ mẫu hợp lệ; URL public hợp lệ, URL private/localhost (SSRF); ảnh trong và ngoài source.images
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-110/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: SEC (Quyền, dữ liệu và đầu vào không tin cậy), FI (Tiêm lỗi và phục hồi).
- **Nguồn đối chiếu**: [apps/api/src/landing-pages/landing-pages.service.ts](../../../apps/api/src/landing-pages/landing-pages.service.ts), [apps/api/src/landing-pages/landing-page-ai.service.ts](../../../apps/api/src/landing-pages/landing-page-ai.service.ts), [packages/shared/src/landing-page-template-content.ts](../../../packages/shared/src/landing-page-template-content.ts).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Gọi read-url, dùng sourceId cho import-url-image của cùng user và của user/page khác hoặc sau TTL
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Chặn SSRF ở cả read-url và import-url-image; sourceId khóa theo org/user/page và hết hạn sau 15 phút (URL_SOURCE_EXPIRED); từ chối ảnh ngoài nguồn đã đọc; limit 10/min
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-111"></a>

## TC-023-111 — Hộp thoại Tạo nội dung AI cho mẫu: xem trước diff, xung đột slot và áp dụng chọn lọc

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P1 / E2E; DOMAIN.
- **Given / dữ liệu đầu vào**: Builder mở trang từ mẫu; response generateTemplateContent với slot ready/missing và trường hợp currentSpec bị sửa trong lúc AI chạy
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-111/attempt`; không truyền artifact sang case khác.
- **Kỹ thuật thiết kế**: UI (Tương tác và trạng thái giao diện), DT (Bảng quyết định).
- **Nguồn đối chiếu**: [apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx](../../../apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx).
- **Mốc bổ sung**: 17/12/2026; đây là yêu cầu kiểm thử, chưa xác nhận sản phẩm đạt.

**Các bước**:

1. Dựng fixture riêng và snapshot response/state/side effect trước hành động.
2. Đổi viewport desktop/tablet/mobile, đổi brief sau khi đã sinh, bỏ chọn một số slot rồi áp dụng
3. Đối chiếu oracle độc lập và giữ evidence trước cleanup.

**Expected / oracle**:

- Đổi brief đánh dấu cần tạo lại; slot bị sửa trên canvas hiện cảnh báo conflict không ghi đè thầm lặng; chỉ các slot được chọn được cập nhật vào bản nháp
- Không thay đổi dữ liệu hoặc side effect của context khác.

**Cleanup**: finally: dừng job/timer, đóng context, dọn đúng namespace theo fixture; cleanup error báo riêng.

**Khi setup/prerequisite không đạt**: BLOCKED, ghi fixture/root cause; không tự đổi assertion sản phẩm sai thành BLOCKED.

<a id="tc-023-900"></a>

## TC-023-900 — Contract API theo từng operation ở Flow (tham số hóa)

- **Phụ thuộc nghiệp vụ**: [TC-023-001](../flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).
- **Phụ thuộc thực thi (`requiresPass`)**: Không ([]).
- **Nếu case phụ thuộc nghiệp vụ FAILED**: vẫn chạy case này với fixture riêng.
- **Mức/lớp**: P0 / INTEGRATION; API_CONTRACT_PARAMETERIZED.
- **Given / dữ liệu đầu vào**: Mỗi dòng dataset API là một invocation độc lập. Chuẩn bị entity/status/actor và payload hợp lệ theo DTO của chính handler; không dùng chung kết quả giữa các operation.
- **Fixture đã resolve theo thứ tự dựng**: FX-CLOCK, FX-FILES, FX-INFRA, FX-PROVIDERS, FX-SCHEMA, FX-AUTH, FX-ORG, FX-BILLING, FX-CREDIT, FX-LP.
- **Isolation**: `runId/workerId/TC-023-900/attempt`; không truyền artifact sang case khác.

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
| `OP-7f534d9f2c16` | `GET /api/v1/landing-pages/public/template-html/:templateId` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 57) |
| `OP-998688f522ca` | `GET /api/v1/landing-pages/public/template-assets/:templateId/:file` | [apps/api/src/landing-pages/landing-pages-public.controller.ts](../../../apps/api/src/landing-pages/landing-pages-public.controller.ts) (dòng 70) |
| `OP-7d2dd5549752` | `POST /api/v1/landing-pages/generate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 107) |
| `OP-3dfa8c71fe8d` | `POST /api/v1/landing-pages/ai-suggest-brief` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 114) |
| `OP-5a084bba6764` | `POST /api/v1/landing-pages/:id/ai-template-content` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 121) |
| `OP-74d12897b224` | `POST /api/v1/landing-pages/:id/ai-template-content/validate-images` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 131) |
| `OP-8474ee05d773` | `POST /api/v1/landing-pages/:id/ai-template-content/read-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 141) |
| `OP-544ed6f62012` | `POST /api/v1/landing-pages/:id/ai-template-content/import-url-image` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 151) |
| `OP-45251c81a719` | `POST /api/v1/landing-pages/crawl-url` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 161) |
| `OP-1f34e6bc9109` | `GET /api/v1/landing-pages/templates` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 167) |
| `OP-f99fb2fe0533` | `POST /api/v1/landing-pages/templates/packs` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 173) |
| `OP-f066ebfffbe7` | `POST /api/v1/landing-pages/templates/packs/bulk` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 184) |
| `OP-12192d47a840` | `GET /api/v1/landing-pages/templates/packs/export-all` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 195) |
| `OP-2986adae082b` | `GET /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 207) |
| `OP-7206d222c428` | `POST /api/v1/landing-pages/templates/:idOrSlug/pack` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 222) |
| `OP-50a993bad565` | `GET /api/v1/landing-pages/templates/:idOrSlug/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 241) |
| `OP-873091be30ce` | `POST /api/v1/landing-pages/templates/:idOrSlug/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 248) |
| `OP-af70c6de169c` | `GET /api/v1/landing-pages/templates/:idOrSlug` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 261) |
| `OP-9bfe43290b1c` | `GET /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 267) |
| `OP-51bb13f712d6` | `POST /api/v1/landing-pages` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 273) |
| `OP-a8d7fe5513fb` | `GET /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 279) |
| `OP-91d7ff15a7be` | `POST /api/v1/landing-pages/:id/apply-business-profile` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 295) |
| `OP-56a06ce04024` | `POST /api/v1/landing-pages/:id/page-doctor` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 317) |
| `OP-3d2db6cab8cc` | `POST /api/v1/landing-pages/:id/page-doctor/apply` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 323) |
| `OP-2f5e81848fb0` | `GET /api/v1/landing-pages/:id/versions` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 333) |
| `OP-6fdb1c1e1e09` | `GET /api/v1/landing-pages/:id/versions/:version` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 339) |
| `OP-49d493f89656` | `POST /api/v1/landing-pages/:id/versions/:version/restore` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 353) |
| `OP-d084e18319d4` | `POST /api/v1/landing-pages/:id/duplicate` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 489) |
| `OP-bd21947cd562` | `POST /api/v1/landing-pages/:id/archive` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 495) |
| `OP-d419f49afa5c` | `POST /api/v1/landing-pages/bulk-delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 501) |
| `OP-966c36431ff4` | `DELETE /api/v1/landing-pages/:id` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 507) |
| `OP-edc43e952db1` | `POST /api/v1/landing-pages/:id/delete` | [apps/api/src/landing-pages/landing-pages.controller.ts](../../../apps/api/src/landing-pages/landing-pages.controller.ts) (dòng 513) |

## Case E2E liên quan (có phụ thuộc thực thi)

| Case | requiresPass (AND) | Nếu prerequisite thất bại |
| --- | --- | --- |
| [TC-E02-001](../SCENARIOS.md#tc-e02-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E14-001](../SCENARIOS.md#tc-e14-001) | Không ([]) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
| [TC-E14-002](../SCENARIOS.md#tc-e14-002) | [TC-E14-001](../SCENARIOS.md#tc-e14-001) | BLOCKED theo root cause; các case độc lập ở trên tiếp tục chạy |
