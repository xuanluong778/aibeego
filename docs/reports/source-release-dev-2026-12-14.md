# Phát hành source ứng dụng mới lên VPS dev — 14/12/2026

**Đã triển khai source mới và xác minh trên https://aibeego.com.** CD hoàn tất lúc 17:00 ngày 14/12/2026 (UTC+7); kiểm tra trạng thái cuối lúc 17:02. Đây là release ứng dụng mới, thay cho nền code cũ 7595cc4f.

Repository: xuanluong778/aibeego, origin/dev. Commit: `f7f13439b9a8f45cc4fc99630885d19a4cd36e9a`.
[GitHub Actions run 49256792954](https://github.com/xuanluong778/aibeego/actions/runs/49256792954).

## Source và phạm vi

Đã đồng bộ 353 file trong checkout phát hành, gồm Fanpage/Chatbot, Content SEO/WordPress, Content Ads Studio, quà tặng quản trị, hạn mức/credit, giao diện và các adapter kiểm thử liên quan. Giữ cấu hình K3s/HPA, ingress, trust proxy, Worker singleton, media/backup PV và các sửa lỗi đóng gói đã chạy trước đó. Workspace gốc D:/Backup VPS/Backup new/aibeego và staging/branch của chủ dự án được giữ nguyên. Không commit ZIP backup tổng, secret, .env, node_modules hoặc Prisma client đã generate. ZIP duy nhất trong source là assets/maz-seo.zip dành cho tải plugin; image API build lại từ 102 file plugin cùng checkout.

Đóng gói bổ sung ffmpeg/ffprobe cho API, tạo plugin từ source trong builder và copy assets vào runtime. Docker context cho phép migration SQL; image smoke so checksum từng file migration thay vì chỉ tên thư mục. Có .gitattributes để thống nhất LF. Sửa import UI không sử dụng và định dạng theo lint của dự án; giữ lint/typecheck hoạt động. Lời gọi rate-limit trong Studio factory được viết async/await rõ ràng để đáp ứng contract hiện hành; contract/oracle không đổi.

## Build và kiểm thử trước push

API và Worker full build PASS. Next.js production build PASS, bao gồm typecheck/lint và prerender, xác nhận route /(app)/content-seo/page trong compiled manifest. Lượt Web build đầu FAILED vì CRLF và bốn import không dùng; đã sửa source/định dạng rồi build lại, không tắt lint/typecheck. Log build nằm trong tmp/source-*-build*.log tại checkout phát hành.

[Test Lab](http://127.0.0.1:4335). Local có 247 lượt kiểm tra trong 12 suite dưới đây, cleanup từng suite đều PASS. Có contract lặp lại giữa các suite, không phải 247 case nghiệp vụ độc lập và không phải toàn bộ 688 case thiết kế.

| Suite | Kết quả mới nhất | Cleanup | Run ID |
|---|---|---|---|
| k3s-deploy-contract | 33/33 PASS | PASS | `8a8b24307732` |
| unit-1-4 | 11/11 PASS | PASS | `6b8927ef8ee0` |
| unit-5-9 | 17/17 PASS | PASS | `dc53926f0e00` |
| proxy-chain | 3/3 PASS | PASS | `017333f66ce0` |
| admin-gifts-contract | 15/15 PASS | PASS | `8a810bbd8e95` |
| admin-gifts-build | 3/3 PASS | PASS | `aa83b896c181` |
| admin-gifts-policy | 16/16 PASS | PASS | `451b25f1289a` |
| admin-gifts-credit | 18/18 PASS | PASS | `fbb741272316` |
| admin-gifts-integrated | 41/41 PASS | PASS | `afe2b4b8fad3` |
| admin-gifts-ui | 15/15 PASS | PASS | `03e7b5d8a302` |
| maz152-quota | 15/15 PASS | PASS | `7809e8ed055d` |
| studio-final-regression | 60/60 PASS | PASS | `9895e99a8eda` |

Lịch sử FAILED vẫn được giữ. Adapter SEO quota ban đầu tham chiếu build cũ và dependency image cũ; adapter hiện tải compiled API/packages của đúng checkout, giữ nguyên 15 input/expected. PostgreSQL fixture tmpfs và cổng loopback tự cấp được xóa/kiểm baseline trong finally.

Bộ historical studio-stage-10 giữ FAILED tại run 4929acba1a2c: 14 functional contract PASS, một byte-checksum contract FAILED do CRLF/LF ở tám file legacy. Baseline gốc SHA256 416975dcb05aa7699d0b8ede04feb56397744c546dc9d3bbaab15c2c2a361243 không bị thay. Tám file gốc khớp hash baseline và nội dung chuẩn LF khớp checkout phát hành. Không sửa oracle/hash hoặc dựng dữ liệu mới để nhận PASS; adapter lịch sử được đánh dấu historical, cần baseline nguyên bản của lượt cũ và không là default gate cho release hiện tại.

## CI và xác minh sau triển khai

CI **143/143 PASS** (139 source/contract/quota + 4 published-image runtime probes), cleanup từng suite PASS. Bằng chứng gốc GitHub được nhập nguyên trạng vào Test Lab. Run 49256792954 là **push dev**, attempt 1, completed/success. Job CD 151544861319 ghi `Release PASS: f7f13439b9a8f45cc4fc99630885d19a4cd36e9a` và `Migration Job cleanup: PASS`; manifest release của CD khớp bốn digest đã tải từ build artifacts.

| Sau deploy trên VPS/domain thật | Kết quả | Cleanup | Run ID |
|---|---|---|---|
| Exact SHA/digest, public readiness, compiled module/route, API auth, plugin, DB/media/Docker preservation | 5/5 PASS | PASS | `ceb6c9b7d339` |
| UI quà tặng trên Next.js thực tế đang public, API/browser fixtures | 15/15 PASS | PASS | `d2ec189089cd` |

Lượt smoke đầu `297dc6725951` giữ FAILED (4/5 PASS), cleanup PASS, vì code so sánh danh sách mount theo thứ tự Docker trả về. Đối chiếu trước sửa harness: siteauto-api và siteauto-worker giữ cùng ID, image và tập mount, chỉ thứ tự mảng khác. Đã chuẩn hóa thứ tự mount khi so sánh; giữ nguyên baseline và expected, không sửa container/mount/DB để đạt PASS. Lượt chạy lại giữ đủ năm contract và PASS.

Web 2/2 Ready, API 2/2 Ready, Worker 1/1 Ready, cùng SHA f7f13439; năm Pod mới đều restart 0. HPA Web/API min 2, max 3, hiện 2. Không còn migration Job/Pod fixture trong namespace; đĩa còn 35,56 GiB. Worker cũ đã dùng hết thời gian dừng 600 giây trước khi Pod mới được tạo; không chạy lệnh force-delete/kill thủ công. Không có bằng chứng xác nhận mọi job/provider call đang xử lý của Worker cũ đều hoàn tất; readiness của Worker mới và heartbeat đã được kiểm chứng.

Public home/login/health/ready trả 200, PostgreSQL/Redis/Worker checks true. Content SEO có trong manifest compiled; API có module Content AI/SEO/Ads Studio/Admin Gifts. Bốn route API mới trả 401 khi không đăng nhập. Plugin 1.5.2 tải 194104 byte, SHA256 `4d9b640c0b8d85bf7b086448b1f8231fdf644d7c76e6d82c6cd105666fe4ebf0`, khớp metadata build source trên Linux CI và published-image probe; dùng artifact CI làm oracle vì ZIP metadata có thể khác giữa Windows và Linux.

31 container Docker cũ giữ ID/image/tập mount, 20 volume cũ còn nguyên, tám file media mẫu khớp SHA256. Số bản ghi organizations/users/subscriptions/credit_wallets vẫn 62/56/39/36. Migration admin_gifts có checksum `8bff64163424b9278b384ee5e059b7cf162e06164cfd7bb3203053f2501d08f6` và đã tạo đủ sáu bảng. Đây là đối chiếu metadata/count và tám media mẫu, không phải checksum mọi byte DB hoặc toàn bộ uploads. Không restore DB website.

[Ảnh UI desktop thực tế trên VPS với dữ liệu fixture](</C:/Users/xuan Luong/.codex/worktrees/dev-k3s-activation/aibeego/tmp/test-lab/d2ec189089cd/desktop.png>).


Đã chụp baseline trước release: 31 container Docker, 20 volume, 8 file media mẫu; số bản ghi organizations/users/subscriptions/credit_wallets = 62/56/39/36. Chỉ migration admin_gifts chưa được áp; hai migration Chatbot/SEO đã có. Hai checksum migration lịch sử khác source đã tồn tại từ trước release: 20260825140000_user_ui_locale và 20260827_perf_phase2_indexes; không sửa marker/checksum của website.

Các kiểm tra sau deploy đã thực hiện: domain/public readiness; đúng commit/digest và module/route compiled; API mới yêu cầu đăng nhập; ZIP plugin khớp artifact build Linux trên CI; DB/media/volume/container cũ giữ nguyên; 15 UI contract trên website thật với API/browser fixtures và chặn Socket.IO, không cấp quà/thanh toán/gọi provider hoặc ghi DB website.

Chưa chạy E2E với tài khoản/provider/thanh toán thật, chưa xác nhận toàn bộ 688 case nghiệp vụ, không cài plugin lên website WordPress bên ngoài. Cloudinary chưa tích hợp. Sự cố backup sidecar social_network_pg_backup của dự án khác đã ghi trong báo cáo trước không thuộc lượt phát hành này.


## Phát triển và lần deploy tiếp theo

Checkout phát hành: C:/Users/xuan Luong/.codex/worktrees/dev-k3s-activation/aibeego, branch local dev tracking origin/dev. Commit và push origin/dev từ checkout này để chạy CI/CD. Workspace gốc D:/Backup VPS/Backup new/aibeego vẫn ở feat/port-fanpage-chatbot-cskh với các thay đổi chưa commit của chủ dự án; không chuyển branch, reset staging hoặc chép đè các chỉnh sửa ở đó. Sau release đã đối chiếu hash, không có source apps/packages nào ở workspace gốc thay đổi trong thời gian đồng bộ. Không dùng remote tên dev vì đó là repository khác.
