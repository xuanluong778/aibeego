# Text Box căn giữa lệch sau resize

## Nguyên nhân

Tái hiện đúng mẫu Dark Direct-Response và chuỗi thao tác resize → căn giữa.
`HeadingBoxResizeChrome.finish()` xóa inline width/max-width của text node
sau khi thả chuột. JSX vẫn khai báo `100%` trước/sau gesture nên React không
có style diff để ghi lại. CSS mẫu `.section-head h2 { max-width: 760px }` trở
lại có hiệu lực. Khung vẫn rộng nhưng chữ chỉ căn giữa trong 760px bên trái.
Đây là trường hợp chưa được phủ ở bản sửa resize trước.

Đã đọc cấu hình trang liên quan bằng SELECT, không cập nhật DB. Giá trị
`textAlign: center` đã lưu đúng. Fixture kiểm thử chỉ giữ một section, theme,
style/meta cần tái hiện; ID trang/tổ chức/token/metadata autosave không đưa vào
fixture và ID block/item đã thay bằng tên QA.

## Sửa đổi

- Sau resize giữ lại `width/max-width: 100%` khớp JSX thay vì xóa khỏi DOM.
- Text trong box có width lưu sẵn cũng lấp đầy box ở public/preview.
- Public wrapper áp width đã lưu và clamp 100% theo container trên mobile.
- Không thay giá trị căn chữ, nội dung hoặc vị trí đã lưu của website.

## Bằng chứng kiểm thử

[Test Lab căn chữ](http://127.0.0.1:4353). Runner chuẩn, input/expected định
nghĩa trước thao tác, actual có computed CSS, bounding rect và DOM Range.

| Run | Phạm vi và kết quả | Cleanup |
| --- | --- | --- |
| `6a12986a69c5` | Khảo sát box có width, căn chữ đạt; run FAILED vì so sánh thứ tự mount của Docker | PASS sau recovery kiểm cùng tập mount và bằng chứng browser đã đóng; vẫn giữ test FAILED |
| `91868292e345` | Box tự động trước resize: PASS | PASS |
| `de7289ee0355` | Cấu hình Dark Direct thực tế trước resize: PASS | PASS |
| `9664548aeb4d` | Trước sửa, resize rồi căn giữa: FAILED đúng lỗi; CSS center và nút active nhưng fillsBox/glyphAligned đều false | PASS |

Ở run tái hiện lỗi, text width CSS 760px (556,43px màn hình), frame rộng
815,61px màn hình. Sai lệch tâm chữ khoảng 129,59px. Oracle không đổi khi sửa:
text phải lấp đầy khung và tâm DOM Range cách tâm khung tối đa 2px.
Các khảo sát trước dùng renderer/width khác hoặc thiếu bước resize nên không
được coi là nghiệm thu lỗi. Đã thêm bước resize đúng yêu cầu, giữ các run cũ.

Adapter cleanup chuẩn hóa thứ tự mount theo Destination rồi so tập mount;
không thay website để nhận PASS. Recovery xác minh cùng ID/image/mount của
web, browser có bằng chứng đã đóng và không còn resource theo label/cổng test.

## Build và triển khai

Full build production PASS: shared TypeScript, Next.js compile, lint/typecheck,
85 trang static và standalone output. Không bỏ qua lint/typecheck; warning
hiện hữu giữ trong `tmp/landing-text-align-release-20261218/build.log`.

| Run bản mới | Test | Cleanup |
| --- | --- | --- |
| `3cfa06e68ec1` | PASS 3/3 trước deploy: provenance, 6 assertion căn chữ/preview và 29 assertion resize | PASS |
| `d3cd6be36674` | PASS 3/3 sau deploy, cùng 35 assertion căn chữ/preview/resize và provenance/baseline runtime | PASS |

Sau sửa, cùng input resize -16px: text và frame đều rộng 815,61px màn hình;
tâm glyph trùng tâm frame (sai số dưới 0,01px), thay cho lệch 129,59px trước
sửa. Căn phải/trái, Undo và preview desktop/mobile cùng PASS trên candidate.

Đã triển khai vào container local `marketingspa-web` tại localhost:8080:

- Image `aibeego-web:text-align-20261218`, đồng thời cập nhật tag latest.
- Image ID `sha256:3f52f97ea980400593aeb6db3ccabd4b118fee5333fa4f3992bab2a85c98f8da`.
- Build ID `lpb-764d1ebc-9ccd-4857-a7f5-d735623be36a`.
- Container ID `8a81c4d9698f952c7e6fca49c542d9f24736a283f8679cd8ca00df072b2ecee0`.
- Rollback giữ tại tag `aibeego-web:before-text-align-20261218`.

Recreate riêng web bằng Compose `--no-deps --no-build`; đồng bộ public builder
version với BUILD_ID của image; kiểm nginx config và reload. Login/API health
trả 200, các container còn lại giữ ID/image theo baseline. Không migration,
restore hoặc ghi nội dung DB website. Manifest, baseline, deployment JSON và
script có rollback tự động nằm trong `tmp/landing-text-align-release-20261218/`.

Các test mới dùng browser context/fixture API riêng. Sau mỗi case đóng context;
cuối suite xác nhận browser đóng, container/network theo label đã xóa, cổng
candidate đã đóng và ID/image/tập mount web không đổi trong quá trình test.
Kết quả cleanup tách riêng. Không nghiệm thu toàn bộ 618/688 case thiết kế hoặc
tích hợp DB/provider bằng các fixture UI này; không triển khai VPS/domain public.
