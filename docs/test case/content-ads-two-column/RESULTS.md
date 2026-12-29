# Content Ads Studio — hai cột và fixed dock

Đã nghiệm thu [local 8080](http://localhost:8080/content?tab=create&section=facebook-check), build `lpb-6559f080-d57d-4313-ac99-d973b0a0f1f4`, ngày 28/12/2026.

TestLab http://127.0.0.1:4415. Source thật,API/auth/provider/storage fixture trong browser cô lập; không ghiDB website,không gọiAI trả phí hoặcMeta. Contract/input/expected chốt tại TEST-DESIGN trước sửa. Lưu riêng test vàcleanup;không quy đổi618/688case.

| Gate | Run | Kết quả | Cleanup |
| --- | --- | --- | --- |
| Layout lần1 | cd0a12987140 | FAILED:tablet/resize chưa ổn định | PASS |
| Layout | f3d558bdbb80 | PASS3 | PASS |
| Workflow | 055a2513f6fd | PASS5 | PASS |
| Media/tools lần1 | 69913dc15257 | FAILED:assert restore trước khi request hoàn thành | PASS |
| Media/tools | ed896d6cc842 | PASS3 | PASS |
| Hồi quy logic | d92c274badcd | PASS86 | PASS |
| Typecheck lần1 | f7c802329d40 | FAILED:isolated Windows adapter chưa resolve khai báo react-dom | PASS |
| Typecheck | 006394d725b7 | PASS1 | PASS |

Không đổi expected sau lỗi: ResizeObserver/restore chờ UI hoàn thành rồi kiểm, giữ geometry/text oracle; typechecker task riêng resolve đúng declaration @types/react-dom đã cài, không tắt chẩn đoán hoặc cài lại dependency. FullNextbuildLinux còn là gate riêng bắt buộc.

Đã giữ source guards/fingerprint/stale/Apply+recheck/Undo,URLscope/mediaConsent,save/restore,hook/CTA,offer/calendar,diagnostic AI. Lựa chọn text chồng vị trí được loại để không gửi edits trùng phạm vi. Hai cột cùng tồn tại, review ở cột phải; actions qua Portal fixed theo lề workspace, dialog nguồn chính sách và menu mở lên. PageHeader chỉ ẩn ở create+facebook-check; tab khác giữ nguyên.

## Nghiệm thu bản phát hành

| Gate | Run | Test | Cleanup |
| --- | --- | --- | --- |
| Layout bổ sung sidebar/max-width | `2fd155f7e19e` | 3/3 PASS | PASS |
| Full Next build: lint, types, 85 trang | `db16f0b9f27f` | 1/1 PASS | PASS |
| Image production trước triển khai | `2a2838a715d1` | 12/12 PASS | PASS |
| UI và tab đối chứng sau cập nhật local | `0efaf127d54e` | 12/12 PASS | PASS |

Desktop giữ bài gốc ở cột trái, Vấn đề/Bản sửa ở cột phải. Thanh thao tác fixed bám lề workspace, menu mở lên trên. Hai panel cuộn riêng; mobile xếp một cột. Nội dung nâng cao được thu gọn. Giữ lưu/khôi phục, sao chép, phiên bản, hook/CTA, calendar, URL scope, consent, bằng chứng và guard bảo vệ nội dung đã sửa. Không tự chọn lỗi hoặc tự áp dụng đề xuất.

Sáu viewport: 1366×768, 1440×900, 1024×768, 768×1024, 390×844 và 320×568. Sau deploy kiểm tra thêm Brand/Opinion, CRM, login/health/ready, Facebook integration/privacy/terms/data-deletion và marker version. Các phép đo layout chờ ResizeObserver và sidebar hoàn tất; không hạ tiêu chuẩn hình học để đạt PASS.

Full build giữ lint/typecheck bật. Các warning không chặn build được lưu nguyên trong log, gồm `img`, ref cleanup và biểu thức dependency của effect. Không coi PASS build là đã xử lý mọi warning của toàn ứng dụng.

## Phạm vi bảo vệ và phát hành

Chỉ thay đổi 3 file sản phẩm: Content Ads Studio TSX, CSS module và điều kiện hiển thị PageHeader trong Content Auto Post shell. Điều kiện chỉ áp dụng ở `tab=create&section=facebook-check`; CSS layout mới giới hạn trong Studio.

Context kế thừa bản P1 đang chạy, overlay đúng 3 file; giữ 1.657 file nguồn kế thừa và loại 21 sửa đổi workspace ngoài tác vụ chưa phát hành khỏi image. API, OAuth, Facebook App Review, cấu hình Web và 57 container khác giữ nguyên theo baseline. Không migration, ghi/restore DB website, publish Meta, push GitHub hoặc deploy domain production. Nginx chỉ reload, không thay cấu hình.

Image: `aibeego-web:content-ads-two-column-20261228-local`, ID `sha256:f28febf46fcbfd01428f31d471b808d638b67df94e2d86b8750b8a39f312607d`. Image rollback: `aibeego-web:before-content-ads-two-column-20261228`. Version HTTP khớp `.next/BUILD_ID` thật.

Bằng chứng: [IMPLEMENTATION-VERIFICATION.json](IMPLEMENTATION-VERIFICATION.json). [Ảnh layout từ lượt local](../../../tmp/test-lab/0efaf127d54e/layout-desktop.png).

## Lịch sử candidate và giới hạn kiểm chứng

| Run | Kết quả | Cleanup |
| --- | --- | --- |
| `952c979001c3` | 12/12 PASS; ảnh được chụp trong chuyển động sidebar nên bổ sung chờ không bị sidebar che | PASS |
| `477812360959` | FAILED ở MEDIA02: đọc placeholder giá trước khi capabilities trả về. Thêm chờ placeholder kết thúc, vẫn kiểm đúng 50 AI Credit/phút trước upload | PASS |
| `2a2838a715d1` | 12/12 PASS sau đồng bộ adapter; giữ nguyên tiêu chuẩn và dữ liệu | PASS |

Chỉ deploy sau candidate PASS + cleanup PASS; chỉ nghiệm thu sau local PASS + cleanup PASS. Giữ nguyên các run FAILED để đối chiếu.

UI chạy component/Next production thật với auth/API/provider/storage fixture trong browser cô lập; không trừ AI credit hoặc tạo dữ liệu khách hàng thật. HTTP health/public/version và container baseline được kiểm thật trên local. Đợt này không chạy lại provider thật, toàn bộ luồng OAuth bằng tài khoản Facebook thật hoặc toàn bộ chức năng của từng tab. Không quy đổi nhóm/assertion thành 618/688 test case trong tài liệu cũ.
