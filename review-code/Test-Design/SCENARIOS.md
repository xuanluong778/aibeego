# E2E scenarios và phụ thuộc thực thi

> DESIGNED / NOT_IMPLEMENTED. Mỗi scenario có context riêng; mọi requiresPass là AND. Chuỗi chỉ minh họa các đường kinh doanh quan trọng, không thay case độc lập.

Khi một bước FAILED, các hậu duệ requiresPass BLOCKED, giữ root cause. Các scenario khác và case độc lập vẫn chạy. Retry từ đầu scenario với namespace/attempt mới; không dùng lại dữ liệu chuỗi lỗi.

<a id="scenario-e01"></a>

## E01: Đăng ký → đăng nhập → phiên thiết bị

```mermaid
flowchart LR
  TC_E01_001["TC-E01-001"]
  TC_E01_002["TC-E01-002"]
  TC_E01_001 --> TC_E01_002
  TC_E01_003["TC-E01-003"]
  TC_E01_002 --> TC_E01_003
  TC_E01_004["TC-E01-004"]
  TC_E01_003 --> TC_E01_004
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E01-001](SCENARIOS.md#tc-e01-001) | FLOW-003 | [TC-003-001](flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | Không ([]) |
| [TC-E01-002](SCENARIOS.md#tc-e01-002) | FLOW-004 | [TC-004-001](flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001) | [TC-E01-001](SCENARIOS.md#tc-e01-001) |
| [TC-E01-003](SCENARIOS.md#tc-e01-003) | FLOW-063 | [TC-063-001](flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001) | [TC-E01-002](SCENARIOS.md#tc-e01-002) |
| [TC-E01-004](SCENARIOS.md#tc-e01-004) | FLOW-006 | [TC-006-001](flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001) | [TC-E01-003](SCENARIOS.md#tc-e01-003) |

<a id="tc-e01-001"></a>

### TC-E01-001: Đăng ký qua OTP

**Phụ thuộc nghiệp vụ**: [TC-003-001](flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E01/attempt`.

**Bước**:

1. Tạo email mới, gửi và verify OTP trong mail sink
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- User verified và token đầu tiên; lưu account ID của scenario
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: userId, organizationId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e01-002"></a>

### TC-E01-002: Login và rotation

**Phụ thuộc nghiệp vụ**: [TC-004-001](flows/TD-004-dang-nhap-he-thong-google-oauth-co-che-refresh-token-rotation.md#tc-004-001).

**Phụ thuộc thực thi**: [TC-E01-001](SCENARIOS.md#tc-e01-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E01/attempt`.

**Bước**:

1. Login tài khoản bước trước; refresh một lần
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Session mới hợp lệ, cookie/rotation đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: sessionId, refreshCookie.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e01-003"></a>

### TC-E01-003: Đầy phiên và thay thiết bị

**Phụ thuộc nghiệp vụ**: [TC-063-001](flows/TD-063-gioi-han-phien-dang-nhap-thu-hoi-thiet-bi.md#tc-063-001).

**Phụ thuộc thực thi**: [TC-E01-002](SCENARIOS.md#tc-e01-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E01/attempt`.

**Bước**:

1. Tạo đủ phiên cùng tài khoản; nhận challenge; chọn một phiên để thu hồi
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Không vượt limit; chỉ phiên được chọn bị thu hồi
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: replacementSessionId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e01-004"></a>

### TC-E01-004: Logout-all

**Phụ thuộc nghiệp vụ**: [TC-006-001](flows/TD-006-quan-ly-ho-so-ca-nhan-ngon-ngu-ui-kiem-soat-phien-dang-nhap.md#tc-006-001).

**Phụ thuộc thực thi**: [TC-E01-003](SCENARIOS.md#tc-e01-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E01/attempt`.

**Bước**:

1. Dùng phiên thay thế logout-all rồi thử các phiên của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Các phiên scenario bị thu hồi; actor fixture độc lập khác không đổi
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e02"></a>

## E02: LP → lead → đơn POS → thu/xuất/trả

```mermaid
flowchart LR
  TC_E02_001["TC-E02-001"]
  TC_E02_002["TC-E02-002"]
  TC_E02_001 --> TC_E02_002
  TC_E02_003["TC-E02-003"]
  TC_E02_002 --> TC_E02_003
  TC_E02_004["TC-E02-004"]
  TC_E02_003 --> TC_E02_004
  TC_E02_005["TC-E02-005"]
  TC_E02_004 --> TC_E02_005
  TC_E02_006["TC-E02-006"]
  TC_E02_005 --> TC_E02_006
  TC_E02_007["TC-E02-007"]
  TC_E02_006 --> TC_E02_007
  TC_E02_008["TC-E02-008"]
  TC_E02_007 --> TC_E02_008
  TC_E02_009["TC-E02-009"]
  TC_E02_008 --> TC_E02_009
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E02-001](SCENARIOS.md#tc-e02-001) | FLOW-023 | [TC-023-001](flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-E02-002](SCENARIOS.md#tc-e02-002) | FLOW-024 | [TC-024-001](flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | [TC-E02-001](SCENARIOS.md#tc-e02-001) |
| [TC-E02-003](SCENARIOS.md#tc-e02-003) | FLOW-026 | [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | [TC-E02-002](SCENARIOS.md#tc-e02-002) |
| [TC-E02-004](SCENARIOS.md#tc-e02-004) | FLOW-027 | [TC-027-001](flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001) | [TC-E02-003](SCENARIOS.md#tc-e02-003) |
| [TC-E02-005](SCENARIOS.md#tc-e02-005) | FLOW-030 | [TC-030-001](flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001) | [TC-E02-004](SCENARIOS.md#tc-e02-004) |
| [TC-E02-006](SCENARIOS.md#tc-e02-006) | FLOW-034 | [TC-034-001](flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md#tc-034-001) | [TC-E02-005](SCENARIOS.md#tc-e02-005) |
| [TC-E02-007](SCENARIOS.md#tc-e02-007) | FLOW-035 | [TC-035-001](flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001) | [TC-E02-006](SCENARIOS.md#tc-e02-006) |
| [TC-E02-008](SCENARIOS.md#tc-e02-008) | FLOW-036 | [TC-036-001](flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001) | [TC-E02-007](SCENARIOS.md#tc-e02-007) |
| [TC-E02-009](SCENARIOS.md#tc-e02-009) | FLOW-037 | [TC-037-001](flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001) | [TC-E02-008](SCENARIOS.md#tc-e02-008) |

<a id="tc-e02-001"></a>

### TC-E02-001: Tạo LP riêng

**Phụ thuộc nghiệp vụ**: [TC-023-001](flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Create LP từ template clone của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- LP draft có ID/slug riêng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: pageId, slug.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-002"></a>

### TC-E02-002: Chỉnh và lưu bản nháp

**Phụ thuộc nghiệp vụ**: [TC-024-001](flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).

**Phụ thuộc thực thi**: [TC-E02-001](SCENARIOS.md#tc-e02-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Sửa headline/form; đợi autosave ack
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Revision và spec đúng bản vừa sửa
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: draftRevision.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-003"></a>

### TC-E02-003: Publish

**Phụ thuộc nghiệp vụ**: [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).

**Phụ thuộc thực thi**: [TC-E02-002](SCENARIOS.md#tc-e02-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Publish đúng revision vừa ack; đợi cache phản ánh
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Live version/form đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: publishedVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-004"></a>

### TC-E02-004: Submit form tạo lead

**Phụ thuộc nghiệp vụ**: [TC-027-001](flows/TD-027-khach-truy-cap-cong-khai-tuong-tac-chatbot-lp-gui-form-thu-lea.md#tc-027-001).

**Phụ thuộc thực thi**: [TC-E02-003](SCENARIOS.md#tc-e02-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Khách mới gửi phone/UTM qua trang live
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Lead đúng org và có thông tin nguồn
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: leadId, customerId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-005"></a>

### TC-E02-005: Chuyển lead thành khách

**Phụ thuộc nghiệp vụ**: [TC-030-001](flows/TD-030-quan-ly-pipeline-kanban-cham-diem-cham-soc-chuyen-doi-khach-ha.md#tc-030-001).

**Phụ thuộc thực thi**: [TC-E02-004](SCENARIOS.md#tc-e02-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Convert lead của bước form nếu chưa có customerId
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Customer đúng danh tính lead; không tạo trùng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: customerId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-006"></a>

### TC-E02-006: Tạo đơn từ khách nhận được

**Phụ thuộc nghiệp vụ**: [TC-034-001](flows/TD-034-tao-don-hang-ban-le-pos-online-voi-chiet-khau-dong-chiet-khau-.md#tc-034-001).

**Phụ thuộc thực thi**: [TC-E02-005](SCENARIOS.md#tc-e02-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Tạo SalesOrder dùng customer của lead và SKU test có tồn
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Totals DRAFT/UNPAID đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: orderId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-007"></a>

### TC-E02-007: Thu tiền

**Phụ thuộc nghiệp vụ**: [TC-035-001](flows/TD-035-xu-ly-thanh-toan-don-ban-le-hoan-tien-truc-tiep.md#tc-035-001).

**Phụ thuộc thực thi**: [TC-E02-006](SCENARIOS.md#tc-e02-006).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Collect đủ số tiền đơn bằng payment reference của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PAID, amountDue0; ledger/event đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: paymentId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-008"></a>

### TC-E02-008: Xuất hàng

**Phụ thuộc nghiệp vụ**: [TC-036-001](flows/TD-036-xac-nhan-trang-thai-xuat-kho-giao-hang-tru-ton-fifo.md#tc-036-001).

**Phụ thuộc thực thi**: [TC-E02-007](SCENARIOS.md#tc-e02-007).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Chuyển trạng thái được phép; export đơn
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Tồn trừ một lần; movement liên kết order
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: movementId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e02-009"></a>

### TC-E02-009: Trả một phần

**Phụ thuộc nghiệp vụ**: [TC-037-001](flows/TD-037-doi-tra-hang-phan-bo-hoan-tra-doanh-thu-nhap-lai-kho.md#tc-037-001).

**Phụ thuộc thực thi**: [TC-E02-008](SCENARIOS.md#tc-e02-008).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-CRM, FX-SALES, FX-PROVIDERS, FX-BROWSER.

**Isolation**: `runId/workerId/E02/attempt`.

**Bước**:

1. Preview và confirm return cho đơn đã xuất
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Phân bổ hoàn và nhập lại kho đúng số lượng; không vượt tiền đã thu
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e03"></a>

## E03: Mua gói → SePAY → credit theo kỳ

```mermaid
flowchart LR
  TC_E03_001["TC-E03-001"]
  TC_E03_002["TC-E03-002"]
  TC_E03_001 --> TC_E03_002
  TC_E03_003["TC-E03-003"]
  TC_E03_002 --> TC_E03_003
  TC_E03_004["TC-E03-004"]
  TC_E03_003 --> TC_E03_004
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E03-001](SCENARIOS.md#tc-e03-001) | FLOW-010 | [TC-010-001](flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | Không ([]) |
| [TC-E03-002](SCENARIOS.md#tc-e03-002) | FLOW-012 | [TC-012-001](flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | [TC-E03-001](SCENARIOS.md#tc-e03-001) |
| [TC-E03-003](SCENARIOS.md#tc-e03-003) | FLOW-011 | [TC-011-001](flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001) | [TC-E03-002](SCENARIOS.md#tc-e03-002) |
| [TC-E03-004](SCENARIOS.md#tc-e03-004) | FLOW-012 | [TC-012-001](flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | [TC-E03-003](SCENARIOS.md#tc-e03-003) |

<a id="tc-e03-001"></a>

### TC-E03-001: Tạo PaymentOrder

**Phụ thuộc nghiệp vụ**: [TC-010-001](flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-BILLING, FX-CREDIT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E03/attempt`.

**Bước**:

1. Chọn plan và tạo order bằng user scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PENDING với QR/amount chính xác
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: paymentOrderId, orderCode.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e03-002"></a>

### TC-E03-002: Đối soát webhook

**Phụ thuộc nghiệp vụ**: [TC-012-001](flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).

**Phụ thuộc thực thi**: [TC-E03-001](SCENARIOS.md#tc-e03-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-BILLING, FX-CREDIT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E03/attempt`.

**Bước**:

1. Gửi signed SePAY event khớp order vừa tạo
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PAID; subscription có thời hạn đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: subscriptionId, transactionId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e03-003"></a>

### TC-E03-003: Đọc allowance và paid feature

**Phụ thuộc nghiệp vụ**: [TC-011-001](flows/TD-011-vi-credit-ai-nap-credit-co-che-giu-cho-khau-tru.md#tc-011-001).

**Phụ thuộc thực thi**: [TC-E03-002](SCENARIOS.md#tc-e03-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-BILLING, FX-CREDIT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E03/attempt`.

**Bước**:

1. Lazy refresh ví; chạy paid feature stub của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Allowance theo kỳ; reserve/commit đúng; không cấp trước cả năm
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: walletPeriodKey.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e03-004"></a>

### TC-E03-004: Replay webhook

**Phụ thuộc nghiệp vụ**: [TC-012-001](flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).

**Phụ thuộc thực thi**: [TC-E03-003](SCENARIOS.md#tc-e03-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-BILLING, FX-CREDIT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E03/attempt`.

**Bước**:

1. Phát lại đúng transactionId đã xử lý
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Không tăng thêm ngày/credit/commission
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e04"></a>

## E04: Giao việc → lời mời → nhận → checklist → duyệt → báo cáo

```mermaid
flowchart LR
  TC_E04_001["TC-E04-001"]
  TC_E04_002["TC-E04-002"]
  TC_E04_001 --> TC_E04_002
  TC_E04_003["TC-E04-003"]
  TC_E04_002 --> TC_E04_003
  TC_E04_004["TC-E04-004"]
  TC_E04_003 --> TC_E04_004
  TC_E04_005["TC-E04-005"]
  TC_E04_004 --> TC_E04_005
  TC_E04_006["TC-E04-006"]
  TC_E04_005 --> TC_E04_006
  TC_E04_007["TC-E04-007"]
  TC_E04_006 --> TC_E04_007
  TC_E04_008["TC-E04-008"]
  TC_E04_007 --> TC_E04_008
  TC_E04_009["TC-E04-009"]
  TC_E04_003 --> TC_E04_009
  TC_E04_008 --> TC_E04_009
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E04-001](SCENARIOS.md#tc-e04-001) | FLOW-057 | [TC-057-001](flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001) | Không ([]) |
| [TC-E04-002](SCENARIOS.md#tc-e04-002) | FLOW-064 | [TC-064-001](flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | [TC-E04-001](SCENARIOS.md#tc-e04-001) |
| [TC-E04-003](SCENARIOS.md#tc-e04-003) | FLOW-064 | [TC-064-001](flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001) | [TC-E04-002](SCENARIOS.md#tc-e04-002) |
| [TC-E04-004](SCENARIOS.md#tc-e04-004) | FLOW-065 | [TC-065-001](flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001) | [TC-E04-003](SCENARIOS.md#tc-e04-003) |
| [TC-E04-005](SCENARIOS.md#tc-e04-005) | FLOW-067 | [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | [TC-E04-004](SCENARIOS.md#tc-e04-004) |
| [TC-E04-006](SCENARIOS.md#tc-e04-006) | FLOW-058 | [TC-058-001](flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001) | [TC-E04-005](SCENARIOS.md#tc-e04-005) |
| [TC-E04-007](SCENARIOS.md#tc-e04-007) | FLOW-067 | [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | [TC-E04-006](SCENARIOS.md#tc-e04-006) |
| [TC-E04-008](SCENARIOS.md#tc-e04-008) | FLOW-067 | [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | [TC-E04-007](SCENARIOS.md#tc-e04-007) |
| [TC-E04-009](SCENARIOS.md#tc-e04-009) | FLOW-074 | [TC-074-001](flows/TD-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md#tc-074-001) | [TC-E04-003](SCENARIOS.md#tc-e04-003), [TC-E04-008](SCENARIOS.md#tc-e04-008) |

<a id="tc-e04-001"></a>

### TC-E04-001: Tạo task chia sẻ

**Phụ thuộc nghiệp vụ**: [TC-057-001](flows/TD-057-khoi-tao-du-an-bang-kanban-giao-viec-hien-thi-thanh-vien.md#tc-057-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Owner tạo project/task có checklist; chưa bật acceptance trước khi gán primary
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Task NEW/version hợp lệ; owner đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: projectId, taskId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-002"></a>

### TC-E04-002: Gửi lời mời

**Phụ thuộc nghiệp vụ**: [TC-064-001](flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).

**Phụ thuộc thực thi**: [TC-E04-001](SCENARIOS.md#tc-e04-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Owner mời email verified của recipient vào task vừa tạo
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PENDING invite gắn đúng task/recipient
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: invitationId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-003"></a>

### TC-E04-003: Chấp nhận lời mời

**Phụ thuộc nghiệp vụ**: [TC-064-001](flows/TD-064-workspace-loi-moi-thanh-vien-work-only.md#tc-064-001).

**Phụ thuộc thực thi**: [TC-E04-002](SCENARIOS.md#tc-e04-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Recipient accept invitationId bước trước
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Membership/grant có hiệu lực đúng workspace
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: membershipId, recipientEmployeeId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-004"></a>

### TC-E04-004: Gán phụ trách và reviewer

**Phụ thuộc nghiệp vụ**: [TC-065-001](flows/TD-065-phan-quyen-task-trach-nhiem-chuyen-chu-so-huu.md#tc-065-001).

**Phụ thuộc thực thi**: [TC-E04-003](SCENARIOS.md#tc-e04-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Owner gán primary bằng Employee ID, reviewer bằng User ID; sau đó cấu hình requireAcceptance với version mới nhất
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Trách nhiệm đúng; PENDING acceptance
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: taskVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-005"></a>

### TC-E04-005: Nhận việc và vào Đang làm

**Phụ thuộc nghiệp vụ**: [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).

**Phụ thuộc thực thi**: [TC-E04-004](SCENARIOS.md#tc-e04-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Primary ACCEPT; move sang IN_PROGRESS với version hiện tại
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- ACCEPTED và IN_PROGRESS; lịch sử đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: acceptedVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-006"></a>

### TC-E04-006: Hoàn thành checklist

**Phụ thuộc nghiệp vụ**: [TC-058-001](flows/TD-058-thuc-thi-checklist-giao-rieng-theo-hang-muc-log-thoi-gian-duye.md#tc-058-001).

**Phụ thuộc thực thi**: [TC-E04-005](SCENARIOS.md#tc-e04-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Người có quyền tick các item trong task scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Tất cả item done; version mới nhất
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: completedChecklistVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-007"></a>

### TC-E04-007: Gửi duyệt

**Phụ thuộc nghiệp vụ**: [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).

**Phụ thuộc thực thi**: [TC-E04-006](SCENARIOS.md#tc-e04-006).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Submit-review với version sau tick checklist
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PENDING_REVIEW; history và người submit đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: submittedTaskVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-008"></a>

### TC-E04-008: Approve

**Phụ thuộc nghiệp vụ**: [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).

**Phụ thuộc thực thi**: [TC-E04-007](SCENARIOS.md#tc-e04-007).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Reviewer approve với version mới từ bước submit
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- DONE/progress100/completedAt; không duplicate review event
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: completedTaskVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e04-009"></a>

### TC-E04-009: Báo cáo đúng người nhận

**Phụ thuộc nghiệp vụ**: [TC-074-001](flows/TD-074-bao-cao-cong-viec-ai-lich-gui-pham-vi-nguoi-nhan.md#tc-074-001).

**Phụ thuộc thực thi**: [TC-E04-003](SCENARIOS.md#tc-e04-003), [TC-E04-008](SCENARIOS.md#tc-e04-008).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK, FX-WORK-AI, FX-REPORT, FX-PROVIDERS.

**Isolation**: `runId/workerId/E04/attempt`.

**Bước**:

1. Generate theo scope recipient trong scenario; mở link task
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Counts gồm task đã xong; narrative/links đúng ACL, không lộ task fixture ngoài scenario
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e05"></a>

## E05: Assistant xác nhận → outbox phục hồi → task → inbox

```mermaid
flowchart LR
  TC_E05_001["TC-E05-001"]
  TC_E05_002["TC-E05-002"]
  TC_E05_001 --> TC_E05_002
  TC_E05_003["TC-E05-003"]
  TC_E05_002 --> TC_E05_003
  TC_E05_004["TC-E05-004"]
  TC_E05_003 --> TC_E05_004
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E05-001](SCENARIOS.md#tc-e05-001) | FLOW-050 | [TC-050-001](flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | Không ([]) |
| [TC-E05-002](SCENARIOS.md#tc-e05-002) | FLOW-050 | [TC-050-001](flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001) | [TC-E05-001](SCENARIOS.md#tc-e05-001) |
| [TC-E05-003](SCENARIOS.md#tc-e05-003) | FLOW-075 | [TC-075-001](flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | [TC-E05-002](SCENARIOS.md#tc-e05-002) |
| [TC-E05-004](SCENARIOS.md#tc-e05-004) | FLOW-066 | [TC-066-001](flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | [TC-E05-003](SCENARIOS.md#tc-e05-003) |

<a id="tc-e05-001"></a>

### TC-E05-001: Đề xuất tạo task

**Phụ thuộc nghiệp vụ**: [TC-050-001](flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-ASSISTANT, FX-OUTBOX.

**Isolation**: `runId/workerId/E05/attempt`.

**Bước**:

1. Chat tạo task; đọc preview và giữ token xác nhận
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Pending PROPOSED, chưa có task mới
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: actionId, confirmToken.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e05-002"></a>

### TC-E05-002: Xác nhận và tiêm crash

**Phụ thuộc nghiệp vụ**: [TC-050-001](flows/TD-050-tro-ly-dieu-hanh-ai-noi-bo-voi-tool-calling-xac-nhan-hanh-dong.md#tc-050-001).

**Phụ thuộc thực thi**: [TC-E05-001](SCENARIOS.md#tc-e05-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ASSISTANT, FX-OUTBOX.

**Isolation**: `runId/workerId/E05/attempt`.

**Bước**:

1. Confirm token; tiêm lỗi trước/sau create bằng hook test
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- confirmedAt và durable event tồn tại; không mất yêu cầu đã nhận
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: outboxId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e05-003"></a>

### TC-E05-003: Phục hồi xử lý

**Phụ thuộc nghiệp vụ**: [TC-075-001](flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).

**Phụ thuộc thực thi**: [TC-E05-002](SCENARIOS.md#tc-e05-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ASSISTANT, FX-OUTBOX.

**Isolation**: `runId/workerId/E05/attempt`.

**Bước**:

1. Restart handler; retry event với operationKey assistant ổn định
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Một task hiệu lực; action executedAt/resultMeta đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: createdTaskId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e05-004"></a>

### TC-E05-004: Đọc inbox và mở task

**Phụ thuộc nghiệp vụ**: [TC-066-001](flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).

**Phụ thuộc thực thi**: [TC-E05-003](SCENARIOS.md#tc-e05-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ASSISTANT, FX-OUTBOX.

**Isolation**: `runId/workerId/E05/attempt`.

**Bước**:

1. Người nhận mở notification/deep link của task mới
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Đúng workspace/task; không lộ dữ liệu ngoài scope
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e06"></a>

## E06: CRM event → mẫu task → outbox → task/inbox

```mermaid
flowchart LR
  TC_E06_001["TC-E06-001"]
  TC_E06_002["TC-E06-002"]
  TC_E06_001 --> TC_E06_002
  TC_E06_003["TC-E06-003"]
  TC_E06_002 --> TC_E06_003
  TC_E06_004["TC-E06-004"]
  TC_E06_003 --> TC_E06_004
  TC_E06_005["TC-E06-005"]
  TC_E06_004 --> TC_E06_005
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E06-001](SCENARIOS.md#tc-e06-001) | FLOW-068 | [TC-068-001](flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001) | Không ([]) |
| [TC-E06-002](SCENARIOS.md#tc-e06-002) | FLOW-073 | [TC-073-001](flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | [TC-E06-001](SCENARIOS.md#tc-e06-001) |
| [TC-E06-003](SCENARIOS.md#tc-e06-003) | FLOW-075 | [TC-075-001](flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | [TC-E06-002](SCENARIOS.md#tc-e06-002) |
| [TC-E06-004](SCENARIOS.md#tc-e06-004) | FLOW-073 | [TC-073-001](flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001) | [TC-E06-003](SCENARIOS.md#tc-e06-003) |
| [TC-E06-005](SCENARIOS.md#tc-e06-005) | FLOW-066 | [TC-066-001](flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001) | [TC-E06-004](SCENARIOS.md#tc-e06-004) |

<a id="tc-e06-001"></a>

### TC-E06-001: Chuẩn bị mẫu

**Phụ thuộc nghiệp vụ**: [TC-068-001](flows/TD-068-mau-cong-viec-lich-lap-sinh-task-chong-trung.md#tc-068-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-CRM, FX-WORK, FX-OUTBOX.

**Isolation**: `runId/workerId/E06/attempt`.

**Bước**:

1. Owner tạo/cấu hình task mẫu của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Template đang hoạt động và có cấu trúc checklist chuẩn
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: templateId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e06-002"></a>

### TC-E06-002: Cấu hình kết nối và phát lead

**Phụ thuộc nghiệp vụ**: [TC-073-001](flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).

**Phụ thuộc thực thi**: [TC-E06-001](SCENARIOS.md#tc-e06-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CRM, FX-WORK, FX-OUTBOX.

**Isolation**: `runId/workerId/E06/attempt`.

**Bước**:

1. Lưu rule LEAD_CREATED dùng template; tạo lead mới cùng org
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Audit event nguồn và run QUEUED hợp lệ
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: leadId, runId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e06-003"></a>

### TC-E06-003: Chạy business-event job

**Phụ thuộc nghiệp vụ**: [TC-075-001](flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).

**Phụ thuộc thực thi**: [TC-E06-002](SCENARIOS.md#tc-e06-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CRM, FX-WORK, FX-OUTBOX.

**Isolation**: `runId/workerId/E06/attempt`.

**Bước**:

1. Claim/process event; sau đó replay event một lần
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Run APPLIED; không tạo task lặp
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: taskId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e06-004"></a>

### TC-E06-004: Kiểm tra nguồn task

**Phụ thuộc nghiệp vụ**: [TC-073-001](flows/TD-073-su-kien-crm-ban-hang-tao-cong-viec-tu-mau.md#tc-073-001).

**Phụ thuộc thực thi**: [TC-E06-003](SCENARIOS.md#tc-e06-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CRM, FX-WORK, FX-OUTBOX.

**Isolation**: `runId/workerId/E06/attempt`.

**Bước**:

1. Đọc taskSources bằng actor có/không quyền nguồn
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Nguồn đúng lead; actor thiếu quyền không thấy PII nguồn
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e06-005"></a>

### TC-E06-005: Hộp thư người nhận

**Phụ thuộc nghiệp vụ**: [TC-066-001](flows/TD-066-viec-cua-toi-lich-dashboard-inbox-da-workspace.md#tc-066-001).

**Phụ thuộc thực thi**: [TC-E06-004](SCENARIOS.md#tc-e06-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CRM, FX-WORK, FX-OUTBOX.

**Isolation**: `runId/workerId/E06/attempt`.

**Bước**:

1. Mở My Work/inbox theo workspace của task
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Thấy task/thông báo theo ACL và link đúng context
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e07"></a>

## E07: PO → nhận lô → xuất FEFO → kiểm kê → đối soát

```mermaid
flowchart LR
  TC_E07_001["TC-E07-001"]
  TC_E07_002["TC-E07-002"]
  TC_E07_001 --> TC_E07_002
  TC_E07_003["TC-E07-003"]
  TC_E07_002 --> TC_E07_003
  TC_E07_004["TC-E07-004"]
  TC_E07_003 --> TC_E07_004
  TC_E07_005["TC-E07-005"]
  TC_E07_004 --> TC_E07_005
  TC_E07_006["TC-E07-006"]
  TC_E07_005 --> TC_E07_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E07-001](SCENARIOS.md#tc-e07-001) | FLOW-017 | [TC-017-001](flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001) | Không ([]) |
| [TC-E07-002](SCENARIOS.md#tc-e07-002) | FLOW-020 | [TC-020-001](flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001) | [TC-E07-001](SCENARIOS.md#tc-e07-001) |
| [TC-E07-003](SCENARIOS.md#tc-e07-003) | FLOW-021 | [TC-021-001](flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | [TC-E07-002](SCENARIOS.md#tc-e07-002) |
| [TC-E07-004](SCENARIOS.md#tc-e07-004) | FLOW-021 | [TC-021-001](flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001) | [TC-E07-003](SCENARIOS.md#tc-e07-003) |
| [TC-E07-005](SCENARIOS.md#tc-e07-005) | FLOW-022 | [TC-022-001](flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | [TC-E07-004](SCENARIOS.md#tc-e07-004) |
| [TC-E07-006](SCENARIOS.md#tc-e07-006) | FLOW-022 | [TC-022-001](flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001) | [TC-E07-005](SCENARIOS.md#tc-e07-005) |

<a id="tc-e07-001"></a>

### TC-E07-001: Khai báo SKU riêng

**Phụ thuộc nghiệp vụ**: [TC-017-001](flows/TD-017-quan-ly-danh-muc-san-pham-ban-le.md#tc-017-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-STOCK.

**Isolation**: `runId/workerId/E07/attempt`.

**Bước**:

1. Tạo SKU và branch của scenario, tồn đầu0
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Sản phẩm đúng org/branch, chưa có movement
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: productId, branchId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e07-002"></a>

### TC-E07-002: Lập PO

**Phụ thuộc nghiệp vụ**: [TC-020-001](flows/TD-020-quan-ly-nha-cung-cap-don-dat-mua-hang.md#tc-020-001).

**Phụ thuộc thực thi**: [TC-E07-001](SCENARIOS.md#tc-e07-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-STOCK.

**Isolation**: `runId/workerId/E07/attempt`.

**Bước**:

1. Tạo PO10 đơn vị SKU với supplier của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Đúng supplier/items/quantity, chưa tăng tồn
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: purchaseOrderId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e07-003"></a>

### TC-E07-003: Nhận hai lô

**Phụ thuộc nghiệp vụ**: [TC-021-001](flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).

**Phụ thuộc thực thi**: [TC-E07-002](SCENARIOS.md#tc-e07-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-STOCK.

**Isolation**: `runId/workerId/E07/attempt`.

**Bước**:

1. Receive4 đơn vị lô A hạn sớm và6 lô B hạn muộn; mỗi operation key riêng
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Tồn10, lô4+6 và hai chứng từ nhập; PO đã nhận10
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: batchAId, batchBId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e07-004"></a>

### TC-E07-004: Xuất theo hạn dùng

**Phụ thuộc nghiệp vụ**: [TC-021-001](flows/TD-021-nhap-kho-theo-lo-hsd-xuat-dieu-chinh-canh-bao-ton-kho.md#tc-021-001).

**Phụ thuộc thực thi**: [TC-E07-003](SCENARIOS.md#tc-e07-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-STOCK.

**Isolation**: `runId/workerId/E07/attempt`.

**Bước**:

1. Outbound5 đơn vị, rồi replay cùng key/payload
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- A còn0, B còn5; một hiệu ứng xuất5
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: outboundMovementId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e07-005"></a>

### TC-E07-005: Chốt kiểm kê thiếu

**Phụ thuộc nghiệp vụ**: [TC-022-001](flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).

**Phụ thuộc thực thi**: [TC-E07-004](SCENARIOS.md#tc-e07-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-STOCK.

**Isolation**: `runId/workerId/E07/attempt`.

**Bước**:

1. Tạo phiếu snapshot5; đếm4 rồi confirm với key đúng
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Một điều chỉnh -1, tồn4; phiếu CONFIRMED
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: stocktakeId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e07-006"></a>

### TC-E07-006: Đối soát sau toàn chuỗi

**Phụ thuộc nghiệp vụ**: [TC-022-001](flows/TD-022-kiem-ke-kho-doi-soat-sai-lech-ton-kho.md#tc-022-001).

**Phụ thuộc thực thi**: [TC-E07-005](SCENARIOS.md#tc-e07-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-STOCK.

**Isolation**: `runId/workerId/E07/attempt`.

**Bước**:

1. Reconcile; so tổng batch với movement và summary của SKU
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Tổng cuối4, không sai lệch; replay confirm không thêm adjustment
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e08"></a>

## E08: DNS email → audience → gửi → unsubscribe → gửi lần sau

```mermaid
flowchart LR
  TC_E08_001["TC-E08-001"]
  TC_E08_002["TC-E08-002"]
  TC_E08_001 --> TC_E08_002
  TC_E08_003["TC-E08-003"]
  TC_E08_002 --> TC_E08_003
  TC_E08_004["TC-E08-004"]
  TC_E08_003 --> TC_E08_004
  TC_E08_005["TC-E08-005"]
  TC_E08_004 --> TC_E08_005
  TC_E08_006["TC-E08-006"]
  TC_E08_005 --> TC_E08_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E08-001](SCENARIOS.md#tc-e08-001) | FLOW-016 | [TC-016-001](flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | Không ([]) |
| [TC-E08-002](SCENARIOS.md#tc-e08-002) | FLOW-016 | [TC-016-001](flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001) | [TC-E08-001](SCENARIOS.md#tc-e08-001) |
| [TC-E08-003](SCENARIOS.md#tc-e08-003) | FLOW-044 | [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | [TC-E08-002](SCENARIOS.md#tc-e08-002) |
| [TC-E08-004](SCENARIOS.md#tc-e08-004) | FLOW-044 | [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | [TC-E08-003](SCENARIOS.md#tc-e08-003) |
| [TC-E08-005](SCENARIOS.md#tc-e08-005) | FLOW-044 | [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | [TC-E08-004](SCENARIOS.md#tc-e08-004) |
| [TC-E08-006](SCENARIOS.md#tc-e08-006) | FLOW-044 | [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001) | [TC-E08-005](SCENARIOS.md#tc-e08-005) |

<a id="tc-e08-001"></a>

### TC-E08-001: Tạo sender domain

**Phụ thuộc nghiệp vụ**: [TC-016-001](flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-EMAIL, FX-BROWSER.

**Isolation**: `runId/workerId/E08/attempt`.

**Bước**:

1. Thêm domain test vào DNS/provider stub của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Domain chưa verified; có DNS records riêng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: domainId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e08-002"></a>

### TC-E08-002: Xác minh domain

**Phụ thuộc nghiệp vụ**: [TC-016-001](flows/TD-016-cau-hinh-ten-mien-gui-email-webhook-chuyen-phat.md#tc-016-001).

**Phụ thuộc thực thi**: [TC-E08-001](SCENARIOS.md#tc-e08-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-EMAIL, FX-BROWSER.

**Isolation**: `runId/workerId/E08/attempt`.

**Bước**:

1. Cho DNS stub trả đủ records rồi check/verify
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Domain verified theo source; không tự verify bằng field client
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: verifiedDomainId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e08-003"></a>

### TC-E08-003: Tạo danh bạ và chiến dịch

**Phụ thuộc nghiệp vụ**: [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).

**Phụ thuộc thực thi**: [TC-E08-002](SCENARIOS.md#tc-e08-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-EMAIL, FX-BROWSER.

**Isolation**: `runId/workerId/E08/attempt`.

**Bước**:

1. Tạo contact A/B hợp lệ, C suppressed; lưu template/campaign
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Audience preview có A/B, loại C; count2
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: campaignId, contactAId, contactBId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e08-004"></a>

### TC-E08-004: Gửi qua mail sink

**Phụ thuộc nghiệp vụ**: [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).

**Phụ thuộc thực thi**: [TC-E08-003](SCENARIOS.md#tc-e08-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-EMAIL, FX-BROWSER.

**Isolation**: `runId/workerId/E08/attempt`.

**Bước**:

1. Send campaign và đợi recipient jobs terminal
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Hai thư cho A/B, không C; recipient trạng thái khớp sink
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: recipientAId, recipientBId, unsubscribeLinkB.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e08-005"></a>

### TC-E08-005: Người B hủy đăng ký

**Phụ thuộc nghiệp vụ**: [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).

**Phụ thuộc thực thi**: [TC-E08-004](SCENARIOS.md#tc-e08-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-EMAIL, FX-BROWSER.

**Isolation**: `runId/workerId/E08/attempt`.

**Bước**:

1. Mở unsubscribeLinkB của thư vừa nhận trong public browser
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Suppression B được lưu; không lộ dữ liệu ngoài recipient
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: suppressionBId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e08-006"></a>

### TC-E08-006: Tạo và gửi campaign thứ hai

**Phụ thuộc nghiệp vụ**: [TC-044-001](flows/TD-044-quan-ly-danh-ba-phan-khuc-mau-thu-chien-dich-email-marketing.md#tc-044-001).

**Phụ thuộc thực thi**: [TC-E08-005](SCENARIOS.md#tc-e08-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-EMAIL, FX-BROWSER.

**Isolation**: `runId/workerId/E08/attempt`.

**Bước**:

1. Dùng cùng list, tạo draft mới và gửi bằng domain vừa verified
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Chỉ A nhận thêm một thư; B/C không nhận; counts phân biệt từng campaign
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e09"></a>

## E09: Eligibility messaging → quiet hours → opt-out → dispatch

```mermaid
flowchart LR
  TC_E09_001["TC-E09-001"]
  TC_E09_002["TC-E09-002"]
  TC_E09_001 --> TC_E09_002
  TC_E09_003["TC-E09-003"]
  TC_E09_002 --> TC_E09_003
  TC_E09_004["TC-E09-004"]
  TC_E09_003 --> TC_E09_004
  TC_E09_005["TC-E09-005"]
  TC_E09_004 --> TC_E09_005
  TC_E09_006["TC-E09-006"]
  TC_E09_005 --> TC_E09_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E09-001](SCENARIOS.md#tc-e09-001) | FLOW-015 | [TC-015-001](flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | Không ([]) |
| [TC-E09-002](SCENARIOS.md#tc-e09-002) | FLOW-046 | [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | [TC-E09-001](SCENARIOS.md#tc-e09-001) |
| [TC-E09-003](SCENARIOS.md#tc-e09-003) | FLOW-046 | [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | [TC-E09-002](SCENARIOS.md#tc-e09-002) |
| [TC-E09-004](SCENARIOS.md#tc-e09-004) | FLOW-046 | [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | [TC-E09-003](SCENARIOS.md#tc-e09-003) |
| [TC-E09-005](SCENARIOS.md#tc-e09-005) | FLOW-015 | [TC-015-001](flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001) | [TC-E09-004](SCENARIOS.md#tc-e09-004) |
| [TC-E09-006](SCENARIOS.md#tc-e09-006) | FLOW-046 | [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001) | [TC-E09-005](SCENARIOS.md#tc-e09-005) |

<a id="tc-e09-001"></a>

### TC-E09-001: Thiết lập policy và kênh

**Phụ thuộc nghiệp vụ**: [TC-015-001](flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-MESSAGING.

**Isolation**: `runId/workerId/E09/attempt`.

**Bước**:

1. Dùng connection test, đặt quiet22:00–08:00 Việt Nam và giới hạn còn đủ
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Policy/kênh đúng tenant; provider stub chưa có send
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: connectionId, policyVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e09-002"></a>

### TC-E09-002: Preview hai người nhận

**Phụ thuộc nghiệp vụ**: [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).

**Phụ thuộc thực thi**: [TC-E09-001](SCENARIOS.md#tc-e09-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-MESSAGING.

**Isolation**: `runId/workerId/E09/attempt`.

**Bước**:

1. Tạo hai identity A/B đang FOLLOWING, đủ window/template theo mode; preview eligibility
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Cả hai đủ điều kiện ở21:59; lưu reason/mode
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: campaignId, identityAId, identityBId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e09-003"></a>

### TC-E09-003: Hẹn gửi trong giờ yên

**Phụ thuộc nghiệp vụ**: [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).

**Phụ thuộc thực thi**: [TC-E09-002](SCENARIOS.md#tc-e09-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-MESSAGING.

**Isolation**: `runId/workerId/E09/attempt`.

**Bước**:

1. Schedule campaign tại22:00 local, tick worker đến giờ
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Job được ghi; không gửi provider trong quiet window
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: dispatchJobId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e09-004"></a>

### TC-E09-004: Kiểm tra defer qua nửa đêm

**Phụ thuộc nghiệp vụ**: [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).

**Phụ thuộc thực thi**: [TC-E09-003](SCENARIOS.md#tc-e09-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-MESSAGING.

**Isolation**: `runId/workerId/E09/attempt`.

**Bước**:

1. Tick23:59 rồi07:59 ngày kế; đọc trạng thái recipient
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Không send trước08:00; defer/nextEligibleAt theo policy, không báo SENT
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: deferredRunId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e09-005"></a>

### TC-E09-005: B từ chối trước giờ gửi

**Phụ thuộc nghiệp vụ**: [TC-015-001](flows/TD-015-ket-noi-zalo-official-account-chinh-sach-nhan-tin.md#tc-015-001).

**Phụ thuộc thực thi**: [TC-E09-004](SCENARIOS.md#tc-e09-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-MESSAGING.

**Isolation**: `runId/workerId/E09/attempt`.

**Bước**:

1. Nhận inbound STOP có chữ ký hợp lệ cho B trước08:00
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Opt-out B có hiệu lực trong dữ liệu nguồn
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: optOutIdentityBId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e09-006"></a>

### TC-E09-006: Dispatch sau quiet hours

**Phụ thuộc nghiệp vụ**: [TC-046-001](flows/TD-046-chien-dich-tin-nhan-zalo-zns-zbs-messaging-broadcast-da-kenh.md#tc-046-001).

**Phụ thuộc thực thi**: [TC-E09-005](SCENARIOS.md#tc-e09-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-MESSAGING.

**Isolation**: `runId/workerId/E09/attempt`.

**Bước**:

1. Tick08:00; process job, replay cùng job một lần
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Chỉ A được gửi một hiệu ứng; B bị loại do opt-out mới; counts không nhân đôi
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e10"></a>

## E10: KB → bot → tin nhắn → takeover → hồ sơ CRM

```mermaid
flowchart LR
  TC_E10_001["TC-E10-001"]
  TC_E10_002["TC-E10-002"]
  TC_E10_001 --> TC_E10_002
  TC_E10_003["TC-E10-003"]
  TC_E10_002 --> TC_E10_003
  TC_E10_004["TC-E10-004"]
  TC_E10_003 --> TC_E10_004
  TC_E10_005["TC-E10-005"]
  TC_E10_004 --> TC_E10_005
  TC_E10_006["TC-E10-006"]
  TC_E10_005 --> TC_E10_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E10-001](SCENARIOS.md#tc-e10-001) | FLOW-047 | [TC-047-001](flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | Không ([]) |
| [TC-E10-002](SCENARIOS.md#tc-e10-002) | FLOW-047 | [TC-047-001](flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001) | [TC-E10-001](SCENARIOS.md#tc-e10-001) |
| [TC-E10-003](SCENARIOS.md#tc-e10-003) | FLOW-048 | [TC-048-001](flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001) | [TC-E10-002](SCENARIOS.md#tc-e10-002) |
| [TC-E10-004](SCENARIOS.md#tc-e10-004) | FLOW-049 | [TC-049-001](flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | [TC-E10-003](SCENARIOS.md#tc-e10-003) |
| [TC-E10-005](SCENARIOS.md#tc-e10-005) | FLOW-049 | [TC-049-001](flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001) | [TC-E10-004](SCENARIOS.md#tc-e10-004) |
| [TC-E10-006](SCENARIOS.md#tc-e10-006) | FLOW-028 | [TC-028-001](flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001) | [TC-E10-005](SCENARIOS.md#tc-e10-005) |

<a id="tc-e10-001"></a>

### TC-E10-001: Nạp tài liệu chuẩn

**Phụ thuộc nghiệp vụ**: [TC-047-001](flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-CHAT, FX-BROWSER.

**Isolation**: `runId/workerId/E10/attempt`.

**Bước**:

1. Tạo KB và import text có giá dịch vụ123000 cùng mã tài liệu duy nhất
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Document/source/chunk gắn đúng KB, job ingest terminal
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: kbId, documentId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e10-002"></a>

### TC-E10-002: Kiểm tra truy xuất

**Phụ thuộc nghiệp vụ**: [TC-047-001](flows/TD-047-xay-dung-co-so-tri-thuc-doanh-nghiep-rag.md#tc-047-001).

**Phụ thuộc thực thi**: [TC-E10-001](SCENARIOS.md#tc-e10-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CHAT, FX-BROWSER.

**Isolation**: `runId/workerId/E10/attempt`.

**Bước**:

1. Search câu hỏi có ground truth của tài liệu vừa nạp
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Kết quả có chunk đúng source, không dữ liệu KB khác
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: groundingChunkId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e10-003"></a>

### TC-E10-003: Gắn bot và kênh website

**Phụ thuộc nghiệp vụ**: [TC-048-001](flows/TD-048-cau-hinh-chatbot-cskh-da-kenh-tich-hop-fanpage-zalo-oa-website.md#tc-048-001).

**Phụ thuộc thực thi**: [TC-E10-002](SCENARIOS.md#tc-e10-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CHAT, FX-BROWSER.

**Isolation**: `runId/workerId/E10/attempt`.

**Bước**:

1. Tạo bot dùng KB vừa tạo, embed origin test trong allowlist
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Config đúng bot/KB/origin, không lộ secret
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: botId, widgetConfig.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e10-004"></a>

### TC-E10-004: Khách hỏi và để số điện thoại

**Phụ thuộc nghiệp vụ**: [TC-049-001](flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).

**Phụ thuộc thực thi**: [TC-E10-003](SCENARIOS.md#tc-e10-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CHAT, FX-BROWSER.

**Isolation**: `runId/workerId/E10/attempt`.

**Bước**:

1. Gửi tin qua public widget; provider stub trả đáp án grounded và thông tin lead
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Conversation/messages được lưu, lead đúng nguồn/tenant
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: conversationId, chatbotLeadId, customerId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e10-005"></a>

### TC-E10-005: Bàn giao cho nhân viên

**Phụ thuộc nghiệp vụ**: [TC-049-001](flows/TD-049-van-hanh-hop-thu-hop-nhat-tu-dong-tra-loi-rag-ban-giao-tu-van-.md#tc-049-001).

**Phụ thuộc thực thi**: [TC-E10-004](SCENARIOS.md#tc-e10-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CHAT, FX-BROWSER.

**Isolation**: `runId/workerId/E10/attempt`.

**Bước**:

1. Giữ một AI response bằng barrier; takeover HUMAN; nhân viên reply; thả response AI cũ
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Không gửi chồng AI sau takeover; lịch sử có reply đúng nhân viên
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: humanMessageId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e10-006"></a>

### TC-E10-006: Mở hồ sơ liên quan

**Phụ thuộc nghiệp vụ**: [TC-028-001](flows/TD-028-tiep-nhan-lead-khu-trung-lap-hop-nhat-dinh-danh-khach-hang-360.md#tc-028-001).

**Phụ thuộc thực thi**: [TC-E10-005](SCENARIOS.md#tc-e10-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-CHAT, FX-BROWSER.

**Isolation**: `runId/workerId/E10/attempt`.

**Bước**:

1. Tra khách/lead từ linkage thực của chatbot, mở360 nếu customerId đã được tạo
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Tin/lead/customer nối theo cơ chế source hiện có; không tạo customer thứ hai để làm chuỗi xanh; thiếu linkage là finding
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e11"></a>

## E11: Nhân sự → phân ca → QR → công → khóa kỳ

```mermaid
flowchart LR
  TC_E11_001["TC-E11-001"]
  TC_E11_002["TC-E11-002"]
  TC_E11_001 --> TC_E11_002
  TC_E11_003["TC-E11-003"]
  TC_E11_002 --> TC_E11_003
  TC_E11_004["TC-E11-004"]
  TC_E11_003 --> TC_E11_004
  TC_E11_005["TC-E11-005"]
  TC_E11_004 --> TC_E11_005
  TC_E11_006["TC-E11-006"]
  TC_E11_005 --> TC_E11_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E11-001](SCENARIOS.md#tc-e11-001) | FLOW-054 | [TC-054-001](flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001) | Không ([]) |
| [TC-E11-002](SCENARIOS.md#tc-e11-002) | FLOW-055 | [TC-055-001](flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001) | [TC-E11-001](SCENARIOS.md#tc-e11-001) |
| [TC-E11-003](SCENARIOS.md#tc-e11-003) | FLOW-056 | [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | [TC-E11-002](SCENARIOS.md#tc-e11-002) |
| [TC-E11-004](SCENARIOS.md#tc-e11-004) | FLOW-056 | [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | [TC-E11-003](SCENARIOS.md#tc-e11-003) |
| [TC-E11-005](SCENARIOS.md#tc-e11-005) | FLOW-056 | [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | [TC-E11-004](SCENARIOS.md#tc-e11-004) |
| [TC-E11-006](SCENARIOS.md#tc-e11-006) | FLOW-056 | [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001) | [TC-E11-005](SCENARIOS.md#tc-e11-005) |

<a id="tc-e11-001"></a>

### TC-E11-001: Tạo nhân sự và tài khoản

**Phụ thuộc nghiệp vụ**: [TC-054-001](flows/TD-054-quan-ly-nhan-su-phong-ban-hop-dong-ho-so-cap-tai-khoan-he-thon.md#tc-054-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-HRM, FX-BROWSER.

**Isolation**: `runId/workerId/E11/attempt`.

**Bước**:

1. HR tạo employee/email test tại branch của scenario, cấp account theo contract
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Employee/User liên kết đúng, không lộ mật khẩu
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: employeeId, employeeUserId, branchId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e11-002"></a>

### TC-E11-002: Tạo và gán ca

**Phụ thuộc nghiệp vụ**: [TC-055-001](flows/TD-055-chinh-sach-ca-lam-viec-lich-phan-ca.md#tc-055-001).

**Phụ thuộc thực thi**: [TC-E11-001](SCENARIOS.md#tc-e11-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-HRM, FX-BROWSER.

**Isolation**: `runId/workerId/E11/attempt`.

**Bước**:

1. Tạo policy08:00–17:00 nghỉ60 phút; assign ngày D cho employee
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Assignment và policyVersion đúng ngày/branch
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: policyId, shiftAssignmentId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e11-003"></a>

### TC-E11-003: Sinh QR tại quầy

**Phụ thuộc nghiệp vụ**: [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).

**Phụ thuộc thực thi**: [TC-E11-002](SCENARIOS.md#tc-e11-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-HRM, FX-BROWSER.

**Isolation**: `runId/workerId/E11/attempt`.

**Bước**:

1. Actor được phép tạo QR còn hạn tại branch, GPS test trong bán kính
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- QR token gắn đúng branch, hạn hợp lệ
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: qrToken.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e11-004"></a>

### TC-E11-004: Chấm vào và ra

**Phụ thuộc nghiệp vụ**: [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).

**Phụ thuộc thực thi**: [TC-E11-003](SCENARIOS.md#tc-e11-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-HRM, FX-BROWSER.

**Isolation**: `runId/workerId/E11/attempt`.

**Bước**:

1. Punch08:00 và17:00; dùng QR mới nếu token trước hết hạn
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Ngày công có raw span540 phút, nghỉ60 theo policy; phút làm480 khi đủ điều kiện chính sách
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: attendanceDayId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e11-005"></a>

### TC-E11-005: HR kiểm tra và điều chỉnh

**Phụ thuộc nghiệp vụ**: [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).

**Phụ thuộc thực thi**: [TC-E11-004](SCENARIOS.md#tc-e11-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-HRM, FX-BROWSER.

**Isolation**: `runId/workerId/E11/attempt`.

**Bước**:

1. Đọc ngày công, tạo correction hợp lệ có reason khi cần; đối chiếu export
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Dữ liệu/export đúng actor và policyVersion; có audit correction
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: timesheetPeriodId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e11-006"></a>

### TC-E11-006: Khóa kỳ và thử sửa từ form cũ

**Phụ thuộc nghiệp vụ**: [TC-056-001](flows/TD-056-cham-cong-qr-dong-quan-ly-nghi-phep-tang-ca-chot-bang-cong-tha.md#tc-056-001).

**Phụ thuộc thực thi**: [TC-E11-005](SCENARIOS.md#tc-e11-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-HRM, FX-BROWSER.

**Isolation**: `runId/workerId/E11/attempt`.

**Bước**:

1. Lock period rồi gửi correction của snapshot trước lock
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Correction bị chặn, dữ liệu công không đổi; không tự unlock hoặc tạo Expense lương
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e12"></a>

## E12: Referral → mua gói → commission → hold → payout

```mermaid
flowchart LR
  TC_E12_001["TC-E12-001"]
  TC_E12_002["TC-E12-002"]
  TC_E12_001 --> TC_E12_002
  TC_E12_003["TC-E12-003"]
  TC_E12_002 --> TC_E12_003
  TC_E12_004["TC-E12-004"]
  TC_E12_003 --> TC_E12_004
  TC_E12_005["TC-E12-005"]
  TC_E12_004 --> TC_E12_005
  TC_E12_006["TC-E12-006"]
  TC_E12_005 --> TC_E12_006
  TC_E12_007["TC-E12-007"]
  TC_E12_006 --> TC_E12_007
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E12-001](SCENARIOS.md#tc-e12-001) | FLOW-051 | [TC-051-001](flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001) | Không ([]) |
| [TC-E12-002](SCENARIOS.md#tc-e12-002) | FLOW-003 | [TC-003-001](flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001) | [TC-E12-001](SCENARIOS.md#tc-e12-001) |
| [TC-E12-003](SCENARIOS.md#tc-e12-003) | FLOW-010 | [TC-010-001](flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001) | [TC-E12-002](SCENARIOS.md#tc-e12-002) |
| [TC-E12-004](SCENARIOS.md#tc-e12-004) | FLOW-012 | [TC-012-001](flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001) | [TC-E12-003](SCENARIOS.md#tc-e12-003) |
| [TC-E12-005](SCENARIOS.md#tc-e12-005) | FLOW-052 | [TC-052-001](flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001) | [TC-E12-004](SCENARIOS.md#tc-e12-004) |
| [TC-E12-006](SCENARIOS.md#tc-e12-006) | FLOW-053 | [TC-053-001](flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | [TC-E12-005](SCENARIOS.md#tc-e12-005) |
| [TC-E12-007](SCENARIOS.md#tc-e12-007) | FLOW-053 | [TC-053-001](flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001) | [TC-E12-006](SCENARIOS.md#tc-e12-006) |

<a id="tc-e12-001"></a>

### TC-E12-001: Lấy ref của đối tác

**Phụ thuộc nghiệp vụ**: [TC-051-001](flows/TD-051-dang-ky-doi-tac-affiliate-cau-hinh-hoa-hong-cap-link-gioi-thie.md#tc-051-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. FULL partner lấy link/ref riêng, settings rate10%, hold và minimum xác định trong DB riêng
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Ref ổn định; chỉ đọc settings của scenario
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: refCode, partnerId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e12-002"></a>

### TC-E12-002: Đăng ký từ referral

**Phụ thuộc nghiệp vụ**: [TC-003-001](flows/TD-003-dang-ky-tai-khoan-moi-xac-thuc-email-otp.md#tc-003-001).

**Phụ thuộc thực thi**: [TC-E12-001](SCENARIOS.md#tc-e12-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. User mới, IP/fingerprint không trùng partner; đăng ký OTP kèm ref
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- User verified và referral khóa đúng partner
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: referredUserId, referredOrgId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e12-003"></a>

### TC-E12-003: Mua gói đủ điều kiện

**Phụ thuộc nghiệp vụ**: [TC-010-001](flows/TD-010-kich-hoat-dung-thu-dang-ky-goi-cuoc-kiem-soat-han-ngach.md#tc-010-001).

**Phụ thuộc thực thi**: [TC-E12-002](SCENARIOS.md#tc-e12-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. User mới tạo PaymentOrder plan được tính commission, amount1000000 theo catalog test
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PENDING, chưa có commission khả dụng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: paymentOrderId, orderCode.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e12-004"></a>

### TC-E12-004: Webhook xác nhận tiền

**Phụ thuộc nghiệp vụ**: [TC-012-001](flows/TD-012-thanh-toan-vietqr-dong-tu-dong-doi-soat-webhook-sepay.md#tc-012-001).

**Phụ thuộc thực thi**: [TC-E12-003](SCENARIOS.md#tc-e12-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. Signed SePAY event đúng order/amount/account; replay cùng transaction
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- PAID một lần, subscription kích hoạt; không hai commission
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: transactionId, subscriptionId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e12-005"></a>

### TC-E12-005: Đối chiếu commission và hết hold

**Phụ thuộc nghiệp vụ**: [TC-052-001](flows/TD-052-theo-doi-click-referral-tinh-hoa-hong-kiem-duyet-gian-lan.md#tc-052-001).

**Phụ thuộc thực thi**: [TC-E12-004](SCENARIOS.md#tc-e12-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. Đọc commission100000 với rate10%; advance clock qua hold rồi chạy release job
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Một commission eligible100000 khả dụng theo policy; không nhầm doanh thu POS
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: commissionId, availableAmount.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e12-006"></a>

### TC-E12-006: Yêu cầu rút và duyệt

**Phụ thuộc nghiệp vụ**: [TC-053-001](flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).

**Phụ thuộc thực thi**: [TC-E12-005](SCENARIOS.md#tc-e12-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. Cấu hình bank test; request amount100000 với minimum<=100000; admin approve
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Payout đúng số tiền và trạng thái, không tiêu số dư hai lần
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: payoutId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e12-007"></a>

### TC-E12-007: Đánh dấu đã chi

**Phụ thuộc nghiệp vụ**: [TC-053-001](flows/TD-053-cau-hinh-tai-khoan-nhan-tien-yeu-cau-rut-chi-tra-hoa-hong.md#tc-053-001).

**Phụ thuộc thực thi**: [TC-E12-006](SCENARIOS.md#tc-e12-006).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-AFFILIATE, FX-AUTH, FX-PROVIDERS.

**Isolation**: `runId/workerId/E12/attempt`.

**Bước**:

1. Mark-paid bằng reference giả trong sandbox; replay theo state guard
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Một payout PAID, balance/pending/paid cân bằng; không chuyển tiền thật hoặc tự có Expense
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e13"></a>

## E13: AI plan → sửa → duyệt → lỗi giữa chừng → retry → phụ thuộc

```mermaid
flowchart LR
  TC_E13_001["TC-E13-001"]
  TC_E13_002["TC-E13-002"]
  TC_E13_001 --> TC_E13_002
  TC_E13_003["TC-E13-003"]
  TC_E13_002 --> TC_E13_003
  TC_E13_004["TC-E13-004"]
  TC_E13_003 --> TC_E13_004
  TC_E13_005["TC-E13-005"]
  TC_E13_004 --> TC_E13_005
  TC_E13_006["TC-E13-006"]
  TC_E13_005 --> TC_E13_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E13-001](SCENARIOS.md#tc-e13-001) | FLOW-070 | [TC-070-001](flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001) | Không ([]) |
| [TC-E13-002](SCENARIOS.md#tc-e13-002) | FLOW-071 | [TC-071-001](flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | [TC-E13-001](SCENARIOS.md#tc-e13-001) |
| [TC-E13-003](SCENARIOS.md#tc-e13-003) | FLOW-071 | [TC-071-001](flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | [TC-E13-002](SCENARIOS.md#tc-e13-002) |
| [TC-E13-004](SCENARIOS.md#tc-e13-004) | FLOW-071 | [TC-071-001](flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001) | [TC-E13-003](SCENARIOS.md#tc-e13-003) |
| [TC-E13-005](SCENARIOS.md#tc-e13-005) | FLOW-075 | [TC-075-001](flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001) | [TC-E13-004](SCENARIOS.md#tc-e13-004) |
| [TC-E13-006](SCENARIOS.md#tc-e13-006) | FLOW-067 | [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001) | [TC-E13-005](SCENARIOS.md#tc-e13-005) |

<a id="tc-e13-001"></a>

### TC-E13-001: Chuẩn bị chính sách AI

**Phụ thuộc nghiệp vụ**: [TC-070-001](flows/TD-070-ai-cong-viec-chinh-sach-ngan-sach-ban-nhap.md#tc-070-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-WORK-AI, FX-OUTBOX.

**Isolation**: `runId/workerId/E13/attempt`.

**Bước**:

1. Owner bật policy, approve actor và ngân sách; project có cột lifecycle cần thiết
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- AI policy và feature flag đủ; chưa tạo task plan
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: projectId, aiPolicyVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e13-002"></a>

### TC-E13-002: Sinh plan ba bước

**Phụ thuộc nghiệp vụ**: [TC-071-001](flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).

**Phụ thuộc thực thi**: [TC-E13-001](SCENARIOS.md#tc-e13-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK-AI, FX-OUTBOX.

**Isolation**: `runId/workerId/E13/attempt`.

**Bước**:

1. Generate với stub trả S1,S2,S3 và dependencies S2→S1,S3→S2
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- DRAFT hợp lệ1–20 bước, chưa có task mới
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: planId, planVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e13-003"></a>

### TC-E13-003: Sửa rồi xác nhận

**Phụ thuộc nghiệp vụ**: [TC-071-001](flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).

**Phụ thuộc thực thi**: [TC-E13-002](SCENARIOS.md#tc-e13-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK-AI, FX-OUTBOX.

**Isolation**: `runId/workerId/E13/attempt`.

**Bước**:

1. Sửa title S2; confirm bằng version mới nhất
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- APPROVED/hash đúng bản sửa; WORK_PLAN job bền vững
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: approvedHash, planJobId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e13-004"></a>

### TC-E13-004: Tiêm lỗi sau task đầu

**Phụ thuộc nghiệp vụ**: [TC-071-001](flows/TD-071-ke-hoach-ai-duyet-ban-nhap-tao-nhieu-task.md#tc-071-001).

**Phụ thuộc thực thi**: [TC-E13-003](SCENARIOS.md#tc-e13-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK-AI, FX-OUTBOX.

**Isolation**: `runId/workerId/E13/attempt`.

**Bước**:

1. Process đến sau persist S1 rồi inject lỗi trước S2; giữ evidence
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Plan FAILED hoặc retry state theo handler, S1 có ID; không tuyên bố rollback cả plan
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: taskS1Id.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e13-005"></a>

### TC-E13-005: Retry job kế hoạch

**Phụ thuộc nghiệp vụ**: [TC-075-001](flows/TD-075-van-hanh-workspace-outbox-cong-tac-phuc-hoi-chu.md#tc-075-001).

**Phụ thuộc thực thi**: [TC-E13-004](SCENARIOS.md#tc-e13-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK-AI, FX-OUTBOX.

**Isolation**: `runId/workerId/E13/attempt`.

**Bước**:

1. Owner retry trạng thái cho phép có reason; handler chạy lại operation keys cũ
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Đủ đúng3 task, S1 được dùng lại; dependencies đúng, plan APPLIED
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: taskS2Id, taskS3Id.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e13-006"></a>

### TC-E13-006: Đối chiếu gate phụ thuộc

**Phụ thuộc nghiệp vụ**: [TC-067-001](flows/TD-067-vong-doi-task-tiep-nhan-vuong-mac-phu-thuoc-nghiem-thu.md#tc-067-001).

**Phụ thuộc thực thi**: [TC-E13-005](SCENARIOS.md#tc-e13-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORK-AI, FX-OUTBOX.

**Isolation**: `runId/workerId/E13/attempt`.

**Bước**:

1. S1 chưa DONE, thử đưa S2 IN_PROGRESS bằng actor có quyền; sau đó hoàn tất S1 qua lifecycle hợp lệ và thử lại
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Lần đầu bị gate; khi S1 DONE thì S2 có thể tiến nếu mọi điều kiện khác đủ; version/history đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e14"></a>

## E14: Template bulk → builder → preview → live → unpublish

```mermaid
flowchart LR
  TC_E14_001["TC-E14-001"]
  TC_E14_002["TC-E14-002"]
  TC_E14_001 --> TC_E14_002
  TC_E14_003["TC-E14-003"]
  TC_E14_002 --> TC_E14_003
  TC_E14_004["TC-E14-004"]
  TC_E14_003 --> TC_E14_004
  TC_E14_005["TC-E14-005"]
  TC_E14_004 --> TC_E14_005
  TC_E14_006["TC-E14-006"]
  TC_E14_005 --> TC_E14_006
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E14-001](SCENARIOS.md#tc-e14-001) | FLOW-023 | [TC-023-001](flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | Không ([]) |
| [TC-E14-002](SCENARIOS.md#tc-e14-002) | FLOW-023 | [TC-023-001](flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001) | [TC-E14-001](SCENARIOS.md#tc-e14-001) |
| [TC-E14-003](SCENARIOS.md#tc-e14-003) | FLOW-024 | [TC-024-001](flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001) | [TC-E14-002](SCENARIOS.md#tc-e14-002) |
| [TC-E14-004](SCENARIOS.md#tc-e14-004) | FLOW-026 | [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | [TC-E14-003](SCENARIOS.md#tc-e14-003) |
| [TC-E14-005](SCENARIOS.md#tc-e14-005) | FLOW-026 | [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | [TC-E14-004](SCENARIOS.md#tc-e14-004) |
| [TC-E14-006](SCENARIOS.md#tc-e14-006) | FLOW-026 | [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001) | [TC-E14-005](SCENARIOS.md#tc-e14-005) |

<a id="tc-e14-001"></a>

### TC-E14-001: Import bộ mẫu có folder và ZIP trùng

**Phụ thuộc nghiệp vụ**: [TC-023-001](flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-LP, FX-BROWSER, FX-PROVIDERS.

**Isolation**: `runId/workerId/E14/attempt`.

**Bước**:

1. SUPER_ADMIN import collection của scenario, publish template hợp lệ sau import
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Một logical template/slug, version/asset chuẩn
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: templateSlug.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e14-002"></a>

### TC-E14-002: Tạo LP từ mẫu vừa nhập

**Phụ thuộc nghiệp vụ**: [TC-023-001](flows/TD-023-khoi-tao-landing-page-template-packs-ai-generator-crawl-url-pa.md#tc-023-001).

**Phụ thuộc thực thi**: [TC-E14-001](SCENARIOS.md#tc-e14-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-BROWSER, FX-PROVIDERS.

**Isolation**: `runId/workerId/E14/attempt`.

**Bước**:

1. Owner có quota tạo LP bằng templateSlug vừa publish
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Draft giữ spec/màu/asset theo mẫu, không sửa mẫu hệ thống
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: pageId, slug.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e14-003"></a>

### TC-E14-003: Chỉnh và autosave

**Phụ thuộc nghiệp vụ**: [TC-024-001](flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md#tc-024-001).

**Phụ thuộc thực thi**: [TC-E14-002](SCENARIOS.md#tc-e14-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-BROWSER, FX-PROVIDERS.

**Isolation**: `runId/workerId/E14/attempt`.

**Bước**:

1. Sửa headline/form; đợi ack revision; reload builder
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Draft revision giữ đúng thay đổi, không mất themeTokens
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: draftRevision.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e14-004"></a>

### TC-E14-004: Preview có token riêng

**Phụ thuộc nghiệp vụ**: [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).

**Phụ thuộc thực thi**: [TC-E14-003](SCENARIOS.md#tc-e14-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-BROWSER, FX-PROVIDERS.

**Isolation**: `runId/workerId/E14/attempt`.

**Bước**:

1. Tạo preview token; mở ở public context; so headline/form
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Chỉ preview hợp lệ thấy draft; chưa có live page
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: previewToken.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e14-005"></a>

### TC-E14-005: Publish revision đã ack

**Phụ thuộc nghiệp vụ**: [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).

**Phụ thuộc thực thi**: [TC-E14-004](SCENARIOS.md#tc-e14-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-BROWSER, FX-PROVIDERS.

**Isolation**: `runId/workerId/E14/attempt`.

**Bước**:

1. Publish rồi đọc public host/path qua cache; đổi draft tiếp mà chưa publish
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Live đúng revision đã publish; draft mới không tự ra live
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: publishedVersion.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e14-006"></a>

### TC-E14-006: Thu hồi preview và gỡ xuất bản

**Phụ thuộc nghiệp vụ**: [TC-026-001](flows/TD-026-xuat-ban-landing-page-subdomain-nen-tang-ten-mien-rieng-ssl-pu.md#tc-026-001).

**Phụ thuộc thực thi**: [TC-E14-005](SCENARIOS.md#tc-e14-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-LP, FX-BROWSER, FX-PROVIDERS.

**Isolation**: `runId/workerId/E14/attempt`.

**Bước**:

1. Revoke token, unpublish rồi kiểm tra cả preview/live/cache
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Token cũ không đọc draft, public không còn nội dung live theo contract; template nguồn vẫn nguyên
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e15"></a>

## E15: SEO cấu hình → viết → tối ưu → WordPress → snapshot → restore

```mermaid
flowchart LR
  TC_E15_001["TC-E15-001"]
  TC_E15_002["TC-E15-002"]
  TC_E15_001 --> TC_E15_002
  TC_E15_003["TC-E15-003"]
  TC_E15_002 --> TC_E15_003
  TC_E15_004["TC-E15-004"]
  TC_E15_003 --> TC_E15_004
  TC_E15_005["TC-E15-005"]
  TC_E15_004 --> TC_E15_005
  TC_E15_006["TC-E15-006"]
  TC_E15_005 --> TC_E15_006
  TC_E15_007["TC-E15-007"]
  TC_E15_006 --> TC_E15_007
  TC_E15_008["TC-E15-008"]
  TC_E15_007 --> TC_E15_008
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E15-001](SCENARIOS.md#tc-e15-001) | FLOW-078 | [TC-078-001](flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001) | Không ([]) |
| [TC-E15-002](SCENARIOS.md#tc-e15-002) | FLOW-079 | [TC-079-001](flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | [TC-E15-001](SCENARIOS.md#tc-e15-001) |
| [TC-E15-003](SCENARIOS.md#tc-e15-003) | FLOW-084 | [TC-084-001](flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001) | [TC-E15-002](SCENARIOS.md#tc-e15-002) |
| [TC-E15-004](SCENARIOS.md#tc-e15-004) | FLOW-080 | [TC-080-001](flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001) | [TC-E15-003](SCENARIOS.md#tc-e15-003) |
| [TC-E15-005](SCENARIOS.md#tc-e15-005) | FLOW-081 | [TC-081-001](flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001) | [TC-E15-004](SCENARIOS.md#tc-e15-004) |
| [TC-E15-006](SCENARIOS.md#tc-e15-006) | FLOW-079 | [TC-079-001](flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001) | [TC-E15-005](SCENARIOS.md#tc-e15-005) |
| [TC-E15-007](SCENARIOS.md#tc-e15-007) | FLOW-083 | [TC-083-001](flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | [TC-E15-006](SCENARIOS.md#tc-e15-006) |
| [TC-E15-008](SCENARIOS.md#tc-e15-008) | FLOW-083 | [TC-083-001](flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001) | [TC-E15-007](SCENARIOS.md#tc-e15-007) |

<a id="tc-e15-001"></a>

### TC-E15-001: Chuẩn bị provider SEO

**Phụ thuộc nghiệp vụ**: [TC-078-001](flows/TD-078-cau-hinh-content-seo-khoa-api-nha-cung-cap.md#tc-078-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Lưu và verify key fixture của scenario; khóa priority/fallback
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- KeyMasked/config đúng và provider stub sẵn sàng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: seoKeyId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-002"></a>

### TC-E15-002: Kết nối WP sink

**Phụ thuộc nghiệp vụ**: [TC-079-001](flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).

**Phụ thuộc thực thi**: [TC-E15-001](SCENARIOS.md#tc-e15-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Thêm site WP và verify REST/HMAC fixture
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Site của actor, danh mục đúng, không leak credential
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: publishingSiteId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-003"></a>

### TC-E15-003: Chuẩn bị knowledge và skill

**Phụ thuộc nghiệp vụ**: [TC-084-001](flows/TD-084-content-seo-knowledge-topical-map-writing-skill.md#tc-084-001).

**Phụ thuộc thực thi**: [TC-E15-002](SCENARIOS.md#tc-e15-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Tạo KB/doc, skill và map chứa keyword bình giữ nhiệt
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Nguồn đúng owner; context có fact QA xác định
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: seoKbId, skillId, topicalMapId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-004"></a>

### TC-E15-004: Viết và lưu bài đơn

**Phụ thuộc nghiệp vụ**: [TC-080-001](flows/TD-080-content-seo-viet-bai-don-job-luu-du-an.md#tc-080-001).

**Phụ thuộc thực thi**: [TC-E15-003](SCENARIOS.md#tc-e15-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Generate dùng các ID trên; poll tới terminal; lưu project
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Nội dung đúng fixture, project ready của actor
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: projectId, generationJobId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-005"></a>

### TC-E15-005: Chấm và sửa bài

**Phụ thuộc nghiệp vụ**: [TC-081-001](flows/TD-081-content-seo-cham-diem-sua-bai-link-anh.md#tc-081-001).

**Phụ thuộc thực thi**: [TC-E15-004](SCENARIOS.md#tc-e15-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Chấm rule, autofix fixture và chọn internal link/ảnh; lưu bản sửa
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Fact/HTML đúng expected, không tự publish
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: editedHtml.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-006"></a>

### TC-E15-006: Xuất bản có chủ đích

**Phụ thuộc nghiệp vụ**: [TC-079-001](flows/TD-079-website-da-nen-tang-wordpress-plugin-xuat-ban.md#tc-079-001).

**Phụ thuộc thực thi**: [TC-E15-005](SCENARIOS.md#tc-e15-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Publish project lên WP sink, giữ remote ID
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Đúng HTML/metadata/status, chỉ bài của scenario được ghi
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: wpPostId, wpPostUrl.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-007"></a>

### TC-E15-007: Snapshot và biên tập bài đã đăng

**Phụ thuộc nghiệp vụ**: [TC-083-001](flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).

**Phụ thuộc thực thi**: [TC-E15-006](SCENARIOS.md#tc-e15-006).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Fetch đúng wpPostId, snapshot H1; sửa thành H2
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- original H1 không đổi, updated H2 và score đúng
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: snapshotId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e15-008"></a>

### TC-E15-008: Cập nhật và phục hồi

**Phụ thuộc nghiệp vụ**: [TC-083-001](flows/TD-083-content-seo-auto-update-snapshot-khoi-phuc.md#tc-083-001).

**Phụ thuộc thực thi**: [TC-E15-007](SCENARIOS.md#tc-e15-007).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-WORDPRESS, FX-BROWSER.

**Isolation**: `runId/workerId/E15/attempt`.

**Bước**:

1. Publish H2 rồi restore original qua snapshot
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Cùng remote ID, HTML cuối H1; kiểm tra status và trường được thực sự phục hồi
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
<a id="scenario-e16"></a>

## E16: Ads nhập → media → kiểm tra → AI → kiểm tra lại → nhận nháp

```mermaid
flowchart LR
  TC_E16_001["TC-E16-001"]
  TC_E16_002["TC-E16-002"]
  TC_E16_001 --> TC_E16_002
  TC_E16_003["TC-E16-003"]
  TC_E16_002 --> TC_E16_003
  TC_E16_004["TC-E16-004"]
  TC_E16_003 --> TC_E16_004
  TC_E16_005["TC-E16-005"]
  TC_E16_004 --> TC_E16_005
  TC_E16_006["TC-E16-006"]
  TC_E16_005 --> TC_E16_006
  TC_E16_007["TC-E16-007"]
  TC_E16_006 --> TC_E16_007
  TC_E16_008["TC-E16-008"]
  TC_E16_007 --> TC_E16_008
```

| Case | Flow | Phụ thuộc nghiệp vụ | requiresPass |
| --- | --- | --- | --- |
| [TC-E16-001](SCENARIOS.md#tc-e16-001) | FLOW-085 | [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | Không ([]) |
| [TC-E16-002](SCENARIOS.md#tc-e16-002) | FLOW-085 | [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | [TC-E16-001](SCENARIOS.md#tc-e16-001) |
| [TC-E16-003](SCENARIOS.md#tc-e16-003) | FLOW-085 | [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | [TC-E16-002](SCENARIOS.md#tc-e16-002) |
| [TC-E16-004](SCENARIOS.md#tc-e16-004) | FLOW-086 | [TC-086-001](flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | [TC-E16-003](SCENARIOS.md#tc-e16-003) |
| [TC-E16-005](SCENARIOS.md#tc-e16-005) | FLOW-086 | [TC-086-001](flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | [TC-E16-004](SCENARIOS.md#tc-e16-004) |
| [TC-E16-006](SCENARIOS.md#tc-e16-006) | FLOW-085 | [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001) | [TC-E16-005](SCENARIOS.md#tc-e16-005) |
| [TC-E16-007](SCENARIOS.md#tc-e16-007) | FLOW-086 | [TC-086-001](flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001) | [TC-E16-006](SCENARIOS.md#tc-e16-006) |
| [TC-E16-008](SCENARIOS.md#tc-e16-008) | FLOW-041 | [TC-041-001](flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001) | [TC-E16-007](SCENARIOS.md#tc-e16-007) |

<a id="tc-e16-001"></a>

### TC-E16-001: Nhập brief và chế độ

**Phụ thuộc nghiệp vụ**: [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).

**Phụ thuộc thực thi**: Không ([]).

**Given**: Context scenario mới và fixture baseline đã sẵn sàng.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Chọn meta_ads, copy/fact có giá299000 và text fixture risk
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Chưa có kết quả giả; input theo actor
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: studioInput.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-002"></a>

### TC-E16-002: Phân tích media của scenario

**Phụ thuộc nghiệp vụ**: [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).

**Phụ thuộc thực thi**: [TC-E16-001](SCENARIOS.md#tc-e16-001).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Upload ảnh/video fixture với consent audio xác định; poll
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- State/coverage/timestamp đúng; private media cùng owner
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: studioAssetIds.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-003"></a>

### TC-E16-003: Kiểm tra lần đầu

**Phụ thuộc nghiệp vụ**: [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).

**Phụ thuộc thực thi**: [TC-E16-002](SCENARIOS.md#tc-e16-002).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Check text và asset IDs; xem finding/evidence
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Risk và coverage độc lập, evidence đúng đoạn/mốc
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: studioCheckId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-004"></a>

### TC-E16-004: Tạo bản sửa và hook/CTA

**Phụ thuộc nghiệp vụ**: [TC-086-001](flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).

**Phụ thuộc thực thi**: [TC-E16-003](SCENARIOS.md#tc-e16-003).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Sửa finding đã chọn, sinh hook/CTA từ facts
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Đề xuất đúng scope, không bịa giá/ưu đãi
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: studioProposal.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-005"></a>

### TC-E16-005: Áp dụng bản sửa có xác nhận

**Phụ thuộc nghiệp vụ**: [TC-086-001](flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).

**Phụ thuộc thực thi**: [TC-E16-004](SCENARIOS.md#tc-e16-004).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. So sánh trước/sau, chọn áp dụng một đề xuất
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Bản gốc giữ để so; input mới làm check cũ stale
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: studioRevisedInput.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-006"></a>

### TC-E16-006: Kiểm tra lại input hiện tại

**Phụ thuộc nghiệp vụ**: [TC-085-001](flows/TD-085-content-ads-studio-kiem-tra-text-anh-video.md#tc-085-001).

**Phụ thuộc thực thi**: [TC-E16-005](SCENARIOS.md#tc-e16-005).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Check lại toàn bộ input/assets của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Hash mới khớp input, đủ coverage và không high/prohibited
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: studioRecheckedId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-007"></a>

### TC-E16-007: Chuyển bản nháp

**Phụ thuộc nghiệp vụ**: [TC-086-001](flows/TD-086-content-ads-studio-sua-ai-chuyen-doi-ban-nhap.md#tc-086-001).

**Phụ thuộc thực thi**: [TC-E16-006](SCENARIOS.md#tc-e16-006).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Handoff target ads; xác nhận review nếu còn warning
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Chỉ tạo draft ID có owner/TTL; không gửi provider Ads
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: contentAdsDraftId.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.

<a id="tc-e16-008"></a>

### TC-E16-008: Nhận nháp trong Ads

**Phụ thuộc nghiệp vụ**: [TC-041-001](flows/TD-041-quan-ly-quang-cao-ai.md#tc-041-001).

**Phụ thuộc thực thi**: [TC-E16-007](SCENARIOS.md#tc-e16-007).

**Given**: Chỉ dùng artifact trong scenario này do các requiresPass đã PASSED; không thay bằng fixture khác khi đang kiểm tra chuỗi.

**Fixture**: FX-ADS-STUDIO, FX-BROWSER.

**Isolation**: `runId/workerId/E16/attempt`.

**Bước**:

1. Mở Ads URL với contentAdsDraftId của scenario
2. Lưu artifact IDs/version cùng namespace; snapshot response/state/side effects.

**Expected**:

- Đọc đúng copy; không tự tạo/chạy campaign, browser khác không đọc được bản nháp
- Không ảnh hưởng namespace khác; thất bại chỉ block hậu duệ requiresPass của scenario.

**Artifact xuất trong scenario**: Không.

**Nếu prerequisite FAILED/BLOCKED**: BLOCKED trước khi gọi ứng dụng; rootCauses trỏ lỗi gốc. Không ghi một failure nghiệp vụ mới cho bước chưa chạy.
