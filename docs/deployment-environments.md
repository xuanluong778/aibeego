# Mô hình môi trường AiBeeGo

Nguồn cấu hình chuẩn: [deploy/environments.json](../deploy/environments.json).

| Môi trường | Website / API public | WebSocket | CDN dự kiến | Đích triển khai |
| --- | --- | --- | --- | --- |
| Local | http://localhost:8080 | ws://localhost:8080 | Giữ lưu đĩa local | Docker local hiện hữu |
| DEV | https://aibeego.com | wss://aibeego.com | https://cdn-dev.aibeego.com | Workflow dev, namespace aibeego-dev khi K3s đã được xác minh |
| Production | https://marketingautoaz.com | wss://marketingautoaz.com | https://cdn.marketingautoaz.com | Workflow production riêng, không dùng renderer DEV |

`NODE_ENV=production` là chế độ tối ưu Node/Next.js, được dùng cả khi build cho DEV; nó không xác định website nào là production.

## Phạm vi hạng mục 1

Chuẩn hóa tài liệu, cấu hình mẫu và kiểm tra đích build/deploy trong workspace. Không push GitHub, chạy workflow, SSH/kubectl, đổi DNS, bật B2, thay Secret hoặc chỉnh OAuth/Facebook App Review. Không sửa giao diện hay source ứng dụng. Test contract offline không chứng minh hạ tầng VPS đã vận hành K3s hoặc dữ liệu DEV/production đã tách vật lý.

## Luồng DEV

- `.github/workflows/deploy-dev-k3s.yml` chỉ nhận nhánh `dev`; build/deploy dùng GitHub environment `dev`.
- Validator lấy URL từ manifest và từ chối override sang localhost hoặc marketingautoaz.com. Build dùng chính outputs đã xác nhận.
- Job deploy chỉ chạy khi repository variable `K3S_DEV_ENABLED=true` (job-level điều kiện được xét trước khi vào GitHub environment). Hạng mục này không thay đổi giá trị đó.
- Renderer chỉ chấp nhận `https://aibeego.com`, namespace `aibeego-dev` và hostname DEV đã khai báo. Gói release mang theo manifest chuẩn.
- Các biến `DEV_GOOGLE_CLIENT_ID`, OAuth/provider keys hiện hữu giữ nguyên, không sao chép credential production sang DEV.

## Luồng production

- `.github/workflows/cd.yml` chỉ chạy thủ công với environment `production`, tách khỏi workflow DEV.
- Build và deploy đều đọc GitHub environment `production`. URL mặc định từ manifest là marketingautoaz.com; override sang aibeego.com bị từ chối.
- `git_ref` nhận `main`, release tag `v...` hoặc commit SHA đủ40 ký tự; không nhận nhánh `dev`. SHA image/release lấy từ checkout thực tế.
- Bắt buộc khai báo `VPS_REPO_DIR`, `VPS_DOCKER_DIR` là đường dẫn Linux đã được xác minh ở production. Không dùng fallback đường dẫn cũ của DEV. Các tên đường dẫn không đủ chứng minh máy chủ/dữ liệu thuộc môi trường nào.
- `deploy-production.sh --check-environment` kiểm tra vai trò/domain/đường dẫn rồi thoát trước date/git/Docker/backup. Đây là kiểm tra cấu hình, không kiểm tra VPS thật.
- Các Secret SSH/registry/OAuth và environment protection hiện có không được thay đổi trong hạng mục này. Chưa có thao tác phát hành production.

## CDN và storage

CDN production mới là kế hoạch cấu hình, chưa phải DNS đã tạo. `https://cdn.aibeego.com` vẫn được giữ làm hostname tương thích cũ trong SDK hiện hữu; không thay URL đã lưu hoặc sửa default runtime ở hạng mục1. Khi triển khai B2, phải cấu hình `STORAGE_PUBLIC_CDN_URL`/`NEXT_PUBLIC_CDN_URL` và nghiệm thu allowlist/Next Image trên đúng môi trường trước khi chuyển URL dữ liệu.

Zone Cloudflare DEV là `aibeego.com` (`cdn-dev`); zone production là `marketingautoaz.com` (`cdn`). Tạo rule riêng cho từng zone và chỉ tài nguyên public được cache. Bucket/key/prefix DEV và production phải riêng. Local hiện giữ `STORAGE_DRIVER=local` cho đến hạng mục kích hoạt B2.

## Việc còn phải xác minh ở hạng mục2

- DEV aibeego.com đang chạy Docker/PM2 hay K3s; đúng VPS/context/namespace và GitHub environment hay chưa.
- DB/Redis/PVC/uploads/bucket/key có riêng cho DEV/production không. `deploy/k3s/dev.example.json` có đường dẫn legacy mang tên marketingautoaz.com; đó là tên filesystem lịch sử, không chứng minh thuộc DEV hay production. Không áp dụng file mẫu trước khi xác minh.
- Kiểm tra Secret tồn tại đúng môi trường mà không in giá trị; giữ nguyên Facebook App Review/OAuth trên marketingautoaz.com.
- B2/CDN thật, migration canary/rollback và kiểm thử website thật thuộc các hạng mục sau. Gate AUTOSAVE_SCRIPT còn được báo chưa PASS phải được phân loại riêng; không tự đổi kết quả cũ.

## Kiểm tra cấu hình không triển khai

```powershell
node deploy/environment-contract.cjs dev
# Production cần VPS_REPO_DIR/VPS_DOCKER_DIR đã xác minh; không tạo thư mục/VPS bằng lệnh này.
node deploy/environment-contract.cjs production
```

Test Lab hạng mục1: `node scripts/test-lab/environment-boundaries-server.cjs`, cổng4453; đặt `$env:TEST_LAB_PORT='4453'` và chạy `node scripts/test-lab/run.cjs environment-boundaries`, sau PASS/cleanup PASS mới chạy `node scripts/test-lab/run.cjs k3s-deploy-contract`. Không nhận các test offline thành nghiệm thu cloud hoặc toàn bộ test design.
