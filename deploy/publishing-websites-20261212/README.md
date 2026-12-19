# Thêm website đa nền tảng — local 12/12/2026

Đã triển khai tại [Cài đặt → Website xuất bản → Xuất bản](http://localhost:8080/settings?tab=websites#publishing).

Popup có bộ chọn WordPress, Shopify, Haravan, Webcake, Wix, Webflow, Sapo và Website khác. Ngoài WordPress, hệ thống lưu URL để quản lý; không yêu cầu hoặc lưu mật khẩu/token và không tuyên bố đã tích hợp đăng tự động. WordPress tiếp tục dùng Application Password và các luồng plugin hiện có. Không thêm connector Shopify/Haravan/Webcake/Wix/Webflow/Sapo trong release này.

Chỉ nút X đóng popup. Bấm nền tối, Escape, lưu thành công hoặc lỗi đều không đóng. Bỏ nút Cancel; khóa X trong lúc request lưu/kiểm tra đang chạy. Lưu mới thành công chuyển form sang sửa cùng ID, ngăn tạo trùng khi bấm Lưu tiếp. Credential được xóa khỏi ô sau khi lưu; sửa WordPress để trống giữ credential cũ. Popup có nhãn accessible, giữ focus bằng Tab, trả focus khi đóng, khóa cuộn nền và cuộn nội dung trên mobile.

API cho phép thiếu credential đối với website ngoài WordPress; WordPress vẫn bắt buộc Application Password khi tạo. Các website lưu URL dùng trạng thái `warning` và mô tả đăng thủ công, không đánh dấu `connected` chỉ từ việc URL hợp lệ. Các bước cập nhật/kiểm tra lại cũng giữ quy tắc đó; kiểm tra chủ sở hữu và kiểm tra URL hiện hữu vẫn được áp dụng. Không migration hoặc thay đổi schema.

## Artifact và phạm vi

- Web: `aibeego-web:local-publishing-websites-20261212`, ID `sha256:05b678c433cdcd1a1df6b40ec32e81d34ca542cc3daee166f56f85101c3f1fd7`.
- API: `aibeego-api:local-publishing-websites-20261212`, ID `sha256:486e9c3b0c45ae14f32dacfc8b61436f1440cef1233a662b7d4b1d8aec0def73`.

Đóng gói trên image đang chạy, không build/deploy toàn bộ working tree đang có các thay đổi khác. Trong lúc thực hiện, web có release khác; baseline được cập nhật sang image mới `sha256:e1fa9bb42fa31cd155a991bc4bce6a48050d4e71aef87af2e2981d8357a046b5` và build/test lại. Nội dung MAZ SEO của baseline mới được giữ.

Chỉ thay render boundary `PublishingSection` trong trang Settings. Giữ byte của toàn bộ 232 file static cũ, tạo chunk mới có tên mới và cập nhật reference. API chỉ thay bốn method liên quan publishing trong service, danh sách ID nền tảng và decorator credential của Create DTO; 1.263 file API khác giữ nguyên checksum. Bản đồ source/artifact nằm trong `release-manifest.json` được tạo khi build.

`apply-local.py` giữ nguyên environment, cổng, command/entrypoint và mount hiện tại; chỉ recreate web/API. Worker, nginx, PostgreSQL và Redis giữ nguyên container ID. Không chạy migration, restore hay ghi fixture vào DB website. HTTP `/login`, `/api/v1/health`, `/api/v1/ready` trả 200; `/api/v1/seo-settings/bootstrap` không xác thực trả 401. Web/API sau triển khai có restart count 0.

## Test Lab

[Báo cáo web](http://127.0.0.1:4318), evidence `tmp/test-lab/<runId>/`.

| Suite | Lượt cuối | Case | Test | Cleanup |
| --- | --- | ---: | --- | --- |
| Compiled API + Nest HTTP | `de6efdc1d36d` | 8 | PASS | PASS |
| Chromium trên image production riêng | `e6e53271b977` | 8 | PASS | PASS |
| Chromium trên web local sau triển khai | `b03cb965db26` | 8 | PASS | PASS |

API test dùng Prisma trong bộ nhớ và WordPress response fixture trong container không có mạng ngoài. Guard thật chạy với Passport strategy riêng của test, không kiểm tra ký JWT production. Browser dùng API fixture, không lưu website thật hoặc publish lên website khách hàng. Có input/expected/actual và teardown riêng từng case, xác nhận container/network/browser/cổng về baseline. Sau triển khai kiểm tra HTTP health thật bằng script rollout. Không xác nhận đăng bài thực tới WordPress/provider thật hoặc connector ngoài WordPress.

Các lượt lặp lại không được cộng thành contract mới; không tuyên bố đã chạy 618 case thiết kế. Lượt API trước đó `796af3fd2192` cũng PASS nhưng artifact cuối được chạy lại sau rebase.

Giữ các lượt FAILED trong lịch sử: `967e701d59ef` thiếu đường dẫn Playwright trước setup (cleanup được recovery xác nhận, test vẫn FAILED); `72dd717b2974` cấu hình network QA không truy cập được cổng candidate; `b5b57648a156` selector nút Thêm website bị ký tự dấu cộng đưa vào accessible name, candidate của riêng test được dừng để kết thúc lượt lỗi; đã đánh dấu dấu cộng là trang trí bằng aria-hidden; `5cdb0bfd9178` user runtime của image mới khác image cũ, đã giữ đúng user root của baseline mới. Các lượt này đều có cleanup PASS, không đổi expected/fixture để tạo PASS.

## Chạy lại và quay lại

```powershell
node scripts/test-lab/run.cjs publishing-websites-api
node scripts/test-lab/run.cjs publishing-websites-ui
node scripts/test-lab/run.cjs publishing-websites-local-ui
python deploy/publishing-websites-20261212/apply-local.py --rollback
```

Rollback giữ dữ liệu và dùng hai tag `aibeego-web:before-publishing-websites-20261212`, `aibeego-api:before-publishing-websites-20261212`. Script phát hành chỉ dành cho baseline đã chụp; release mới phải chụp lại baseline, build và test lại. Snapshot runtime riêng dưới `tmp/publishing-websites-20261212/runtime-private.json` chứa biến môi trường bí mật, không commit hoặc chia sẻ. `rollout.json` ghi bằng chứng triển khai và health; YAML runtime chỉ chứa tham chiếu environment, không chứa giá trị secret.
