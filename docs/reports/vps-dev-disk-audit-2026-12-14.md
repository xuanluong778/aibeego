# Dung lượng VPS dev — 14/12/2026

**Cập nhật sau đợt tối ưu tổng thể:** dung lượng trống hiện khoảng 6,6 GiB;
xem [báo cáo tiếp theo](vps-dev-full-maintenance-2026-12-14.md). Các số liệu dưới
đây là kết quả của đợt dọn Cursor Server đầu tiên, được giữ làm lịch sử.

## Phạm vi và kết quả

Theo đính chính của chủ dự án: VPS `116.118.45.72` (SSH alias `webauto-vps`) là **dev**.
Push nhánh `dev` sẽ triển khai vào VPS này. VPS production sẽ được cung cấp riêng sau.

Đã kiểm tra đĩa và dọn đúng nhóm được chủ dự án cho phép: 4 bản Cursor Server cũ
không có tiến trình tham chiếu, cùng cache build mà Docker xác nhận không dùng.
Giữ toàn bộ image/tag, container, volume, DB, upload và backup.

| Chỉ số | Kết quả |
| --- | --- |
| CPU / RAM | 8 vCPU / khoảng 12 GB |
| Filesystem `/` | ext4, khoảng 99 GiB theo `df -h` |
| Trống trước dọn | 3.3353 GiB (3.581.263.872 byte) |
| Trống sau đối chiếu | 5.0064 GiB (5.375.598.592 byte) |
| Mức tăng trống đo được | 1.6711 GiB (1.794.334.720 byte) |
| Docker cache prune | `Total: 0B`, exit code 0 |
| Đối chiếu container | 37 container: ID, image, trạng thái, restart count, health và mounts giữ nguyên |
| Đối chiếu lưu trữ | Mọi image/tag và tên của 40 Docker volume giữ nguyên |

Đây là bảo trì dung lượng và đối chiếu runtime metadata, không phải kiểm thử đầy đủ
nghiệp vụ hoặc đối chiếu nội dung database đang có giao dịch.

## Các mục đã khảo sát

| Mục | Dung lượng hiển thị | Nhận định |
| --- | ---: | --- |
| `/var/lib/containerd` | khoảng 32 GiB | Dữ liệu image/snapshot do Docker/containerd quản lý; không xóa file trực tiếp |
| Docker build cache | khoảng 29,9 GB theo Docker | 100 record, tất cả đang `Reclaimable=false`; không coi 29,9 GB là có thể xóa ngay |
| Image không gắn container | khoảng 3,1 GB theo Docker | Có bản quay lui/QA; được giữ theo yêu cầu |
| `/var/www` | khoảng 17 GiB | Nhiều website/source checkout; cần rà phụ thuộc và Git state riêng trước khi dọn |
| `/var/www/aibeego_com_usr` | khoảng 9,7 GiB | Có repo chính, worktree và dữ liệu khác; không xóa |
| `/opt/webauto` | khoảng 5,7 GiB | Có ứng dụng khác, thư mục cache còn được bind mount vào Worker; không xóa |
| `/root/.cursor-server` trước dọn | khoảng 5,1 GiB | Chỉ dọn 4 bản server cũ; giữ bản mới nhất, extensions, settings và snapshots |
| `/var/log` / journal | khoảng 280 MiB / 48 MiB | Không phải nguồn dung lượng lớn; không dọn |
| pnpm store được khảo sát | khoảng 1,9 GiB logical | Có thể có dữ liệu dùng chung/hardlink; chưa prune |

Các số Docker, snapshot và image có thể dùng chung layer; không cộng các hàng để
ước lượng dung lượng sẽ thu hồi.

## Dọn Cursor Server

Root được kiểm tra tuyệt đối: `/root/.cursor-server/bin/linux-x64`.
Giữ bản mới nhất `0d3b96e46ce65af82ed74bc6f14883b33e1a0590`.

Đã xóa đúng bốn thư mục con:

- `0925c4b8226c56947c43f0b555fb98e187a7e020`
- `52fdf018932f1335bc6dd36acc5e33d307591920`
- `5f54c8173e5552412beb40702adac16275677fa0`
- `3eb8c13390837371c7c2f2013dc57fdbc802c750`

Trước mỗi thao tác, xác minh đường dẫn thuộc đúng root, không phải symlink, bản giữ
lại vẫn là bản mới nhất, và không có tham chiếu từ process executable/cwd/root,
cmdline, memory maps hoặc file descriptor. Dùng `shutil.rmtree` trên đúng các target
đã cho phép, không xóa theo wildcard. Client Cursor cần bản cũ có thể phải tải lại
bản server tương ứng khi kết nối sau này.

## Dọn cache Docker

Xác nhận không có build đang chạy trong build history trước thao tác. Lệnh đã chạy:

```bash
docker buildx prune --builder default \
  --filter until=168h --filter inuse=false \
  --reserved-space 5GB --min-free-space 12GB --force
```

Lệnh thành công nhưng thu hồi `0B`. Không chạy image/volume/system prune, không xóa
build history, không sửa containerd leases và không restart Docker để ép thu hồi.

## Bằng chứng thao tác và đối chiếu riêng

- `tmp/vps-dev-disk-cleanup-20261214-result.jsonl`: lượt đầu dừng trước mutation do
  template đọc health trên container không có healthcheck; không xóa target nào.
- `tmp/vps-dev-disk-cleanup-20261214-attempt2.jsonl`: baseline, bốn thao tác xóa và
  Docker prune thành công. So sánh ban đầu báo khác vì thứ tự phần tử mounts do
  Docker trả về thay đổi; các định nghĩa mount không đổi. Giữ nguyên bằng chứng đó.
- `tmp/vps-dev-disk-cleanup-20261214-verification.jsonl`: đối chiếu **chỉ đọc**, dùng
  baseline gốc và so sánh đầy đủ các định nghĩa mount như một tập không thứ tự.
  Xác nhận PASS cho mọi invariant và các target đã vắng mặt. Không chạy dọn lại để
  thay thế bước xác minh.

Không đưa các snapshot runtime có đường dẫn riêng vào Git. Các file trên nằm trong
`tmp` bị ignore. Chỉ báo cáo tổng hợp này được chuẩn bị để review.

## CI/CD dev và bước còn thiếu

Workflow `.github/workflows/deploy-dev-k3s.yml` đã đổi environment/concurrency/
activation variable/secrets/path server sang dev. Namespace `aibeego-dev`; deployer
từ chối namespace production. Cấu hình mẫu: `deploy/k3s/dev.example.json`.

Test Lab run `ff2462e7dc82`: **25/25 offline contract PASS; cleanup PASS**.
[Báo cáo web local](http://127.0.0.1:4318). Kubernetes/backup là fixture; không chạy
migration thật, load test HPA hoặc deploy cluster. Chưa push/kích hoạt workflow.

5 GiB trống hiện tại vẫn dưới ngưỡng tối thiểu 10 GiB của bộ phát hành và còn cần
chỗ cho K3s, image mới, rollback và backup. Chưa cài K3s hoặc thay traffic. Để tiếp
tục cần mở rộng đĩa hoặc chọn thêm nhóm dữ liệu sau một đợt rà soát riêng; không tự
dọn image/DB/upload/backup ngoài phạm vi đã được phép.
