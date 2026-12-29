# Content Ads Studio — tăng vùng nội dung thực sự nhìn thấy

Đã cập nhật và nghiệm thu [local 8080](http://localhost:8080/content?tab=create&section=facebook-check), build `lpb-004381e4-19f1-49e2-94e4-d55cd267aebd`, ngày 29/12/2026. Candidate và local đều 22/22 PASS, cleanup PASS.

Tại 1366×900: panel tăng **562→671px**, ô nhập **342→519px**; toàn bộ 519px nằm trong vùng nhìn thấy, không bị panel hoặc dock cắt. Vùng nhập được ưu tiên ở đầu cột; mục tiêu, sản phẩm, phạm vi nguồn và các tùy chọn vẫn giữ bên dưới.

| Viewport | Panel | Ô nhập | Phần ô nhập thực sự nhìn thấy | Khoảng cách tới dock |
| --- | --- | --- | --- | --- |
| 1366×900 | 671px | 519px | 519px | 8px |
| 1366×768 | 539px | 387px | 387px | 8px |
| 1917×1080 | 851px | 699px | 699px | 8px |
| 1024×768 | 539px | 387px | 387px | 8px |
| 1366×640 | 411px | 259px | 259px | 8px |

## Nguyên nhân

Bản đang chạy trước đợt sửa này đúng build `lpb-c1222d90-8d05-4719-9aed-311771bbe0eb`. Đo ở 1366×900: panel 562px, ô nhập342px nhưng đáy ô nhập nằm ngoài vùng cuộn. Header/steps riêng hai hàng, khoảng trống đầu main và thông tin mục tiêu/sản phẩm/nguồn phía trên khiến phần chữ đọc được còn thấp. Mức tăng 42px của đợt trước chưa giải quyết đủ yêu cầu.

## Thay đổi

Desktop dùng workspace dưới menu ứng dụng, theo đúng độ rộng vùng làm việc. Title, chế độ kiểm tra và ba bước chung một hàng; panel dùng hết phần còn lại phía trên dock, không phải đẩy panel ra ngoài viewport. Ô nội dung đứng trước mục tiêu/sản phẩm và thông tin nguồn; các trường, cảnh báo, scope/consent vẫn giữ. Bấm bước Nhập nội dung đưa cột trái về đầu. Mobile trở về bố cục một cột, giữ nội dung và không khóa body. Rời Studio gỡ workspace/dock; chế độ in vẫn dùng luồng trang thường.

Chỉ thay TSX và CSS module của Content Ads Studio. Không sửa shell, client/API, OAuth, App Review, DB hoặc chức năng tab khác.

## Lịch sử kiểm thử

Contract/input/expected chốt trước sửa: [TEST-DESIGN.md](TEST-DESIGN.md). [Test Lab 4417](http://127.0.0.1:4417) lưu input, expected, actual từng bước; cleanup có tệp riêng. Các run lỗi được giữ nguyên.

| Run | Gate | Test | Cleanup |
| --- | --- | --- | --- |
| `bb9b9f5995f2` | Tái hiện bản cũ | HGT01–03 FAILED, HGT04–05 PASS | PASS |
| `7e9a283ea34d` | Sau sửa lần đầu | 5/5 PASS | PASS |
| `1012549a0fdb` | Docker tắt trước setup sau gián đoạn | FAILED, 0/5 case được chạy | Ban đầu PENDING; recovery riêng PASS |
| `75f4e1d32d19` | Sau khởi động lại Docker | 5/5 PASS | PASS |
| `53e50108a3af` | Hồi quy trước đồng bộ resize | 13/16 PASS; 3 FAILED vì đọc layout cũ trước render/ResizeObserver | PASS |
| `868dd6cc526d` | Sau hoàn thiện quay về ô nhập và bounds | 5/5 PASS | PASS |
| `a883d25a53fa` | UI hồi quy sau chờ render | 16/16 PASS | PASS |
| `d1f7fc1def7d` | Logic hồi quy | 86/86 PASS | PASS |
| `37fdcc239747` | Typecheck | PASS | PASS |

Recovery của `1012549a0fdb` chỉ xác nhận Docker lỗi trước setup, browser/server test chưa khởi tạo, container đúng runId không tồn tại; 58 container khớp baseline và nguồn ngoài hai file nguyên vẹn. Không chạy lại test để giả cleanup, không đổi FAILED thành PASS. Bằng chứng cleanup-only và hai recovery attempts nằm trong lượt gốc.

Adapter resize chờ hai frame để hoàn tất render và giữ nguyên oracle; không sửa ngưỡng chiều cao, tràn ngang hoặc vị trí dock để ép PASS. Build/candidate/local đã thực thi, kết quả ở phần nghiệm thu bên dưới. Build giữ lint/typecheck bật, 85 trang được tạo thành công; các warning không chặn build được lưu nguyên trong log.

## Giới hạn

UI chạy source hoặc Next production thật với auth/API/provider/storage fixture trong browser cô lập. Không ghi dữ liệu khách hàng, trừ AI credit hoặc đăng Meta; test timeout dùng đồng hồ mô phỏng. HTTP public/health/version và baseline Docker kiểm riêng thật. Không tuyên bố đã kiểm toàn bộ chức năng mọi tab hoặc 618/688 case trong tài liệu cũ.

## Nghiệm thu local

Đã cập nhật và nghiệm thu local 8080, build `lpb-004381e4-19f1-49e2-94e4-d55cd267aebd`.

| Gate | Run | Test | Cleanup |
| --- | --- | --- | --- |
| ads-height-ui | 868dd6cc526d | 5/5 PASS | PASS |
| ads-height-regression | a883d25a53fa | 16/16 PASS | PASS |
| ads-height-logic | d1f7fc1def7d | 86/86 PASS | PASS |
| ads-height-typecheck | 37fdcc239747 | 1/1 PASS | PASS |
| ads-height-build | fc1d0594d738 | 1/1 PASS | PASS |
| ads-height-candidate | cfc9b35e698e | 22/22 PASS | PASS |
| ads-height-local | cd2cd785dfd6 | 22/22 PASS | PASS |

Giữ nguyên API, cấu hình Web và 57 container khác. Bằng chứng: [IMPLEMENTATION-VERIFICATION.json](IMPLEMENTATION-VERIFICATION.json).

[Ảnh vùng nội dung](../../../tmp/test-lab/cd2cd785dfd6/height-full-desktop.png) · [Bản sửa hợp lệ](../../../tmp/test-lab/cd2cd785dfd6/review-ready.png). Các gate UI sau chỉnh lại khoảng đệm cũng PASS; giữ nguyên các run FAILED ở trên.
