# Sửa tab Bản sửa đề xuất và tăng vùng đọc

Đã triển khai và nghiệm thu [local 8080](http://localhost:8080/content?tab=create&section=facebook-check), build `lpb-c1222d90-8d05-4719-9aed-311771bbe0eb`. UI sau triển khai 17/17 PASS, cleanup PASS. Ở 1366×900: panel 562px (trước 520px), textarea 342px (trước 205px).

## Nguyên nhân và thay đổi

Tab cũ bị disabled khi chưa có proposal và CSS dùng cursor wait cho mọi nút disabled, khiến trạng thái chưa có bản sửa trông như đang tải mãi. Thông báo trong ảnh là kết quả AI đã kết thúc nhưng không qua kiểm chứng cam kết; không phải bằng chứng một request còn chạy.

Đã tách rõ các trạng thái chưa tạo/đang tạo/không có bản hợp lệ/sẵn sàng. Tab mở được để xem lý do và bước tiếp theo; vẫn không có Apply nếu bản sửa bị từ chối. Chi tiết kiểm chứng nằm trong cột phải, thông báo footer được rút gọn. Có nút chủ động thử lại khi còn lựa chọn hợp lệ. Không bỏ kiểm chứng hoặc thay dữ kiện để ép xuất proposal.

Client optimize có deadline 180 giây, abort fetch, clear timer và mở khóa khi lỗi; kết quả muộn không trở thành proposal. Ref lock chặn request trùng do double click. Không tự retry. Deadline trình duyệt không bảo đảm hủy tác vụ đã chạy tại provider; không có thay đổi backend trong đợt này.

Thu gọn header/steps/status, tăng textarea từ tối thiểu 205px lên clamp(300px,38dvh,480px), và đo lại chiều cao khả dụng khi cuộn trang. Giữ fixed dock, responsive, dữ liệu gốc, stale guard, Apply+recheck và Undo. Chỉ sửa 3 file thuộc Content Ads Studio: TSX, CSS module, studio-client.ts.

## Các gate đã thực thi

Expected/input chốt trước sửa tại [TEST-DESIGN.md](TEST-DESIGN.md). [Test Lab 4416](http://127.0.0.1:4416) lưu từng bước input, expected, actual; cleanup có báo cáo riêng.

| Run | Gate | Kết quả | Cleanup |
| --- | --- | --- | --- |
| `4b6d3a170f06` | Tái hiện trước sửa | 5 nhóm FAILED trên mã cũ | PASS |
| `3d8ddfdee4bc` | Sau sửa lần đầu | 4 PASS, REC02 FAILED do locator trùng thông báo trong alert và details; chỉ rõ alert, giữ expected | PASS |
| `94c92ecfe63a` | 5 nhóm phục hồi/chiều cao | PASS | PASS |
| `357d6adc71b1` | 11 nhóm UI cũ | PASS | PASS |
| `7141be1fdff9` | 86 case logic cũ | PASS | PASS |
| `926e5948a8fd` | Typecheck Web | PASS | PASS |
| `f1d9aba35645` | Build đầu | Chủ động dừng build riêng tác vụ để chỉnh chiều cao: probe trên khung thật chỉ đạt 550px, chưa đủ expected 560px | PASS |
| `48d7ba0f5309` | 5 nhóm sau chỉnh khoảng đệm | PASS | PASS |
| `a3c2881b6a58` | 11 nhóm UI sau chỉnh khoảng đệm | PASS | PASS |
| `71681d07a17d` | Candidate đầu | 16 nhóm PASS; LOCAL01 FAILED vì helper kế thừa đọc build ID cũ. Fork adapter riêng và trỏ tới artifact build mới, vẫn so sánh version chính xác | PASS |

Sau probe, thu gọn thêm 12px khoảng đệm. Không hạ expected hoặc chỉnh kết quả run cũ. Các gate build/candidate/local đã hoàn tất; kết quả đầy đủ ở phần nghiệm thu bên dưới. Full build giữ lint/typecheck bật; các warning không chặn build được lưu nguyên trong log, không coi build PASS là đã xử lý mọi warning của toàn ứng dụng.

## Phạm vi kiểm chứng

UI dùng source/Next thật với browser auth/API/provider/storage fixture; test deadline tiến đồng hồ mô phỏng 180001ms. Không ghi DB website, trừ AI credit hoặc publish Meta. Giữ API, OAuth và Facebook App Review. Candidate/local kiểm thêm các trang public, health, version và tab đối chứng. Không tuyên bố đã chạy toàn bộ ứng dụng hoặc 618/688 case trong tài liệu cũ.

## Nghiệm thu local

Đã cập nhật và nghiệm thu local 8080, build `lpb-c1222d90-8d05-4719-9aed-311771bbe0eb`.

| Gate | Run | Test | Cleanup |
| --- | --- | --- | --- |
| ads-recovery-ui | 48d7ba0f5309 | 5/5 PASS | PASS |
| ads-recovery-regression | a3c2881b6a58 | 11/11 PASS | PASS |
| ads-recovery-logic | 7141be1fdff9 | 86/86 PASS | PASS |
| ads-recovery-typecheck | 926e5948a8fd | 1/1 PASS | PASS |
| ads-recovery-build | 6e2ec67589a6 | 1/1 PASS | PASS |
| ads-recovery-candidate | ccae2da880e7 | 17/17 PASS | PASS |
| ads-recovery-local | 5312c928d583 | 17/17 PASS | PASS |

Giữ nguyên API, cấu hình Web và 57 container khác. Bằng chứng: [IMPLEMENTATION-VERIFICATION.json](IMPLEMENTATION-VERIFICATION.json).

[Ảnh vùng nội dung](../../../tmp/test-lab/5312c928d583/height-desktop.png) · [Bản sửa hợp lệ](../../../tmp/test-lab/5312c928d583/review-ready.png). Các gate UI sau chỉnh lại khoảng đệm cũng PASS; giữ nguyên các run FAILED ở trên.
