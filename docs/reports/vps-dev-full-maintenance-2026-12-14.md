# Tối ưu dung lượng tổng thể VPS dev — 14/12/2026

## Kết quả

VPS `116.118.45.72` / alias `webauto-vps`.

| Chỉ số | Trước đợt tổng thể | Sau đợt tổng thể |
| --- | ---: | ---: |
| Dung lượng khả dụng (`statvfs`) | 5.0053 GiB | 6.5961 GiB |
| Số byte khả dụng | 5.374.451.712 | 7.082.475.520 |
| Mức tăng khả dụng | — | **1.708.023.808 byte ≈ 1,59 GiB** |
| `df -h /` | khoảng 95% sau đợt đầu | **93%**, trống khoảng **6,6 GiB** |

Tính cả đợt trước đã dọn 4 bản Cursor Server cũ, dung lượng trống đã tăng từ
khoảng **3,3 GiB lên 6,6 GiB**. Không cộng dung lượng logical của cache/image
dùng chung để tuyên bố dung lượng đã thu hồi; số trên là mức tăng đo trực tiếp,
có tính cả phần đã dùng cho backup DB mới và archive lịch sử build.

Đối chiếu độc lập: **37 container giữ nguyên ID, image, trạng thái, restart count,
health và mounts**; giữ nguyên toàn bộ image/tag và 40 Docker volume. Đây là đối
chiếu runtime metadata, không phải kiểm thử đầy đủ nghiệp vụ hoặc so sánh dữ liệu
DB đang phát sinh giao dịch.

## Những việc đã thực hiện

| Nhóm | Thao tác và kết quả |
| --- | --- |
| Backup DB trước bảo trì | Tạo dump mới khoảng 16 MiB, đọc được mục lục bằng `pg_restore --list`; không restore DB |
| pnpm 9 / store v3 | Native `store prune`: bỏ metadata cache, 193 file và 4 package không được tham chiếu |
| pnpm 12 / store v11 | Native `store prune`: bỏ 518 file / 53.302.033 byte và 7 package không được tham chiếu |
| npm / apt | Chạy native cache clean; giữ package/công cụ đang cài và dependency của ứng dụng |
| Next.js build cache | Dọn khoảng 882 MiB tại `.next-chatbot-toggle/cache`, cùng hai cache nhỏ ở checkout Aibeego; giữ output server/static và source |
| Prisma / TypeScript / npx | Dọn cache cũ không có tiến trình tham chiếu, lần lượt khoảng 85,6 / 15,7 / 42,6 MiB allocated |
| Log đã xoay vòng | Dọn **681 file quá 30 ngày**, khoảng 5,96 MB logical; không xóa file log đang mở |
| Journal | Vacuum archive quá 30 ngày trả `0B`; không tính là đã giải phóng thêm |
| Backup triển khai cũ | Nén và đối chiếu đầy đủ **40.322 mục**; khoảng **755 MiB → 283 MiB** |
| Lịch sử Docker build | Lưu **25 record cũ** vào archive rồi bỏ record tương ứng khỏi history; còn 25 record trên Docker, trong đó giữ nhóm gần đây |
| Docker build cache | Native prune hoàn tất nhưng thu hồi **0B**; Docker vẫn đánh dấu 100 cache record chưa thể thu hồi |

Cache mới hoặc đang được process tham chiếu được giữ lại. Các thao tác xóa cache
được kiểm tra đường dẫn tuyệt đối, không theo symlink, không xóa root của một
mount đang dùng. Không xóa source/Git worktree, dữ liệu ảnh, tài liệu, volume,
image quay lui hoặc thư viện runtime đang sử dụng.

## Backup sau tối ưu

Các file mới/lưu lại đều mode **0600** trên VPS:

| File dưới `/opt/marketingaz/backups/` | Nội dung |
| --- | --- |
| `maintenance-pre-cleanup-20261214T042012Z.dump` | DB dump mới, 16.825.441 byte; chỉ xác minh mục lục, chưa diễn tập restore |
| `github-pull-run-f49f794-20261129.tar.gz` | Toàn bộ backup triển khai cũ, 296.287.755 byte; giữ cả dump DB bên trong |
| `docker-build-history-20261214T043052Z.dockerbuild` | 25 build record cũ, 370.359 byte; metadata/log/build outputs xuất bằng Docker |

Archive triển khai được đối chiếu với manifest từ thư mục gốc: tên mục, loại mục,
mode, symlink target và SHA-256 nội dung của từng file. Hard link được kiểm tra
bằng checksum của target đã xác minh trong cùng archive, theo luồng tuần tự.
Xác nhận source không thay đổi trong lúc xử lý; chỉ bỏ thư mục chưa nén sau khi
archive đã hoàn tất kiểm tra. Không xóa một bản DB backup duy nhất vì chỉ dựa vào
ngày tháng hoặc tên file. Các bản dump standalone có sẵn được giữ lại.

SHA-256 archive triển khai:
`d3a32b2b17b94b352fad5e4b0219b3aab685cccaa2284f2a4ae2647304bd6539`.

SHA-256 archive build history:
`1ba0393d4a8b5b18d22dcb0bfd2a67ab3a83e4863ff1cf5b0d7af14bb127057a`.

Muốn dùng lại bản triển khai cũ cần giải nén archive vào thư mục phục hồi riêng,
đối chiếu trước khi áp dụng. Không giải nén đè website hoặc tự restore DB để dọn
bảo trì. Các archive có cấu hình/dữ liệu riêng; không commit hoặc công khai.

## Phần còn chiếm dung lượng và được giữ lại

- Docker báo khoảng **29,9 GB build cache**, `Reclaimable=false`. Đã thử GC qua
  Docker, gồm sau khi lưu/bỏ history cũ, vẫn trả `0B`. Không xóa trực tiếp snapshot,
  containerd lease hoặc database metadata để ép thu hồi.
  Chẩn đoán chỉ đọc thêm: Docker 29.7.1 dùng containerd image store trên socket
  `/run/containerd/containerd.sock`; metadata BuildKit vẫn tồn tại, không rỗng.
  Chưa có bằng chứng đủ để phân loại lease nào là orphan và được phép xóa.
  `LiveRestore=false`, nên không tự restart daemon trên VPS đang chạy nhiều app.
- Docker có khoảng 3,1 GB image không gắn container; chúng vẫn được giữ theo yêu
  cầu trước đó vì có image rollback/QA. Không chạy image/volume/system prune.
- `/var/lib/docker/containers` khoảng 500 MiB log hiện tại; không truncate log file
  đang do Docker quản lý hoặc recreate container chỉ để thay logging driver.
- Hai swap file tổng 8 GiB đang có dữ liệu sử dụng; không swapoff/xóa/thu nhỏ.
- Các checkout/worktree cũ vẫn có source, `.git`, env và artifact; không coi tên cũ
  là bằng chứng có thể xóa. Chỉ dọn cache build đã xác định.
- Lịch sử chỉnh sửa và snapshots của IDE, hồ sơ trình duyệt, SDK và công cụ đang
  cài được giữ lại.
- ext4 đang có 1.310.532 reserved block × 4.096 byte, khoảng 5 GiB. Đây là vùng
  dự phòng của filesystem, không phải file rác. Không đổi tham số filesystem để
  tăng số khả dụng hoặc làm vượt ngưỡng triển khai.

VPS vẫn dưới ngưỡng khả dụng 10 GiB của bộ phát hành K3s đã chuẩn bị. Chưa cài
K3s, chuyển traffic, restart Docker hoặc sửa cấu hình các ứng dụng đang chạy.
Để thu hồi sâu phần cache bị Docker ghim cần một bước chẩn đoán/bảo trì riêng;
không đánh đổi image/data đang giữ chỉ để đạt số dung lượng mong muốn.

## Kiểm chứng qua Test Lab

```bash
node scripts/test-lab/run.cjs vps-dev-space-verify
```

[Báo cáo web local](http://127.0.0.1:4318), run **`40bc32284b91`**:
**5/5 PASS; cleanup PASS**.

1. Container giữ nguyên theo baseline chụp trước đợt tổng thể.
2. Toàn bộ image/tag và volume giữ nguyên.
3. Archive backup còn đúng checksum/inventory đã đối chiếu source; DB backup mới
   đọc được mục lục. Không diễn tập restore hoặc kiểm logic dữ liệu DB.
4. `statvfs` sau tối ưu lớn hơn baseline trước tối ưu; ghi rõ số byte thực tế.
5. Archive build history còn đúng checksum, giữ ít nhất 15 record gần đây và
   native prune hoàn tất. `0B` được ghi đúng là không thu hồi thêm cache.

Các check chỉ đọc qua SSH, có input/expected/actual; expected dựa trên hợp đồng
bảo toàn tài nguyên, baseline trước bảo trì và manifest backup đã so với source.
Không dựng baseline mới từ actual chỉ để PASS. Teardown đóng SSH và xóa snapshot
tạm local theo runId, giữ evidence gốc. Đây không phải 5 test nghiệp vụ ứng dụng,
không phải load test hoặc bằng chứng K3s/HPA đã chạy.

## Lịch sử thao tác và giới hạn evidence

Giữ riêng bằng chứng thao tác và kết quả đối chiếu trong `tmp/` (Git ignored):

- `vps-dev-full-maintenance-20261214-result.jsonl`: baseline và các bước cache/log/
  backup mới. Helper được ngắt có kiểm soát khi đang đọc lặp gzip cho hard link;
  giữ source và archive `.incomplete`. Tiến trình thoát nonzero; field COMPLETED
  trong finally của bản helper đầu **không được dùng làm kết luận toàn đợt**.
- `vps-dev-full-maintenance-20261214-interruption.json`: ghi rõ lượt bị ngắt và lý
  do chuyển sang đối chiếu tuần tự. Không chạy lại các bước dọn đã hoàn tất.
- `vps-dev-full-maintenance-20261214-resume-result.jsonl`: tiếp tục đối chiếu
  archive rồi bỏ source chưa nén sau khi hợp lệ. Bước Docker history bị lỗi cách
  chọn ref và được giữ PARTIAL; chưa xóa record khi export lỗi.
- `vps-dev-docker-cache-recovery-20261214-result.jsonl`: dùng build ID đúng API,
  export/đối chiếu archive thành công rồi mới bỏ history và chạy prune. Operation
  COMPLETED, đối chiếu metadata PASS; prune vẫn `0B`.
- `tmp/test-lab/40bc32284b91/`: evidence của 5 check chỉ đọc và cleanup riêng.

Các snapshot raw có đường dẫn cấu hình riêng, không đưa vào Git hoặc báo cáo
công khai. Không có nội dung `.env`, token hoặc DB dump trong báo cáo này.
