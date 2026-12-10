# Mẫu ghi kết quả kiểm thử

**Trạng thái mẫu: CHƯA CHẠY.** Sao chép mẫu cho từng lượt thực thi; không điền PASSED từ kết quả validator tài liệu. Quy ước theo [EXECUTION-POLICY](./EXECUTION-POLICY.md).

## Thông tin lượt chạy

| Trường | Giá trị cần ghi |
| --- | --- |
| Run ID / người chạy / thời điểm và timezone | Chưa điền |
| Commit/build/working-tree diff | Chưa điền |
| Môi trường / API origin / DB test namespace | Chưa điền |
| Browser/OS/device/viewport, nếu có UI | Chưa điền |
| Catalog/fixture recipe version và clock | Chưa điền |
| Provider stub/sandbox và cấu hình lỗi | Chưa điền |
| Scope chọn case / lý do / impact plan | Chưa điền |

## Kết quả từng invocation

| Case / dataset / variant / attempt | Actor / prestate / fixture namespace | Bước và expected đã khóa | Actual và evidence | Kết quả thực thi | Automation | blockedBy / rootCauses / bug |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa điền | Chưa điền | Chưa điền | Chưa chạy | DESIGNED | NOT_IMPLEMENTED | Chưa điền |

Evidence gồm request/response đã che secret; snapshot trước/sau; entity IDs/version; ledger/movement counts; job/event/correlation ID; provider stub calls; screenshot/console khi có UI. Không ghi token, password, secret hoặc PII thật.

Với case có nhiều biến thể, ghi riêng từng invocation. Với chuỗi E2E, ghi artifact đầu vào/đầu ra của từng bước và requiresPass. Bước không được chạy vì prerequisite lỗi phải BLOCKED, không FAILED.

## Tổng hợp và cleanup

| Chỉ số | Số lượng |
| --- | --- |
| Selected case IDs / planned invocations | Chưa đếm, ghi riêng hai đơn vị |
| Executed = PASSED + FAILED | Chưa đếm |
| PASSED / FAILED | Chưa đếm |
| BLOCKED / SKIPPED có lý do | Chưa đếm |
| DESIGNED / WAITING / READY chưa chạy ở thời điểm chốt | Chưa đếm |
| Automation NOT_IMPLEMENTED | Chưa đếm riêng, không cộng thêm vào execution statuses |
| SETUP_ERROR / CLEANUP_ERROR | Chưa đếm, báo riêng |
| P0 selected / passed / chưa xác minh | Chưa đếm |

Đối soát planned invocations với các trạng thái thực thi loại trừ nhau ở thời điểm chốt. Automation status là chiều riêng: một case DESIGNED/NOT_IMPLEMENTED chỉ được đếm một lần trong execution totals. Không bỏ BLOCKED hoặc case chưa có adapter khỏi phạm vi báo cáo. Case ID, operation dataset, invocation và lần retry là bốn đơn vị khác nhau; phải ghi rõ đơn vị đếm. Nếu chưa đủ adapter để liệt kê invocation, ghi số case cùng khoảng phạm vi chưa xác định, không bịa denominator. Một lần retry xanh không xóa failure/evidence của attempt trước.

Ghi tài nguyên đã dọn, tài nguyên còn giữ để điều tra, namespace đã cách ly và lỗi cleanup. Kết luận ghi **đạt / chưa đạt / chưa đủ chứng cứ** cho đúng phạm vi đã chọn cùng bug còn mở; không suy kết quả một scenario cho toàn 77 Flow.
