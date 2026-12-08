# Ví dụ case lỗi và cách tránh lỗi dây chuyền

Các ví dụ là **mô phỏng** trên manifest thiết kế, không gọi ứng dụng và không báo test sản phẩm đã PASS. Trạng thái READY là có thể bắt đầu; WAITING là chưa có kết quả prerequisite. Xem [quy tắc đầy đủ](./EXECUTION-POLICY.md).

## 1. Case độc lập lỗi không làm đỏ case nghiệp vụ phụ thuộc

```powershell
python review-code/Test-Design/tools/design.py simulate --failed TC-003-001
```

| Case | Quan hệ | Kết quả mô phỏng |
| --- | --- | --- |
| TC-003-001 | Đăng ký OTP, lỗi assertion được đưa vào mô phỏng | FAILED, root cause chính case này |
| TC-004-001 | Phụ thuộc nghiệp vụ TC-003-001; không requiresPass | READY, tự seed user/session hợp lệ |
| TC-067-001 | Nghiệm thu task; có nhiều phụ thuộc nghiệp vụ gián tiếp | READY, tự seed task/checklist/ACL ở đúng prestate |
| TC-011-001 | Reserve/commit trên ví test riêng | READY, không dùng ví tạo bởi case đăng ký |

Nếu code xác thực thật sự bị hỏng khiến API case khác không truy cập được, vẫn cần báo lỗi gốc/fixture hoặc assertion thật theo giai đoạn. Ví dụ này chỉ chứng minh **không truyền trạng thái FAILED theo logicalDependsOn**; không hứa mọi chức năng dùng chung code sẽ vẫn đúng.

## 2. Một bước E2E lỗi chỉ block nhánh thật sự cần nó

```powershell
python review-code/Test-Design/tools/design.py simulate --passed TC-E04-001 --failed TC-E04-002
```

| Case | Phụ thuộc thực thi | Kết quả mô phỏng |
| --- | --- | --- |
| TC-E04-001 | Không | PASSED do tham số đầu vào mô phỏng cung cấp, không phải kết quả chạy mới |
| TC-E04-002 | TC-E04-001 | FAILED: gửi lời mời lỗi |
| TC-E04-003 | TC-E04-002 | BLOCKED; blockedBy=002, rootCauses=002 |
| TC-E04-004 đến TC-E04-009 | Chuỗi bước sau và điều kiện AND của báo cáo | BLOCKED; giữ cùng root cause 002 |
| TC-064-001 | Không requiresPass; fixture riêng | READY: test mời/chấp nhận độc lập vẫn chạy |
| TC-E05-001 | Scenario khác, namespace khác | READY |

Chỉ tạo finding cho failure thực và setup/cleanup error thực. Không tạo bảy lỗi nghiệp vụ mới cho các bước E04 chưa chạy. Khi sửa lỗi lời mời, chạy lại toàn scenario E04 từ đầu với attempt mới, đồng thời chạy case độc lập phù hợp theo impact map.

## 3. Fixture hỏng không được đánh thành PASS hoặc FAILED nghiệp vụ giả

```powershell
python review-code/Test-Design/tools/design.py simulate --fixture-error FX-STOCK
```

Mô phỏng outage toàn loại fixture kho: các consumer có FX-STOCK trong fixtureClosure sẽ BLOCKED với root cause FX-STOCK; case reset password dùng fixture khác vẫn READY. Runner thật phải scope lỗi theo **instance namespace**: một FX-STOCK của case A lỗi không tự làm FX-STOCK của case B lỗi nếu DB/hạ tầng B còn hoạt động.

Fixture fail phải hiện trong báo cáo SETUP_ERROR riêng và làm release gate không đạt khi chặn case bắt buộc. Không bỏ những case này khỏi denominator để công bố suite xanh.

## 4. Chọn lại test khi sửa code

```powershell
python review-code/Test-Design/tools/design.py plan --changed apps/api/src/work-management/work-access.ts
python review-code/Test-Design/tools/design.py plan --flow FLOW-011
```

Lập danh sách case trực tiếp theo source/module và hậu duệ nghiệp vụ. Với bước E2E được chọn, luôn kéo cả scenario và prerequisites vào plan. Đây là **mở rộng tập cần chạy lại**, không phải mở rộng tập bị FAILED.

Đường dẫn chưa được nhận diện chọn toàn bộ Flow theo mặc định bảo thủ. Khi schema/common guard thay đổi, nhiều case được chọn là đúng phạm vi; không có nghĩa chúng phụ thuộc vào kết quả test migrate/login đã chạy trước đó.

## 5. Những cách chạy cần tránh

| Cách gây lỗi dây chuyền | Thay bằng |
| --- | --- |
| TC-B đọc projectId/leadId từ biến global do TC-A tạo | TC-B tự gọi fixture factory tạo trạng thái cần thiết |
| Mọi test phải chạy login/OTP UI để lấy token | Factory auth hợp lệ riêng cho regression; test login/OTP chỉ ở case mục tiêu/E2E |
| Một beforeAll sửa catalog/credit dùng chung | DB clone hoặc khóa độc quyền cho test global setting; snapshot chỉ đọc cho case khác |
| Cleanup xóa tất cả dữ liệu có tên tương tự | Ownership manifest và namespace chính xác; finally, isolate orphan |
| Test sau báo fail vì prerequisite không sinh ID | BLOCKED trước bước gọi app, blockedBy và rootCauses rõ |
| Bỏ test độc lập vì logical upstream FAILED | Vẫn dựng fixture riêng và chạy; chỉ hard dependency chặn |
| Dùng retry để xóa dấu vết lỗi ứng dụng | Lưu lần đầu; context mới; chỉ retry lỗi tạm thời có chính sách |
| Mock luôn hàm đang kiểm thử rồi assert mock trả đúng | Dùng code thật ở layer mục tiêu; stub chỉ tại biên provider/hạ tầng đã chỉ định |

## 6. Bằng chứng kiểm tra bộ thiết kế

`tools/test_design.py` kiểm tra graph missing/cycle, isolation, root-cause propagation, AND prerequisites, fixture error và impact selection. Đây là unit test cho **công cụ thiết kế**, không phải hàng trăm case sản phẩm được mô tả trong các file Flow.
