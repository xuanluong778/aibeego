# E2E scenarios và phụ thuộc thực thi

> DESIGNED / NOT_IMPLEMENTED. Mỗi scenario có context riêng; mọi requiresPass là AND. Chuỗi chỉ minh họa các đường kinh doanh quan trọng, không thay case độc lập.

Khi một bước FAILED, các hậu duệ requiresPass BLOCKED, giữ root cause. Các scenario khác và case độc lập vẫn chạy. Retry từ đầu scenario với namespace/attempt mới; không dùng lại dữ liệu chuỗi lỗi.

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
