# G0.3 — baseline legacy và bản vá CTA

## 1. Kết quả chấp nhận

| Test Lab suite | Run | Chức năng | Cleanup |
|---|---|---|---|
| spa-review-legacy-native | 29e972291e81 | PASS: 1 môi trường + 1 API baseline | PASS |
| spa-review-legacy-html | 083ebfdc9c78 | PASS: 1 môi trường + 1 API baseline | PASS |
| spa-review-legacy-ui | 9813598a395b | PASS: 2 nhóm renderer Chromium | PASS |

Test Lab: http://127.0.0.1:4386. Kết quả JSON tại
`tmp/test-lab-spa-review-g0/<run>.json`; từng input/expected/actual và assertion
hiển thị trên báo cáo web. Evidence/ảnh/layout/cleanup tách riêng ở
`tmp/test-lab/<run>/`.

Native và HTML: lưu/publish P1, autosave D2, owner reload đúng D2 nhưng public
giữ P1; ảnh và cấu trúc/CSS không đổi, receipt Form giữ hiệu lực. Form P1 tạo
lead đúng tenant/page/block/UTM; native giữ tag CRM, private CRM chỉ ở server.
Domain binding verified fixture resolve đúng page và canonical; unbound host403.
Chưa kiểm DNS/TLS hoặc delivery webhook thực.

UI dùng source renderer/CSS thật, snapshot API thật đã PASS; desktop1440 và
mobile390, cả public/draft: heading/ảnh/Form/CTA, không tràn ngang hoặc JS error.
Hai regression bổ sung: Form cấp Section nhận đúng fragment block ID; alias
`#lead-form` cũ chỉ có một đích và không sinh DOM ID trùng.

## 2. Lỗi G0-LEGACY-001 đã sửa

Run `4eeddb8ee573`: FAILED ở CTA native `href="#form"`, `targetPresent=false`;
cleanup PASS, HTML UI chưa chạy trong lượt này. Source cho thấy Form dùng ID
cố định `lead-form`; wrapper public chỉ có `data-lp-block-id`, trình duyệt
không dùng thuộc tính đó để resolve fragment. Đây là lỗi hiện hữu của LP,
không phải dữ liệu sai hoặc thay đổi expected để test PASS.

Vá nhỏ trong đúng hai file LP: public SelectableShell và InsertedElement gắn
DOM ID theo block ID; giữ alias `lead-form` của Form cũ, tránh tạo wrapper trùng
ID đó; không thêm ID vào editor tương tác. Whitelist và hash trước sửa ở
`G0-LEGACY-REMEDIATION.json`. Không đổi spacing/CSS/schema/URL/spec/CRM hoặc
source auth/sidebar/Meta. Run `fcf3b5246c2d` PASS+cleanup PASS sau vá; run
`9813598a395b` kiểm thêm alias cũ/cấp Section và PASS+cleanup PASS.

## 3. Phạm vi chưa được nhận PASS

G0.3 hoàn tất hoạt động chuẩn bị. **Không nhận full SAFE03/04**, vì chưa bật
cơ chế rollout thực C01 hoặc so sau rollout. Không nhận case Facebook FR nào
từ baseline LP. Không deploy, push hoặc đổi container/env website; bản vá hiện
ở source local và bundle kiểm thử cô lập.

Tiếp theo G0.4: reviewer login/session/Content Channels rồi UI/OAuth/Pages/
policies theo thứ tự; chỉ qua case tiếp khi chức năng và cleanup đều PASS.
