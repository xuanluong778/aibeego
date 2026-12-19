# VPS dev: dung lượng và kích hoạt CI/CD — 14/12/2026

Repository: `xuanluong778/aibeego`, nhánh `dev`; VPS `116.118.45.72`.

## Kết quả sau lượt dọn đã duyệt

Người dùng đã duyệt dọn đúng danh sách bên dưới và tiếp tục tạm dừng deploy K3s. Đã xóa 9 image và 2 thư mục dependency, không dùng force hoặc prune toàn bộ Docker. Thu hồi thực tế 4.849.557.504 byte (4,52 GiB); khả dụng tăng từ 4,67 lên 9,19 GiB, sử dụng giảm 95% xuống 91%. Image còn 24 (21 đang dùng), volume vẫn 40, container vẫn 37/37 đang chạy. Các image đang chạy và ba image rollback/fallback nêu dưới được giữ cả tag alias.

Kiểm chứng độc lập sau thao tác: **5/5 PASS**, **cleanup PASS**, run `11f540d1682d`, web http://127.0.0.1:4331. Đối chiếu toàn bộ ID/image/mount/StartedAt/RestartCount của container; image còn lại chính xác bằng baseline trừ 9 ID được duyệt; volume, đường dẫn/inode media và danh sách kích thước/mtime backup giữ nguyên (không hash toàn bộ DB/uploads); hash source/lockfile/package và git status giữ nguyên; hai dependency directory không còn. SSH kiểm chứng chỉ đọc, finally xóa/kiểm chứng thư mục snapshot tạm cục bộ; không restore DB website. Không phải kiểm thử toàn bộ chức năng ứng dụng.

Bằng chứng: `tmp/dev-approved-cleanup-20261214-result.jsonl`, code kiểm tra `tmp/dev-cleanup-verify-worker.cjs`, report `tmp/cleanup-test-lab/11f540d1682d/runner/`. Dùng server riêng `node tmp/dev-cleanup-lab-server.cjs`, rồi `TEST_LAB_PORT=4331 node scripts/test-lab/run.cjs vps-approved-cleanup` để tái kiểm chứng read-only với baseline gốc.

Dung lượng mới vẫn thấp hơn ngân sách bootstrap khoảng 11,06 GiB. Chưa cài K3s hoặc bật CD.

## Trước lượt dọn đã duyệt

- Tổng filesystem 98,31 GiB; khả dụng 4,67 GiB (95% sử dụng).
- 37/37 container đang chạy. K3s chưa được cài; chưa chuyển traffic hoặc thay DB/media.
- Docker: 33 image, 21 đang dùng; reclaimable toàn bộ image không dùng khoảng 3,126 GB (2,91 GiB). Đây là ước lượng của Docker, không phải cam kết dung lượng thực thu hồi khi xóa một phần; layer/cache có thể còn giữ tham chiếu.
- Build cache: 100 mục, 29,9 GB, Docker đánh dấu tất cả đang dùng, 0 byte reclaimable. Không xóa thủ công thư mục containerd/BuildKit, không ép xóa lease hoặc restart Docker.
- Volume không thuộc danh sách dọn. Giữ toàn bộ DB, uploads, backup và image của container đang chạy.

## Ngân sách triển khai

Kubelet mặc định có ngưỡng imagefs.available <15%. Với image/node filesystem cùng nằm trên `/`, kit dự trù phần trống 15% filesystem + 4 GiB release working set; bootstrap thêm 1,5 GiB cho K3s/components/state. Với filesystem hiện tại, cần khoảng 20,25 GiB khả dụng trước bootstrap, đang thiếu khoảng 15,58 GiB. Đây là ngân sách triển khai của dự án, không phải yêu cầu dung lượng tối thiểu chính thức của K3s. Image thực tế có thể yêu cầu tăng dự trù.

## Danh sách đã dọn theo xác nhận của người dùng

Không có container (kể cả container dừng) tham chiếu các image bên dưới tại thời điểm kiểm tra:

| ID | Tag đại diện |
|---|---|
| 3419491bf9a1 | aibeego-web:auto-post-media-20261211 |
| 14053abc6cbb | aibeego-api:auto-post-media-20261211 |
| 2bdea737dca0 | aibeego-api:security-20261210-635a284791 |
| f7ba9c90446f | aibeego-web:security-20261210-635a284791 |
| b2fc57c7819c | marketingaz-web:gh-652376e-20261209_192247 |
| 4a1190a821ae | marketingaz-api:gh-652376e-20261209_192247 |
| 4d18aff0d969 | marketingaz-web:gh-9ef1248-20261209_165929 |
| 612b74f9963f | marketingaz-api:gh-9ef1248-20261209_165929 |
| fb4cd12c85ee | node:20-alpine |

Giữ image đang chạy `569490598466` (Web), `62c4ff897100` (API); giữ rollback gần nhất `92f37408764d` (Web) và cặp fallback `2620505484f9` (Web) + `5fda53b5aa98` (API). Giữ các tag alias của các image này. Các image security cũ còn được tài liệu test legacy tham chiếu: nếu dọn thì các suite đó phải build/pull lại đúng artifact đã xác minh; không đổi checksum/oracle để ép test chạy.

Đã dọn hai nhóm dependency có thể tái tạo sau xác nhận:

| Đường dẫn | Dung lượng du quan sát |
|---|---:|
| /var/www/aibeego_com_usr/platform-subdomain-worktree/node_modules | 1,32 GiB |
| /var/www/aibeego_com_usr/aibeego-github/node_modules | 1,27 GiB |

Không thấy cwd/executable/cmdline/open FD tham chiếu hai thư mục dependency; không thấy tham chiếu trực tiếp trong Nginx, systemd/cron đã quét. Hai proxy container mount cả `/var/www`; đây là mount rộng, không chứng minh từng thư mục con đang dùng. Cần kiểm tra lại ngay trước xóa. Chỉ xóa dependency tái tạo, giữ source, lockfile, `.git`, env và file sửa chưa commit. Một số worktree có thay đổi chưa commit nên không đề xuất xóa toàn bộ worktree.

Ngay cả cộng ước lượng tối đa 2,91 GiB image + 2,58 GiB dependency vào 4,67 GiB hiện có cũng chỉ khoảng 10,16 GiB, vẫn thấp hơn ngân sách bootstrap khoảng 10 GiB. Dọn các nhóm này không đủ để bật CD. Hướng phù hợp là tăng disk, ví dụ thêm 30 GiB hoặc gắn ổ riêng và lập kế hoạch chuyển storage; chưa thực hiện thay đổi dung lượng hay phát sinh chi phí.

## Trạng thái GitHub

Đã tạo branch `dev` từ `origin/main` và chỉ đưa bộ CI/K3s đã chọn vào checkout riêng; không đưa hàng trăm thay đổi local chưa commit vào branch này. Đã tạo GitHub environment `dev`, chỉ nhận branch `dev`. Repo variable `K3S_DEV_ENABLED=false`; CI chạy khi push, deployment bị bỏ qua cho đến khi capacity/bootstrap/cutover thực sự đạt.

Lượt đầu: https://github.com/xuanluong778/aibeego/actions/runs/49225651045 — FAILED do runner thiếu ripgrep; 27 K3s + 11 unit + 16/17 unit đạt; cleanup cả ba suite PASS. Đã thêm cài ripgrep, giữ nguyên assertion/oracle và giữ bằng chứng lượt lỗi.

Lượt kiểm tra sau sửa: https://github.com/xuanluong778/aibeego/actions/runs/49225922801 — 55/55 kiểm tra PASS, cleanup ba suite PASS; đã build/push thành công đủ bốn image theo digest. Job deploy SKIPPED đúng cấu hình tạm dừng. Báo cáo web và evidence gốc cả lượt lỗi lẫn lượt sửa được lưu tại http://127.0.0.1:4329.

Đã bổ sung kiểm tra đóng gói image theo digest cho Web/API/Worker/migration và giữ Prisma engine sau pnpm deploy cho Worker. Lượt 49226478409 bị hủy khi mới ở bước chuẩn bị build để thay bằng bản adapter đọc đúng trường errorCode của Prisma InitializationError; không có Test Lab worker đang chạy tại lúc hủy. Giữ nguyên kỳ vọng P1001, không đổi oracle. Lượt https://github.com/xuanluong778/aibeego/actions/runs/49226822876: bốn image đều vượt assertion đóng gói, cleanup PASS, nhưng toàn suite FAILED vì adapter thiếu trường id của sự kiện case-start; giữ nguyên bằng chứng lỗi, đã sửa adapter theo contract runner. Lượt mới https://github.com/xuanluong778/aibeego/actions/runs/49227213388: **SUCCESS**, commit `47eab7b463a7012a385236a49260f5df8c670e86`; 59/59 kiểm tra PASS (27 K3s contract + 28 source regression + 4 image packaging), cleanup của cả 7 suite PASS. Bốn image đã build/push GHCR theo digest, job deploy SKIPPED đúng cấu hình `K3S_DEV_ENABLED=false`. Đã tải bằng chứng gốc và lưu cả lượt lỗi lẫn lượt đạt tại http://127.0.0.1:4329; không coi kiểm tra đóng gói là integration/HPA test.

Chưa triển khai app lên K3s, chưa kiểm thử HPA thực tế hoặc phục hồi Pod; Cloudinary chưa được tích hợp.

Nguồn: https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/ ; https://docs.k3s.io/installation/requirements
