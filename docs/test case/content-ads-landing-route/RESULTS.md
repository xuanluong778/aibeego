# Sửa định tuyến cảnh báo landing-consistency

Đã sửa và nghiệm thu trên [local 8080](http://localhost:8080), build `lpb-42361508-73c5-4fbc-bbc9-3628cf9c0184`. Các gate định tuyến, hồi quy, build, candidate và hậu triển khai đều test PASS, cleanup PASS riêng. Chỉ thay 5 module API Studio và 1 component Web; 56 container khác, môi trường API/Web và 1321 file API ngoài phạm vi overlay giữ nguyên theo baseline.

## Nguyên nhân đã xác nhận

Đã đọc riêng cached finding khớp ID người dùng báo, bằng thao tác Redis chỉ đọc. Evidence là dòng Website ở offset1719, landing coverage là not_provided; reason yêu cầu đối chiếu nội dung trang đích. Đây là công việc kiểm tra website, nhưng trước đây finding được cho chọn sửa chữ chỉ vì evidence nằm trong primaryText. AI phải giữ URL rồi bị verifier chặn vì quote còn nguyên. Không có thao tác ghi hoặc phục hồi DB website trong bước chẩn đoán.

Ngoài ra, optimize tải trang đích để đối chiếu inputHash của check cũ nhưng bỏ prepared input, dùng lại dữ liệu chưa tải để tạo bản sửa. Đã dùng dữ liệu chuẩn bị bởi server cho cả hash và optimize, chỉ chuẩn bị một lần; kiểm tra quyền cached check trước khi chuẩn bị trang đích.

## Thay đổi

- Metadata remediation landing được suy ra từ policy/input/evidence; không tin metadata cache/client. Giữ ID, quote, offset và severity. Trang đích cần xử lý vẫn hiện cảnh báo.
- URL/cảnh báo cần đối chiếu website không nằm trong checkbox hoặc Chọn tất cả vấn đề văn bản. Backend cũng chặn scope selected chứa việc manual thay vì âm thầm bỏ qua hoặc gọi AI thay URL.
- Chỉ sửa lỗi chữ còn lại vẫn được, giữ URL và cần kiểm tra lại. Scope toàn bài có cả text và manual giữ cảnh báo việc trang đích chưa giải quyết.
- Nút Bổ sung trang đích đưa URL từ evidence vào đúng trường, mở phần bổ sung và cuộn/focus. Không sửa bài hoặc tự gọi AI/fetch. Người dùng kiểm tra URL rồi bấm Kiểm tra nội dung/Kiểm tra lại.
- Khi chỉ còn việc trang đích, footer hướng dẫn bổ sung/kiểm tra thay cho Sửa0. Proposal sửa chữ vẫn nhắc phần trang đích còn cần đối chiếu. Giữ layout chiều cao, stale/Apply/recheck/Undo, protected facts và verifier hiện có.

Chỉ sửa 5 module API Studio và 1 component Web; không sửa CSS, shell, auth, OAuth, App Review hoặc schema DB. Image API kế thừa bản đang chạy và chỉ overlay các module được typecheck/emit. Các file API khác được so hash trước/sau; Web kế thừa context phát hành vừa nghiệm thu, không đưa sửa đổi khác chưa phát hành trong workspace vào image.

## Lịch sử các gate

Expected chốt trước chạy tại [TEST-DESIGN.md](TEST-DESIGN.md). [Test Lab 4418](http://127.0.0.1:4418) lưu input/expected/actual, stdout/stderr và cleanup riêng.

| Run | Gate | Kết quả | Cleanup |
| --- | --- | --- | --- |
| `a2f973887ee7` | 8 case trước sửa | 6 FAILED,2 PASS | PASS |
| `c98f34df74a8` | Routing đầu | 7 PASS,LAND06 FAILED: fixture chưa mô phỏng server đặt complete sau normalize | PASS |
| `3d7a38f36407` | Bổ sung LAND09 trước sửa service | 8 PASS,LAND09 FAILED do bỏ prepared input | PASS |
| `a4e8b945be27` | Backend sau sửa service | 9/9 PASS | PASS |
| `20a28c62c580` | UI trước sửa | 3 FAILED | PASS |
| `f57a53305ab9` | UI sau sửa | 3/3 PASS | PASS |
| `44c9869aeaa5` | Hồi quy logic | 86 case đã chạy đều PASS; run FAILED vì catalog khai nhầm96 | PASS |
| `eeba46d532ed` | Hồi quy đúng catalog86 | 86/86 PASS | PASS |
| `7e88f1ea39de` | UI hồi quy đầu | 21/21 PASS | PASS |
| `ad3c0d943432` | Compile đầu | 2/2 PASS | PASS |
| `e184b197777c` | Backend có kiểm tra quyền trước prepare | 9/9 PASS | PASS |
| `35f2bae87b99` | UI hoàn thiện footer | 3/3 PASS | PASS |
| `23fcd347f65d` | UI hồi quy cuối | 21/21 PASS | PASS |
| `534093eed5b4` | Compile API/Web cuối | 2/2 PASS | PASS |
| `050db20c9ecd` | Build đầu | FAILED do một dòng TSX chưa đúng thụt lề Prettier; không tắt lint | PASS |
| `1c0e079e36a3` | Build sau định dạng | PASS, full Next lint/types và 85 trang | PASS |

Không hạ expected hoặc sửa kết quả cũ. LAND06 yêu cầu input sau chuẩn bị của server; normalize cố ý không tin landingState từ client, quy tắc này được giữ. Catalog86 được sửa theo Test Design đã chốt, không gán96 case là đã chạy.

Sau lỗi Prettier, chỉ định dạng lại TSX. `format-proof.json` xác nhận JavaScript phát ra trước/sau giống hệt nhau; guard/verifier và logic UI không thay đổi. Context và log lỗi được giữ riêng dưới hậu tố before-format-fix. Build tiếp theo vẫn chạy đầy đủ lint/typecheck.

Các gate artifact/candidate/local đã thực thi và nghiệm thu; xem bảng cuối báo cáo. Không cộng các lượt chạy lại ở nhiều lớp thành các case khác nhau.

## Cách kiểm tra trên bài đang sử dụng

1. Sao chép nội dung bài đang nhập trước khi tải lại trang; bản nhập hiện tại nằm trong state của trình duyệt, không mặc định tự phục hồi sau refresh.
2. Tải lại mạnh bằng Ctrl+F5 để nhận giao diện mới, nhập lại bài nếu cần và bấm Kiểm tra nội dung/Kiểm tra lại.
3. Với cảnh báo cần đối chiếu website, bấm Bổ sung trang đích. Hệ thống đưa URL từ bằng chứng vào đúng ô nếu ô còn trống, mở phần bổ sung và focus. Kiểm tra lại URL rồi chạy kiểm tra; không thay URL trong bài để xóa cảnh báo.
4. Chọn các lỗi văn bản còn lại để sửa bằng AI. Bản đề xuất vẫn nhắc phần website cần đối chiếu. Nếu không đọc được website hoặc website thực sự chưa khớp, cảnh báo còn giữ để xử lý trang đích; không báo đã giải quyết chỉ nhờ viết lại câu chữ.

## Giới hạn

UI dùng source/Next thật với auth/API/provider/storage fixture; API artifact dùng module JS thật trong container network-none. Không chạy lại AI trả phí trên bài khách hàng hoặc luồng Facebook OAuth thật. HTTP health/public/version và hash/runtime kiểm riêng trên local. Việc tải trang đích có thể thất bại hoặc vẫn phát hiện vấn đề thật; công cụ không tự sửa website hay bảo đảm Meta duyệt. Không tuyên bố toàn bộ ứng dụng hoặc 618/688 case đã được chạy.

## Nghiệm thu local

Đã cập nhật và nghiệm thu local 8080, build `lpb-42361508-73c5-4fbc-bbc9-3628cf9c0184`.

| Gate | Run | Test | Cleanup |
| --- | --- | --- | --- |
| ads-landing-backend | e184b197777c | 9/9 PASS | PASS |
| ads-landing-ui | 35f2bae87b99 | 3/3 PASS | PASS |
| ads-landing-regression | 23fcd347f65d | 21/21 PASS | PASS |
| ads-landing-logic | eeba46d532ed | 86/86 PASS | PASS |
| ads-landing-compile | 534093eed5b4 | 2/2 PASS | PASS |
| ads-landing-build | 1c0e079e36a3 | 1/1 PASS | PASS |
| ads-landing-candidate | 9ebc7d32f7fa | 25/25 PASS | PASS |
| ads-landing-local | 96d3e4238b8a | 25/25 PASS | PASS |
| ads-landing-artifact | f53eda98914a | 9/9 PASS | PASS |
| ads-landing-local-artifact | 8115bf779a66 | 9/9 PASS | PASS |

Giữ nguyên các file API ngoài overlay, cấu hình API/Web và 56 container khác. Bằng chứng: [IMPLEMENTATION-VERIFICATION.json](IMPLEMENTATION-VERIFICATION.json).

[Ảnh vùng nội dung](../../../tmp/test-lab/96d3e4238b8a/landing-url-guidance.png) · [Bản sửa hợp lệ](../../../tmp/test-lab/96d3e4238b8a/review-ready.png). Các gate định tuyến và hồi quy đều PASS; giữ nguyên các run FAILED ở trên.
