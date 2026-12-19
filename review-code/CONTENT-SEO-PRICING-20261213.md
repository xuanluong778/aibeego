# Bổ sung Content SEO vào báo giá — 13/12/2026

Đã cập nhật và phát hành trang `/pricing` trên marketingautoaz.com, aibeego.com và local:8080.

| Gói | Content SEO mỗi tháng | Giá 1 tháng hiện tại, giữ nguyên |
|---|---:|---:|
| Basic | 30 bài | 399.000đ |
| Pro | 120 bài | 800.000đ |
| VIP | 500 bài | 1.799.000đ |

Hạn mức xuất hiện trên thẻ từng gói và ngay trong bảng so sánh mặc định. Thêm phần giải thích
viết bài AI, viết hàng loạt, tối ưu nội dung và đăng WordPress qua MAZ SEO. Quota SEO dùng chung
trong tổ chức/các website, làm mới đầu tháng theo giờ Việt Nam; bài lỗi không tính, viết lại toàn bài
tính một lượt. Gói 6/12 tháng vẫn có hạn mức theo tháng.

Quota SEO được trình bày riêng với lượt đăng Auto Post 100/500/2000. Giữ giá, credits,
quyền lợi tài khoản, ưu đãi kỳ hạn và mã checkout. Các hạn mức đã được backend thực thi ở release
MAZ SEO 1.5.2 trước đó; lần này chỉ bổ sung phần báo giá.

## Phạm vi phát hành

Source sản phẩm: `apps/web/src/components/billing/pricing-plan-overview.tsx`.
Build riêng component và CSS scoped; vá đúng component trong pricing chunk đang active của từng
runtime. Đây không phải full application build. Asset mới có hash mới; toàn bộ static asset cũ
được đối chiếu giữ nguyên byte. Không mang các thay đổi source khác trong working tree vào release.

- Local/test: chỉ thay image web; giữ environment, mounts, ports và ID API/worker/DB/Redis/nginx.
- Web chính: PM2 web48, cập nhật 5 file `.next`; giữ PID các process còn lại.
- Không migration DB, không sửa env, không cập nhật plugin WordPress hay cấp kết nối mới.
- HTTP `/pricing`, `/login`, `/api/v1/health`, `/api/v1/ready`: 200 trên cả ba môi trường sau phát hành.

Source SHA256: `34dcae61cbf386133ed788b1dcb7d25c3807af650800b1279d01bbced3896283`.
Hướng dẫn build/rollback: `deploy/content-seo-pricing-20261213/README.md`.

## Kiểm thử thực tế

Báo cáo web: http://127.0.0.1:4318. Mỗi suite có cùng 7 case, input/expected được đặt trước
khi chạy: quota trên thẻ, bảng so sánh SEO/Auto Post, giá/kỳ hạn 1/6/12 tháng,
mã checkout, mô tả và quyền lợi cũ, responsive 320–1440px, lỗi JS/ảnh desktop/mobile.

| Suite | Run ID | Case | Kết quả | Cleanup/baseline |
|---|---|---:|---|---|
| seo-pricing-local | 18145c06fb57 | 7/7 | PASS | PASS |
| seo-pricing-test | ef5898463bd0 | 7/7 | PASS | PASS |
| seo-pricing-native | 5b79bf850fcb | 7/7 | PASS | PASS |
| seo-pricing-local-deployed | 10314e34daa0 | 7/7 | PASS | PASS |
| seo-pricing-test-deployed | 84758f3766f0 | 7/7 | PASS | PASS |
| seo-pricing-native-deployed | 11676c25f4ae | 7/7 | PASS | PASS |

API, danh tính và đơn thanh toán là fixture được chặn trong browser riêng; không tạo đơn thật,
không ghi DB website hoặc gọi provider trả phí. Có kiểm tra riêng browser đóng, container/network
theo label bị xóa, tunnel và cổng trở về baseline; candidate native kiểm tra thêm cổng 4342 trên VPS.
Không tuyên bố đã chạy toàn bộ thiết kế 688 case hoặc kiểm chứng giao dịch ngân hàng thật.

Ảnh thực tế sau phát hành web chính:

![Ba gói có Content SEO](../tmp/test-lab/11676c25f4ae/pricing-cards.png)

Các lượt lỗi vẫn được giữ: `d2be61452597` không khởi động được sandbox Docker internal trên máy
local, chưa chạy case, cleanup PASS; `13bcb21fc12f` chạy nhầm lúc site test đã tự rollback về bản cũ,
4 case FAILED/3 PASS, cleanup PASS. Đã chạy lại toàn bộ suite sau phát hành thành công, không thay
expected để nhận bản cũ là PASS.

Lần phát hành test đầu tự rollback do Docker đổi thứ tự danh sách mounts. Đã kiểm chứng riêng
type/source/destination/read-only/propagation, image cũ, env, ports và ID service khác đều giữ nguyên;
sửa bước đối chiếu theo nội dung thay vì thứ tự. Lưu baseline cũ và bằng chứng rollback riêng,
không restore DB để dọn dữ liệu.
