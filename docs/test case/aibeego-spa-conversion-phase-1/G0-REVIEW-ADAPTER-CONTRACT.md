# G0.4 — adapter contract, expected từ case gốc

FR02-01 thực thi theo hai phần và chỉ nhận PASS đầy đủ khi cả hai PASS cùng
cleanup: backend auth/session/guard thật trong PG/Redis riêng; UI login và
Content/Channels nguồn thật trong Chromium, API/provider fixture có contract
từ backend. Không đổi ID/input/expected case gốc.

`G0-REVIEW-AUTH` là API slice, chưa tự nhận full FR02-01. Seed Reviewer-QA role
OWNER, FULL, email verified, subscription ACTIVE, không SUPER_ADMIN, email và
mật khẩu giả chỉ ở DB tmpfs. Login phải201, role/org đúng; access và session
hiện hữu, refresh chỉ HttpOnly cookie, không OTP/payment. JWT gọi auth/me và
Channels phải200; anonymous401, foreign organization403. Status provider là
fixture, không gọi Meta. Không xuất token backend ra host/evidence.

UI slice dùng login response/user shape từ backend đã PASS; opaque session
value chỉ cho browser fixture, không chứng minh token fixture dùng được ở API
thật. Phải dùng source LoginPage/hooks/AuthGuard/SubscriptionGate và Content
Channels, API fixture ACTIVE. Chưa có adapter hoặc chưa chạy từng bước case
gốc phải giữ NOT_RUN/PARTIAL, không cộng các probe thành18FR PASS.

Setup/teardown Auth: lưu counts trước test; finally đóng server, xóa đúng user,
session/loginAttempt/role/plan/subscription fixture, kiểm counts bằng baseline;
outer worker dọn containers/network/volume và so source/runtime website.

FR02-02: chốt trước chạy 4 iterations 1440/768 × VI/EN, các nhãn 5 tab đúng
thứ tự theo `CONTENT_AUTO_POST_TABS`/EN constants hiện hữu. Sidebar mở bằng
bàn phím ArrowRight (desktop dùng hover cũng có đường riêng, click hub dẫn
đến trang hub). 768 dùng drawer menu trước. Reload phải giữ channels; chuyển
library dùng `router.replace` theo contract nguồn hiện tại, nên Back về
overview trước đó, Forward về library, sau đó chọn lại channels. Không tràn
ngang toàn trang, không JS error, không API fixture chưa mapping. Browser
router fixture mô phỏng push/replace/back, chưa chứng minh Next middleware.
