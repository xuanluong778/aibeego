# Trang chủ AiBeeGo chuyên Spa — kết quả triển khai

**Cập nhật sau báo cáo này:** đã deploy trang chủ Spa lên localhost:8080 theo
yêu cầu tiếp theo. Xem `LOCAL-8080-DEPLOYMENT.md` cho trạng thái hiện tại và bằng
chứng sau deploy. Các lượt nghiệm thu/preview trong báo cáo dưới đây là lịch sử.

## 1. Kết quả

Đã thay route `/` bằng giao diện Spa theo mockup được chọn: nền kem, xanh rừng,
điểm nhấn cam, logo thật, tiêu đề “Khách mới đến. Khách quen trở lại.”, bảng hành
trình tương tác, giải pháp, quy trình 3 bước, hai phương án dịch vụ, FAQ và CTA.
Header dùng toàn chiều rộng dành cho website, bỏ khoảng trống dành cho công cụ
xem mockup. Nội dung và bố cục thích ứng màn hình nhỏ, có theme sáng/tối.

Bấm thử bản Next.js local: http://127.0.0.1:4390.
Xem báo cáo web: http://127.0.0.1:4383.

## 2. Code thay đổi

- `apps/web/src/app/page.tsx`: server route, metadata Spa, Open Graph/Twitter và
  JSON-LD với thông tin pháp lý hiện có.
- `apps/web/src/components/home/spa-home.tsx`: component React với menu, điều
  hướng, 3 tab hành trình, demo nhận khách/xác nhận lịch/xem lời nhắn, form liên hệ.
- `apps/web/src/components/home/home.module.css`: CSS module giới hạn trong
  trang chủ; bảo toàn màu mockup trước CSS heading và form dùng chung.
- `apps/web/public/fonts/spa/`: Lora italic tự phục vụ cùng bản quyền OFL;
  Be Vietnam Pro và logo tái sử dụng asset hiện có.
- Adapter Test Lab, contract kiểm chứng và báo cáo trong thư mục này.

Không chỉnh sửa dashboard, API, schema, dữ liệu website hoặc Landing Page của
khách. Snapshot file trang chủ trước khi làm được giữ tại
`tmp/spa-home-implementation/page.before.tsx` và `home.before.css`.
Không reset hoặc gom các thay đổi khác của workspace.

## 3. Các thao tác đã nối

1. Menu đi tới đúng section; menu điện thoại đóng sau chọn/Escape. Điều hướng
   chính dùng anchor có URL, đọc được cả HTML server-rendered.
2. Panel nhận khách/chốt lịch/quay lại và demo có trạng thái React. Thao tác
   nhận khách chỉ thực hiện một lần; lịch mẫu phải kiểm tra khung giờ trước khi
   xác nhận; lời nhắn luôn ghi “chưa gửi”. Không gọi API nghiệp vụ bằng dữ liệu mẫu.
3. Chọn gói mở form với đúng nhu cầu; kiểm tên Spa, điện thoại, thông báo lỗi,
   focus và submit bằng Enter. Bước tiếp theo kiểm tra lại thông tin và cho mở
   email đã soạn sẵn hoặc gọi số hỗ trợ từ `LEGAL_ENTITY`.
4. Không có public API nhận tư vấn phù hợp trong phạm vi đã triển khai, nên
   form **không tuyên bố AiBeeGo đã nhận thông tin hay đã đặt lịch**. Khách phải
   bấm gửi trong ứng dụng thư; lịch hướng dẫn được thống nhất sau trao đổi.
   Tên/số điện thoại không được ghi vào storage hoặc query URL của website.
5. Giữ đăng nhập, đăng ký, 6 link chính sách/pháp lý và thông tin doanh nghiệp.
   Badge Bộ Công Thương tiếp tục chỉ hiển thị khi cấu hình xác thực hiện có bật.

## 4. Kết quả test

Expected xác định từ mockup và `ACCEPTANCE.md`, không hạ expected để đạt PASS.

| Lượt | Phạm vi | Kết quả | Cleanup |
|---|---|---|---|
| `1a519e911ea2` | Adapter ban đầu: 5 nhóm chức năng, chưa kiểm màu heading/input, compiler fixture còn Next 15.5.21 | PASS phạm vi hẹp; không dùng làm nghiệm thu cuối | PASS |
| `12aac656ab1d` | Next 15.5.29 và kiểm màu thực tế | FAILED: heading bị CSS chung đổi cam, field bị ép tối; kiểm cuộn còn đọc trước animation frame | PASS |
| `05772654324e` | Build/SSR/SEO/legal, menu/FAQ, demo, form/privacy, responsive/theme | **5/5 nhóm PASS, 39 assertions PASS** | **PASS** |
| `59273bfef3a9` | Artifact thật trên local4390, touch320/390 light/dark, form/Enter/email và lịch mẫu | **2/2 nhóm PASS, 21 assertions PASS** | **PASS** |

Đã sửa CSS riêng của trang chủ, dùng cơ chế `data-theme-preserve` có sẵn để
giữ thiết kế form; bổ sung màu heading kế thừa đúng nền từng panel. Kiểm cuộn
đợi section đến vị trí mong đợi trước khi đọc actual; expected không thay đổi.

Màn hình kiểm tự động: 320, 390, 768, 1024 và 1440px ở light/dark. Thao tác touch
form/demo kiểm riêng ở320/390. Lượt cuối không có lỗi runtime, console error,
request thất bại, request ghi hoặc tải asset bên ngoài fixture.

Log, từng bước input/expected/actual, ảnh và cleanup được giữ riêng:

- `tmp/test-lab-spa-home-code/05772654324e.json`
- `tmp/test-lab/05772654324e/build.log`, `build-result.json`, `cleanup.json`
- `tmp/test-lab/05772654324e/spa-code-1440-light.png`
- `tmp/test-lab/05772654324e/spa-code-390-light.png`
- `tmp/test-lab/05772654324e/spa-code-1440-dark.png`
- `tmp/test-lab-spa-home-code/59273bfef3a9.json`
- `tmp/test-lab/59273bfef3a9/cleanup.json`

Đây là **7 nhóm / 60 assertions** của trang chủ, không phải 60 test case độc lập,
toàn bộ case Builder hoặc nghiệm thu các provider thực tế.

## 5. Build và giới hạn

Production compile, TypeScript và static prerender của route trang chủ cùng các
dependency thực tế đều thành công bằng **Next.js15.5.29**. Build ID
`spa-home-candidate`; route17.5kB, First Load JS120kB theo compiler.
Dùng đúng root layout, AppProviders và global CSS hiện có.

Build thực hiện trong container với source chỉ đọc; không ghi đè `.next`, file
Builder version hoặc chạy script reload website. Đây là build cô lập của trang
chủ và dependency, **chưa phải build/release toàn bộ monorepo**. Lint toàn ứng
dụng và CI/CD GitHub chưa chạy trong đợt này. Không kiểm gửi email thật, đăng ký
tài khoản thật, provider hoặc thiết bị Safari/Firefox thực tế.

Cleanup test xác nhận browser/context đóng, container và cổng tạm đã dọn,
hash source và các container website Compose trước/sau không đổi. Không dùng
hoặc restore DB website. Kết quả cleanup không gộp với kết quả chức năng.

## 6. Bản xem local và trạng thái phát hành

Preview riêng `aibeego-spa-home-preview-05772654324e` đang chạy tại4390 với
artifact đã build và được kiểm hash JavaScript. Preview được tạo **sau cleanup
của suite build**, giữ chạy có chủ đích để chủ dự án xem. Suite kiểm local xác
nhận preview và source trước/sau không đổi, dọn toàn bộ browser do suite tạo.
Các link đăng nhập/đăng ký/chính sách trên preview chuyển tới website local
hiện có ở8080; redirect này chỉ nằm trong config fixture, không thêm vào config
của dự án.

Website hiện có ở8080 chưa được thay container. Chưa push GitHub hoặc deploy
production trong đợt này. Test Lab4383 và preview4390 là hai dịch vụ xem local.

Dừng preview khi không dùng:

```powershell
docker stop aibeego-spa-home-preview-05772654324e
```

Chạy lại các suite:

```powershell
$env:TEST_LAB_PORT='4383'
node scripts/test-lab/run.cjs aibeego-spa-home-code
node scripts/test-lab/run.cjs aibeego-spa-home-preview
```

Suite preview trỏ tới artifact đã nghiệm thu nêu trên. Nếu triển khai bản khác,
cần cập nhật liên kết artifact/preview rõ ràng và nghiệm thu lại, không ghi đè
lịch sử FAILED cũ.
