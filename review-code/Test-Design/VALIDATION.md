# Kết quả kiểm tra bộ test design

Mốc kiểm tra: **03/12/2026**. Kết quả dưới đây thuộc tài liệu và công cụ dependency planner, không phải kết quả thực thi web app.

## Phạm vi

| Hạng mục | Kết quả |
| --- | --- |
| Flow có test design riêng | 77/77 |
| Case nghiệp vụ độc lập | 404 |
| Case contract API tham số hóa | 75 |
| Bước E2E | 35 trong 6 scenario |
| Tổng mã test case | 514, không trùng |
| Operation API được truy vết | 934 khai báo HTTP; 994 liên kết operation–Flow vì có operation dùng chung |
| Fixture catalog | DAG hợp lệ, kiểm tra reference và thứ tự dựng |
| Phụ thuộc nghiệp vụ/thực thi/kết hợp | Không cycle, không thiếu case đích |
| Case độc lập dùng hard dependency/outputs của case khác | Không có theo validator |
| Hard dependency đi xuyên scenario | Không có theo validator |
| Liên kết file/anchor, code fence và bảng generated | Hợp lệ, đồng bộ nguồn thiết kế |

## Các lệnh đã thực hiện

```powershell
python -B review-code/Test-Design/tools/design.py build
python -B review-code/Test-Design/tools/design.py check
python -B review-code/Test-Design/tools/test_design.py
git -c core.safecrlf=false diff --check -- review-code
```

`design.py check` đạt. **15 unit checks của dependency planner đạt**, gồm tách logical/hard dependency, AND prerequisites, root-cause propagation, fixture error, graph cycle/missing reference, isolation và chọn lại regression theo source thay đổi. Kiểm tra whitespace Git không báo lỗi trên phần diff được Git theo dõi; các tài liệu mới còn có kiểm tra liên kết/cấu trúc riêng bằng generator.

## Mô phỏng lỗi đã đối chiếu

Với đầu vào `FAILED: TC-003-001, TC-E04-002` và `PASSED: TC-E04-001`:

| Case | Trạng thái mô phỏng | Root cause |
| --- | --- | --- |
| TC-003-001 | FAILED | TC-003-001 |
| TC-004-001 | READY | Không |
| TC-067-001 | READY | Không |
| TC-E04-002 | FAILED | TC-E04-002 |
| TC-E04-003 đến TC-E04-009 | BLOCKED | TC-E04-002 |
| TC-E05-001 | READY | Không |

READY không có nghĩa PASSED. PASSED duy nhất trong ví dụ là kết quả giả định do tham số mô phỏng cung cấp; không phải một bài test sản phẩm mới được chạy.

Thử impact selection với `apps/api/src/work-management/work-access.ts` chọn 114 case thuộc 15 Flow liên quan, gồm toàn bộ scenario E04 thay vì chỉ một bước giữa chuỗi. Đường dẫn chưa nhận diện chọn toàn bộ regression theo mặc định bảo thủ.

## Giới hạn của kết quả

- Không chạy 514 case sản phẩm, không có tỷ lệ functional/branch coverage được xác nhận.
- Các case contract cần adapter/payload/oracle cụ thể theo handler khi hiện thực; fixture catalog hiện là hợp đồng thiết kế.
- Không sửa runner/script test cũ; cần nối isolation, BLOCKED/root cause và mapping mã case khi triển khai automation.
- Lỗi thật trong code dùng chung có thể làm nhiều chức năng thực sự sai. Thiết kế ngăn lỗi do thứ tự/dữ liệu test lan truyền, không biến các lỗi assertion thật thành BLOCKED hoặc PASS.
