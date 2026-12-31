# Hạng mục 1 — ranh giới Local / DEV / Production

Yêu cầu chốt trước sửa: Local `http://localhost:8080`; DEV `https://aibeego.com`; production `https://marketingautoaz.com`. Nhánh/pipeline DEV chỉ nhắm DEV. Luồng production tách riêng, thao tác thủ công, không mặc định URL hoặc đường dẫn của DEV. Không đổi runtime, DNS, key, OAuth/App Review, DB/Redis/uploads hay giao diện ứng dụng.

CDN dự kiến: DEV `https://cdn-dev.aibeego.com`; production `https://cdn.marketingautoaz.com`. `https://cdn.aibeego.com` là hostname tương thích cũ, không tự thay URL đã lưu hoặc đổi default SDK trong hạng mục này. Kích hoạt B2 và kiểm chứng tài nguyên VPS thật thuộc các hạng mục sau.

| Case | Input cố định | Expected trước chạy |
| --- | --- | --- |
| ENV01 | Manifest môi trường | Đúng ba môi trường/origin; DEV namespace aibeego-dev, production không dùng renderer DEV |
| ENV02 | CLI dev, bỏ trống các URL override | Xuất app/API https://aibeego.com và WS wss://aibeego.com; không ghi credential |
| ENV03 | DEV override app/API/WS sang marketingautoaz.com, localhost hoặc CDN prod | Từ chối từng cấu hình trước build/deploy |
| ENV04 | Production + /srv/aibeego-production/repo, /srv/aibeego-production/runtime, ref main | Domain marketingautoaz.com; GitHub outputs đúng, không fallback đường dẫn DEV |
| ENV05 | Production thiếu đường dẫn, URL DEV, ref dev; environment staging | Từ chối; không truy cập VPS/DB/DNS |
| ENV06 | Renderer DEV nhận origin/host production hoặc namespace production | Từ chối tất cả dù các phần khác hợp lệ |
| ENV07 | Renderer DEV cấu hình fixture đúng, bốn digest a*64 | Render ba Deployment; Ingress chỉ hostname DEV đã khai báo |
| ENV08 | YAML workflow DEV và gói fixture chứa environments.json + render.py + release.py; config DEV/digest a*64 | Chỉ nhánh dev, GitHub environment dev cho build/deploy, activation gate; build lấy URL từ validator; renderer chạy từ bundle độc lập vẫn xuất đúng ba Deployment và hostname DEV |
| ENV09 | YAML workflow production | Chỉ manual production; build/deploy đúng environment, không fallback aibeego.com/đường dẫn DEV; build và deploy dùng cùng contract, SHA lấy từ checkout thật |
| ENV10 | Bash --check-environment với bốn bộ cấu hình; date/git/docker/curl giả ghi log và luôn dừng nếu bị gọi | Cấu hình hợp lệ trả0; sai/missing trả khác0; không gọi các chương trình thao tác hệ thống, không ghi ngoài fixture |
| ENV11 | Tài liệu storage, runbook, báo cáo, tài liệu môi trường | Đúng website DEV/production, CORS DEV đúng, Cloudflare đúng zone, nhánh dev không được mô tả là triển khai production; giữ snapshot/bằng chứng lịch sử |
| ENV12 | YAML parse, bash -n, baseline source/runtime | Cú pháp hợp lệ; toàn bộ app/shared/.env/OAuth và service hiện hữu giữ nguyên |

Setup: snapshot runtime container và hash source/compose/.env, chụp các file thuộc scope trước sửa; fixture trong thư mục TEMP riêng theo runID. Test gọi Node/Python/Bash thật; SSH, kubectl, GH Actions/cloud deployment không thực thi. Bash có command-spy chứng minh không gọi date/git/docker/curl ở chế độ kiểm tra. Input, expected, actual và PASS/FAILED ghi từng bước qua Test Lab.

Finally kể cả khi assertion lỗi: xóa đúng thư mục fixture đã kiểm resolved path; kiểm chứng không còn fixture và source/runtime baseline giữ nguyên. Cleanup báo riêng, không nhận cả lượt thành công nếu cleanup chưa PASS. Không restore DB website. Sau ENV01..12 PASS + cleanup PASS mới chạy hồi quy K3s hiện hành trong workspace (25 case); 33 case từng được báo ở bản CI cô lập `tmp/fix-dev-ci-deploy` không tự coi là đã chạy trên source hiện tại. Chưa chạy GitHub/VPS/DNS/B2 thật; chưa xác minh DB/Redis/PVC vật lý tách DEV/production.
