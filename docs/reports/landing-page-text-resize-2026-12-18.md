# Landing Page: Text Box chạm cạnh bị khóa resize

## Nguyên nhân và sửa đổi

`HeadingBoxResizeChrome` trong `landing-page-canvas-ux.tsx` kiểm tra va chạm sau
mỗi pointer frame. `intersects(..., 1)` cộng vùng cấm 1 pixel quanh mọi phần tử.
Renderer Agency xóa margin của chữ trong editor, nên headline/subheadline và
title/description trong card có thể chạm cạnh hợp lệ. Resize bị rollback ở mọi
frame dù chỉ thu hẹp width, vì cạnh chung vẫn nằm trong vùng cấm đó. Renderer
có margin/gap giữa các Text Box không bị chặn theo cách này.

Phép kiểm tra riêng cho resize text giờ yêu cầu phần giao nhau thực sự, với
dung sai 0,5 pixel màn hình cho zoom/phân số CSS. Các giới hạn section/card và
kiểm tra chống chồng lấn thực vẫn giữ nguyên. Không sửa dữ liệu landing page.

## Bằng chứng trước/sau

Test Lab: <http://127.0.0.1:4318>. Các run được giữ tại `tmp/test-lab/<runId>/`.

| Run | Phạm vi | Assertion | Cleanup |
| --- | --- | --- | --- |
| `76f7c6bf5f9c` | Khảo sát renderer mặc định | FAILED: thao tác -100px với card ngắn chạm min-width 80px; 2 field đầu resize được | PASS |
| `c5e243e0dc4f` | Tái hiện renderer Agency, trước sửa | FAILED: headline kéo -100px, live/committed delta đều 0px | PASS |
| `d5421b9cae9e` | Cùng fixture Agency và oracle sau sửa | PASS: headline/subheadline -100px, card -24px, font/cạnh trái/Undo | PASS |
| `cede1cce0762` | Mở rộng E tăng, W thu, S tăng/giảm | PASS: 28 assertion trên 4 field | PASS |
| `0a6fbdbdd0fc` | 16 case UI, gồm LP-UI-16 cuối | PASS: đủ 16 case; LP-UI-16 có 29 assertion PASS | PASS |

Run khảo sát đầu có input không phù hợp min-width, không phải bằng chứng lỗi
sản phẩm và vẫn giữ FAILED. Input card được đặt -24px để nằm trong giới hạn
80px theo contract; oracle theo độ dịch chuyển pointer vẫn giữ nguyên. Sau đó
đổi sang renderer Agency đúng cấu trúc ảnh để tái hiện được lỗi thật, giữ riêng
run trước sửa và sau sửa với cùng fixture/expected.

LP-UI-16 cuối có 29 assertion: E thu hẹp đo live/commit, E tăng rộng, Undo từng
bước, W giữ cạnh phải, S tăng/giảm chiều cao, font không đổi trên headline,
subheadline, itemTitle và itemDesc; thêm vật cản canvas cách cạnh phải 12px và
thử tăng width 48px để chứng minh vẫn chặn overlap thật. Các bounding rect
trước/sau/vật cản và input/expected/actual nằm trong events JSON; PNG được lưu
cùng run. Vật cản là fixture DOM trong browser context cô lập, không DB.

## Cách chạy lại và teardown

```powershell
node scripts/test-lab/run.cjs landing-page-text-resize
node scripts/test-lab/run.cjs landing-page-ui
```

Hai suite dùng chung LP-UI-16, không tính thành case nghiệp vụ duy nhất mới.
Build từ source hiện tại trong container network none/mount source read-only,
chạy React Builder/renderer thật trong Chromium, API và lưu dữ liệu dùng fixture.
Mỗi case finally đóng browser context và kiểm số context về 0. Cuối suite kiểm
browser đóng, HTTP port đóng, container theo label không còn, thư mục build đã
xóa. Assertion và cleanup ghi riêng. Không restore DB hoặc restart website.

## Giới hạn

Đây là kiểm thử source/component UI, không phải toàn bộ 618/688 case thiết kế,
không kiểm provider/DB tích hợp, không nghiệm thu màu sắc của mọi template.
Lượt sửa source đầu chưa thay container website. Sau yêu cầu build/triển khai
tiếp theo của chủ dự án, container local đã được cập nhật như phần dưới.

## Build và triển khai container local

Full production build bằng `apps/web/Dockerfile` đã PASS: shared TypeScript,
Next.js compile, lint/typecheck, 85 trang static và standalone output. Không
tắt lint/typecheck; các warning có sẵn được giữ trong log. Input là workspace
hiện tại, Dockerfile chuẩn hóa CRLF trong builder Linux. Log/manifest/baseline
và script triển khai nằm tại `tmp/landing-text-resize-release-20261218/`.

- Image mới: `aibeego-web:text-resize-20261218`, đồng thời gắn tag `aibeego-web:latest`.
- Image ID: `sha256:fbf4b58d17fb04f60e742c67bd74ba34a9902040dbab726fa2183dfd2ff9a9f9`.
- Build ID: `lpb-2ee47f7d-b204-4ce0-b515-9f0348e76da3`.
- Image rollback: `aibeego-web:before-text-resize-20261218`, giữ image cũ `e7c416865646…`.
- Container web mới: `66e0d38828f47fddd176dd41edb42780ba5e908be5448db9fc43a39164cc9b40`.
- Đích triển khai: `http://localhost:8080`, không phải cập nhật VPS/domain public.

Chỉ recreate service web bằng Compose `--no-deps --no-build`; nginx kiểm cấu
hình và reload. Public `landing-page-builder-version.json` (bind mount từ host)
được đồng bộ với BUILD_ID của image để tránh dùng nhầm chunk/bản builder cũ.
Login và API health trả 200, image ID đúng; toàn bộ container còn lại giữ ID và
image theo baseline trước build. Không migration, restore hoặc ghi DB website.

Kiểm production và sau deploy dùng [Test Lab release](http://127.0.0.1:4351),
qua adapter mới `landing-page-text-resize-release` / `landing-page-text-resize-deployed`.
Browser truy cập Next.js production thật; auth/API/autosave dùng fixture và
chặn request ngoài phạm vi. Candidate ở bridge network riêng, chỉ publish
loopback 4327, không nối network website; deployed truy cập nginx local 8080.

| Run release | Kết quả test | Cleanup |
| --- | --- | --- |
| `0b1ec827a6db` | FAILED: thiếu module Playwright tại root, chưa tạo resource/chạy case | PASS sau recovery xác minh lỗi import xảy ra trước setup, không browser/container/network/cổng test |
| `be7d2601363d` | FAILED: Docker internal network không publish cổng host ở runtime này | PASS |
| `2a7200ef4a3d` | PASS 2/2: image/HTTP/build ID + 29 assertion resize/Undo/overlap trước deploy | PASS |
| `e00c8e436bd2` | PASS 2/2 sau deploy: đúng image/build ID, HTTP 200, container khác giữ baseline và đủ 29 assertion resize | PASS |

Hai lỗi môi trường adapter được giữ FAILED; không sửa oracle hoặc image sản
phẩm để nhận PASS. Đã dùng Playwright Core có sẵn trong workspace và network
bridge tách khỏi network website để kiểm loopback. Recovery chỉ cập nhật bằng
chứng cleanup cho run import lỗi, không đổi kết quả test cũ. Cleanup các run
sau xác nhận browser/context đóng, resource theo label đã xóa, cổng candidate
đóng và container web/mount giữ nguyên trong suốt kiểm thử.
