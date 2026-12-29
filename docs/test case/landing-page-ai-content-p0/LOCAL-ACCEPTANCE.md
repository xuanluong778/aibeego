# Contract triển khai local và kiểm tra thực tế P0 — revision 1

## Phụ lục revision 2 — sửa evidence tại API (26/12/2026)

Theo yêu cầu sửa AI_EVIDENCE_INVALID, API được build/recreate có chủ đích; web giữ image P0. LOCAL-01 pin cả image API mới và env digest cũ trước triển khai; các container ngoài API/web giữ nguyên baseline. Đây là thay đổi phạm vi release do sửa code chạy tại API, không thay expected chất lượng AI, khóa/ẩn, dữ liệu hoặc cleanup. LOCAL-02/03/04 giữ oracle revision 1. Căn cứ chi tiết: EVIDENCE-TEST-DESIGN.md.

Chốt trước khi chạy test sau triển khai, 26/12/2026. Không thay oracle để đạt PASS.

## 1. Phạm vi triển khai

Build image web production từ source đã kiểm thử; giữ image cũ có tag rollback. Chỉ thay service web tại localhost:8080 bằng Compose override riêng. Không recreate API/worker/nginx/PostgreSQL/Redis, không sửa cấu hình Facebook, không xuất bản lại landing page.

Trước triển khai lưu source/config hash, container IDs/images/env digests, mounts/ports, HTTP baseline và hash draft/published trang Sương Spa. Sau build kiểm tra image/build ID/chunk có tính năng P0; sau cập nhật phải giữ env/mounts/ports của web và các service khác. Có lỗi ảnh hưởng hoạt động thì rollback web bằng image cũ; không restore DB.

## 2. Isolation khi kiểm thử

Bản sao trang Sương Spa chỉ nằm trong bộ nhớ/browser fixture API, không INSERT/PATCH bản sao vào DB website. Đọc trang gốc bằng transaction READ ONLY; bỏ CRM thật khỏi copy. Kiểm tra save/reload/undo/redo trên copy qua autosave adapter cô lập, không gọi autosave/publish/lead endpoint thật. Không đăng nhập reviewer thật.

Setup copy thêm khóa cho box thứ ba của Section Benefits để kiểm tra giữ khóa một cách chủ động; nội dung và khóa của trang gốc không bị thay đổi.

AI: gọi LandingPageAiService và OpenAiService đã compile trong API đang chạy với brief Sương Spa/Điêu khắc chân mày 3D; dùng provider thực theo cấu hình hiện tại. Chỉ ledger credit được thay bằng fixture bộ nhớ trong child process riêng, không sửa service đang chạy hoặc credit tài khoản; không kiểm chứng thanh toán/quota của tài khoản. Ghi số provider call thành công và source ai/mixed/fallback, không ghi API key. Không tự bật AI nếu chưa cấu hình. Test này không đại diện API HTTP auth/credit E2E thật.

## 3. Test Case cố định

| ID | Bước và input | Expected |
|---|---|---|
| LOCAL-01 | GET login, landing-pages, health/ready; kiểm image, build ID, asset P0 và baseline container/config | HTTP 200; web dùng image/build mới có radio phạm vi và review; API/worker/nginx/DB/Redis giữ nguyên IDs/images/env. |
| LOCAL-02 | Đọc copy trang lỗi; brief Sương Spa/Điêu khắc chân mày 3D; gọi service AI thực trong child process | AI configured, provider call thành công >0, có proposal nguồn ai, đúng tập slot; H1 có chữ mới đúng chủ đề, không quay lại khóa học SEO; protected IDs được giữ trong response. Không dùng fallback toàn bộ làm bằng chứng AI thật PASS. |
| LOCAL-03 | Mở Builder thật ở 8080 trên copy; mở dialog; toàn trang → tạo → Cancel confirm → Accept → Apply → đóng → save/reload; Undo/Redo trước reload | Cancel không thay copy; Apply đổi H1/nội dung không khóa và giữ box khóa; preview/cảnh báo đúng; autosave copy nhận nội dung mới, Undo/Redo giữ đúng trước/sau, reload copy giữ giá trị mới. Hash draft/published trang gốc không đổi; 0 request ghi thật/Meta. |
| LOCAL-04 | Kiểm tra 390/320, phạm vi và cảnh báo; GET/đọc giao diện routes Review local theo fixture và so baseline vùng bảo vệ | 0 JS error của app, không tràn ngang; nút phạm vi dùng được; login/content/policy còn truy cập được; source/config ngoài phạm vi và dữ liệu gốc giữ nguyên. Không tuyên bố đây là live Facebook OAuth test. |

Làm tuần tự. Case fail phải dừng tại đó, ghi actual và teardown trong finally. Cleanup phải đóng browser/context, xóa copy trong bộ nhớ và xác nhận không có ghi DB website; build image, service web đã triển khai và Test Lab được giữ làm release/report có chủ đích. Kết quả chức năng và cleanup tách riêng.
