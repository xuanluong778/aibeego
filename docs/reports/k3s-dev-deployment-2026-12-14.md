# Aibeego dev đã chạy K3s và bật CI/CD — 14/12/2026

> Cập nhật 17:00 ngày 14/12/2026: source mới f7f13439 đã deploy thành công; xem [báo cáo phát hành source](source-release-dev-2026-12-14.md). Nội dung bên dưới là ghi nhận của đợt kiểm tra/triển khai trước đó.

> Cập nhật kiểm tra phiên bản: hạ tầng CI/CD đã hoạt động, nhưng release 7595cc4f chưa chứa các thay đổi ứng dụng chưa commit trong workspace chính. Xem [báo cáo đối chiếu phiên bản](aibeego-version-audit-2026-12-14.md).

Website: https://aibeego.com. VPS dev: `116.118.45.72`. Repository `xuanluong778/aibeego`, nhánh `origin/dev`, commit `7595cc4f7b5714855945bebf42de9c392f372425`.

**Đã chuyển traffic sang K3s và job CD thật từ GitHub đã thành công.** GitHub repository variable `K3S_DEV_ENABLED=true`; environment `dev` chỉ nhận branch `dev`.

[CI/CD thành công, attempt 3](https://github.com/xuanluong778/aibeego/actions/runs/49245062369). Log xác nhận `Release PASS: 7595cc4f7b5714855945bebf42de9c392f372425`, tạo backup DB, migration và `Migration Job cleanup: PASS`. Attempt 2 giữ kết quả FAILED do private key đi qua stdin Windows bị CRLF; đã cập nhật Secret bằng bytes LF và chạy lại riêng job deploy, dùng lại image đã kiểm chứng.

## Trạng thái phục vụ

| Thành phần | Trạng thái | Cơ chế |
|---|---|---|
| Web | 2/2 Ready | HPA min 2, max 3, CPU target 65% |
| API | 2/2 Ready | HPA min 2, max 3, CPU target 65% |
| Worker | 1/1 Ready | Singleton, Recreate, heartbeat; không có HPA |
| PostgreSQL, Redis | Ready | Giữ container Docker và volume hiện có |
| K3s node | Ready | v1.37.3+k3s1, một node `aibeego-dev-01` |
| Metrics Server, Traefik | Running | Traefik chart 42.4.1; NodePort chỉ trên IP nội bộ |

Push code lên `origin/dev` → GitHub Actions kiểm tra → build API/Web/Worker/migration Linux images → GHCR → VPS triển khai bằng digest. Web/API rolling update, giữ quyền quyết định replicas cho HPA. Routine release backup trước migration, kiểm tra rollout/HPA/public readiness, có rollback tài nguyên ứng dụng; DB/data không được restore tự động khi rollout lỗi.

Tài khoản SSH riêng `aibeego-deploy` có khóa riêng trong GitHub environment Secrets, host key đã xác minh. Sudo chỉ gọi `/usr/local/sbin/aibeego-k3s-release`; Python helper dùng khi có quyền root nằm trong `/opt/aibeego-k3s/dev/kit` và do root sở hữu. Các thay đổi bộ deploy helper cần operator cập nhật bản tin cậy trên server. Runtime provider credentials và kubeconfig ở VPS.

Worktree phát triển đã liên kết với chat: `C:/Users/xuan Luong/.codex/worktrees/dev-k3s-activation/aibeego`, branch local `dev` tracking `origin/dev`. Workspace chính tại `D:/Backup VPS/Backup new/aibeego` và các thay đổi chưa commit của người dùng được giữ nguyên; các thay đổi chưa commit đó không nằm trong bản deploy này.

## Mạng, dữ liệu và quyền truy cập

Nginx của host giữ TLS/80/443. Upstream của root/www và file cấu hình platform subdomains đã chuyển từ `127.0.0.1:3999` sang `10.41.0.1:32080`. Backup cấu hình trước cutover: `/opt/aibeego-k3s/dev/bootstrap/cutover-20261214T084631Z`.

K3s dùng private interface `aibeego-k3s0`, IP `10.41.0.1`, Pod CIDR `10.42.0.0/16`, Service CIDR `10.43.0.0/16`. ServiceLB tắt. NodePort chỉ bind dải địa chỉ riêng được cấu hình trong kube-proxy; kiểm tra TCP đến public IP:32080 bị từ chối. API dùng TRUST_PROXY=2 cho đường Nginx → Traefik. Sticky cookie API có Secure/HttpOnly; Socket.IO polling và đóng fixture session đã được kiểm chứng.

Docker được khởi động lại trong đợt bảo trì đồng thời lúc 15:23 ngày 14/12 (UTC+7), làm IP container DB/Redis đổi. Đầu nối cố định được cấu hình bằng systemd socket proxy:

- `10.41.0.1:15432` → container `marketingspa-postgres` hiện tại.
- `10.41.0.1:16379` → container `marketingspa-redis` hiện tại.
- Các service `aibeego-postgres.service` / `aibeego-redis.service` tra Docker IP khi khởi động và liên kết vòng đời với Docker. Private interface/K3s không còn phụ thuộc vòng đời Docker. UFW chỉ cho Pod subnet tới các cổng dữ liệu riêng này.

Không thực hiện thêm lần restart Docker để thử cơ chế trên toàn máy. Runtime hiện tại đã kết nối thành công qua các endpoint cố định. Nếu recreate riêng container DB/Redis làm đổi IP, restart proxy service tương ứng để resolve lại.

Uploads vẫn ở `/var/www/marketingaut_usr/data/www/marketingautoaz.com/apps/api/uploads`. Hai static local PV Retain cung cấp mount uploads và private-media alias đến dữ liệu cũ; các Pod API/Worker cùng node đọc/ghi chung. Owner/mode của file cũ được giữ. API/Worker drop mọi Linux capability rồi chỉ bổ sung DAC_OVERRIDE để ghi được thư mục thuộc user Linux cũ; không recursive chmod/chown dữ liệu khách hàng. Linux image smoke kiểm tra write/read/delete trong bind directory cô lập có ownership tương đương.

Worker có ffmpeg/ffprobe/yt-dlp, Bash/PostgreSQL 16 client và backup scripts. Backup của Worker dùng PV Retain riêng ở `/opt/marketingaz/backups/k3s/worker`, mount `/app/backups`. Các release DB dumps ở thư mục cha vẫn được giữ riêng. Tệp khóa backup tại đường dẫn cấu hình cũ không tồn tại khi kiểm tra; khóa riêng cho **backup mới** được tạo trong volume Worker, mode 0600. Bản phục hồi cục bộ: `C:/Users/xuan Luong/.ssh/aibeego-dev-backup-encryption-20261214`, ACL chỉ cho tài khoản người dùng. Chưa thực hiện backup offsite/restore drill; log pg_restore --list chỉ xác nhận mục lục archive.

Cloudinary chưa được tích hợp; ảnh/file tiếp tục dùng storage nêu trên. Mở rộng sang nhiều node cần kế hoạch storage khác. HPA/replicas trên một VPS không thay thế HA cho cả VPS.

## Bằng chứng kiểm thử

| Bộ kiểm tra | Kết quả | Cleanup | Báo cáo |
|---|---|---|---|
| CI: contract, regression, proxy và 4 image packaging | 68/68 PASS, 8 suite | 8/8 PASS | GitHub run 49245062369; Test Lab 4329 |
| Header qua Traefik thật | 1/1 PASS | PASS | Test Lab 4332, run `291d227f5179` |
| Web thật trong namespace cô lập: readiness, thay Pod, HPA scale up/down | 4/4 PASS | PASS | Test Lab 4332, run `d96651d97b82` |
| Public smoke sau CD | **FAILED: 4 PASS, 1 FAILED** | **PASS** | Test Lab 4332, run `98ddec34826b` |

Test Lab CI: http://127.0.0.1:4329. Test Lab K3s thật: http://127.0.0.1:4332.

Public SMOKE-01 đến SMOKE-04 PASS: HTTPS/HTML/API; digest và commit chạy đúng; HPA có metrics; DB/Redis/Worker healthy; 8 mẫu file cũ giữ checksum và đọc được từ Pod; HRM generic URL trả 403, private image thiếu xác thực trả 401; JS assets 200; sticky Secure/HttpOnly và Socket.IO session được đóng, kiểm lại trả unknown-session.

SMOKE-05 **FAILED được giữ nguyên**: `social_network_pg_backup` của ứng dụng khác đã có restartCount=20 trong baseline trước cutover và tiếp tục tự restart. Log: `/bin/sh: can't open '/backup-scripts/backup-loop.sh': No such file or directory`. Host mount source: `/var/www/chat_thegioi_usr14/data/www/zoface/infra/backup`. Kiểm tra yêu cầu StartedAt/restart count không đổi đã bắt đúng thay đổi này. Image ID, mount và 20 volume Docker vẫn khớp; các workload aibeego không lỗi. Bộ 5 smoke không được đánh dấu PASS tổng thể. Chưa thay đổi service/script của ứng dụng khác đó.

Lượt smoke trước `d1ef0dbaf7cb` còn fail cookie vì fixture tái dùng cookie jar từ health requests; đã tách cookie jar mới cho case Socket.IO, giữ nguyên yêu cầu Secure/HttpOnly và giữ bằng chứng lỗi cũ. Các lượt `deb92d23bbb9` và `98ddec34826b` có 4 case ứng dụng PASS, 1 case diện rộng VPS FAILED như trên; cleanup fixture Socket.IO đều PASS.

HPA load test dùng namespace riêng, Web image thật, không có business credentials, egress bị giới hạn; HPA fixture scale-down window 30 giây để test có giới hạn, production là 300 giây. Không ghi fixture vào DB website hoặc restore DB để cleanup. Các test OAuth consent, gửi email/tin nhắn, thanh toán, provider live và full business E2E chưa chạy; catalog case thiết kế không được tính là đã thực thi.

## Dung lượng và dữ liệu vận hành

Snapshot cuối còn **36.85 GiB khả dụng**, reserved ext4 giữ **5%**. HĐH vẫn thấy block device 100 GiB tại thời điểm kiểm tra, chưa ghi nhận phần 20 GiB dự kiến bổ sung. Docker báo build cache từ 29,9 GB về 0 sau đợt bảo trì/restart; thao tác native prune trong lượt này trước đó trả 0 byte, nên không quy kết toàn bộ phần tăng dung lượng cho lệnh prune đó.

Trong lượt chuẩn bị đã dọn khoảng 1.048.354.816 byte cache tái tạo: Gradle distributions không dùng, Webpack build cache không có tiến trình tham chiếu và APT metadata/download cache. Giữ source, khóa, snapshots/history công cụ, DB, uploads và image Docker đang chạy. Các image K3s staging không còn dùng được gỡ bằng công cụ CRI, giữ Docker fallback.

Bằng chứng cục bộ nằm trong `tmp/`: `k3s-final-state-20261214.json`, `k3s-cutover-result.json`, `k3s-cd-success-49245062369-attempt3.log`, `gha-k3s-release-49245062369/`, `k3s-live-test-lab/`. Bản archive cấu hình vận hành đã chọn: `k3s-ops-config-20261214.tar.gz` (không gồm kubeconfig, runtime Secret, private key, encryption key hoặc dữ liệu DB/uploads).

Tái chạy kiểm tra live: chạy `node tmp/k3s-live-lab-server.cjs` nếu server 4332 chưa mở, rồi đặt TEST_LAB_PORT=4332 và dùng `node scripts/test-lab/run.cjs k3s-live-smoke`. Các file `tmp/k3s-live-*.py` chứa input, expected, thao tác và finally cleanup. Giữ các báo cáo FAILED khi tái kiểm tra.

Nguồn vận hành: [K3s requirements](https://docs.k3s.io/installation/requirements), [K3s configuration](https://docs.k3s.io/installation/configuration), [ext4 reserved blocks](https://man7.org/linux/man-pages/man8/tune2fs.8.html).
