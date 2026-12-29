# Báo giá Content SEO — 13/12/2026

Chỉ sửa `PricingPlanOverview`: Basic 30, Pro 120, VIP 500 bài/tháng trên thẻ gói và bảng so sánh;
giải thích viết AI, hàng loạt, tối ưu và WordPress, quota dùng chung tổ chức, reset tháng Việt Nam.
Giữ giá, credits, Auto Post, mã checkout và các quyền lợi khác.

`capture.py <local|test|native>` đọc runtime hiện tại, giữ dữ liệu nhạy cảm trong `tmp/`.
`build.py <mode>` bundle riêng component từ source bằng esbuild, dựng CSS scoped và vá ranh giới
component trong pricing chunk đang active. Không full build toàn bộ working tree có thay đổi khác.
Manifest ghi hash source, artifact, static baseline. Chunk mới và webpack runtime mới đổi hash;
mọi static file cũ được đối chiếu giữ nguyên byte để các tab đang mở tiếp tục tải được asset.

Gate Test Lab: `node scripts/test-lab/run.cjs seo-pricing-<mode>` — 7 case compiled UI/API fixture.
Chỉ phát hành sau khi case và cleanup đều PASS. Native candidate chạy loopback4342; Docker local4340,
test4341. Browser riêng, không dùng tài khoản người dùng, không tạo đơn hàng thật.

`rollout.py local` chạy trên host; `rollout.py test` chạy trên VPS aibeego.com.
Chỉ recreate service web bằng Compose, giữ environment, mounts theo nội dung, ports và command;
API/worker/DB/Redis giữ nguyên ID. File override test ổn định tại `.codex-releases/content-seo-pricing-20261213`;
local tại `tmp/content-seo-pricing/local`, cần giữ thư mục này cho Compose/rollback.
Đọc đường dẫn Compose thật từ labels, không thay bằng file mặc định suy đoán.

Web chính dùng PM2, không dùng Docker9999. `native-rollout.py` chạy tại
`/tmp/content-seo-pricing-native/rollout.py`, chỉ copy phần .next thay đổi và reload web48.
Đối chiếu app-build-manifest với bản capture trước khi phát hành; giữ PID API và worker.
Backup `.codex-releases/content-seo-pricing-20261213` cho rollback; không sửa env hay DB.

Sau phát hành chạy `seo-pricing-<mode>-deployed` qua đúng URL; expected không đổi.
Rollback: thêm `--rollback` vào rollout tương ứng. Cần snapshot mới nếu môi trường đã có release tiếp theo.

Một lần phát hành test tự rollback vì đối chiếu danh sách mounts theo thứ tự. Đã xác nhận độc lập
cùng type/source/destination/read-only/propagation, env, ports, image cũ và ID service khác trước khi
`rebase-after-rollback.py` ghi baseline mới; bản cũ được giữ riêng. So sánh mounts hiện theo nội dung,
không dựa vào thứ tự Docker trả về. Oracle UI không thay đổi. Báo cáo giữ các lượt FAILED trước đó.
