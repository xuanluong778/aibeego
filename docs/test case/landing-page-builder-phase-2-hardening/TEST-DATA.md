# Dữ liệu và setup chuẩn — LPB2

Chỉ là thiết kế fixture, chưa seed/chưa validation runtime. Mọi ID dưới đây là alias trong môi trường test, không phải ID của website. Với HTTP test, lấy ID tenant/page/form thực do seed tạo rồi lưu alias map; không giả định DB chấp nhận ID tự đặt. Freeze toàn bộ fixture/manifest trước từng run.

## 1. Môi trường

- ENV-UI: Builder/renderer/handler thật, browser context tạm; API/auth/media/provider fixture có log request; không ghi DB. Dùng để kiểm interaction/geometry, không kết luận persistence thật.
- ENV-DB: API + Web + DB + Redis + uploads riêng theo runId; tenant A/B và tài khoản test; mạng allowlist stub. Không dùng connection string/volume DB website.
- ENV-RELEASE: image production mới được build từ snapshot cần kiểm, cổng loopback riêng và ENV-DB hoặc API fixture được nêu rõ. Pin image/Build ID/manifest; không deploy trong lượt lập tài liệu.
- ENV-UX: ENV-DB/ENV-UI với người dùng thử vô danh; không dùng tài khoản, form, tên miền hoặc dữ liệu khách hàng thật.

Mặc định API stub phản hồi ≤200ms. Biến thể NET2: delay 2000ms; NET20: không ACK >20s; NET-OFF: offline 10s rồi reconnect; NET-ACKLOST: server commit nhưng cắt response; NET-REORDER: giữ hai response rồi trả ngược thứ tự. Khi kiểm API thật, lỗi mạng được gây ở proxy test, không sửa handler sản phẩm.

## 2. Chuẩn dữ liệu chung

Theme MODERN, themeTokens primary `#0A3D30`, background/surface `#FFFFFF`, text `#0F172A`, font `Arial`, radius `8px`; SEO title `LPB2 QA`, description `Dữ liệu kiểm thử cô lập`; spec version=1, meta.clientRevision=10. Hạn mức: 80 block, tối đa 12 Column/Row. Row ID 1–40 ký tự `[\w-]`; Column ID 1–60 theo source snapshot hiện tại. Không dùng giới hạn 64 ở snapshot cũ làm oracle.

Text T1=`Chào AiBeeGo — tiếng Việt có dấu`; T2=`Dòng một\nDòng hai`; T3=`A & B < C > D`; T4=200 ký tự `A`; T5=2000 ký tự gồm tiếng Việt/emoji. `\n` ở T2 biểu diễn một newline thật khi nhập. IME: gõ Telex `tieengs Vieetj` và kiểm kết quả `tiếng Việt` theo bộ gõ đã chọn; lưu browser/IME thực tế. Không giả lập IME bằng chỉ gán value rồi gọi đó là test composition.

Link hợp lệ: `https://example.test/lpb2/info`, `#lead-form`, `mailto:qa@example.test`, `tel:0900000001` khi control hỗ trợ. Tất cả điều hướng/điện thoại/mail bị chặn hoặc stub; không gửi liên hệ thật. Link bị cấm dùng chuỗi scheme `javascript:` để kiểm validation hiện hữu, không thực thi payload. IDs custom: `qa-section-a`, `qa-text-a`, class `qa-highlight`.

## 3. Fixture

| Fixture | Nội dung cụ thể | Baseline bắt buộc |
| --- | --- | --- |
| F0 | Trang mới, blocks=[] | 0 block/0 Section; revision=10; không có Row |
| FBASE | 2 Section `sA`,`sB`; sA có Row `rA` 6/6, Column `cA1`,`cA2`, gap24; Text `tA` và Button `bA` trong cA1, Text `tB` trong cA2 | 5 block; 2 Section gốc; 1 Row; 2 Column; cA1=[tA,bA], cA2=[tB] |
| FGRID | Một Section `gA`; 6 Row r12,r66,r444,r3333,r84,rEq5; preset lần lượt 12,6/6,4/4/4,3/3/3/3,8/4,equal5; cột rỗng | 1 block; 6 Row; width=1200 sau inner padding; gap24 |
| FNEST | Section `nA`, Row rN0 6/6 với cN0L,cN0R; rN1 parentColId=cN0R có cN1L,cN1R 6/6; rN2 parentColId=cN1R có cN2A,cN2B,cN2C 4/4/4. tL ở cN0L, tMid ở cN1L, tDeep ở cN2A, bDeep ở cN2C | 5 block; 1 Section; 3 Row nhiều cấp; 4 phần tử gắn đúng rowRef/colId |
| FLOCK | FNEST; từng iteration chỉ khóa một cấp: nA, rN0, cN0R, rN1, cN1R hoặc tDeep | Ghi rõ lock cụ thể và các node bị kế thừa; không gộp khóa khiến không biết guard nào chặn |
| FSTACK | FBASE với cA1=[tA,bA,tC]; tC là Text thứ ba | 6 block; một cột có stack 3 Element |
| FFREE | FBASE + hai text free có x/y=120/60 và 460/180, width/height=280/90; flow vẫn tồn tại; ảnh free 320×180 | 8 block; lưu freePosition/freeLayout/reserveHeight theo schema; không tự thêm `mode` vào freeLayout |
| F79/F80 | 20 Section × 3 Element con; mỗi Section một Row 4/4/4, IDs theo `s00..s19`, `r00..r19`, `e00a..e19c`; F79 bỏ e19c | F80=80 block/20 Section/20 Row/60 child; F79=79. Payload F81 thêm một block hợp lệ để thử từ chối, không seed vào API làm baseline hợp lệ |
| FROWS41 | Một Section chứa 41 Row r01..r41, mỗi Row một Column rỗng | 1 block; 41 Row phải được giữ qua round trip; không lấy giới hạn 40 của HTML import làm giới hạn Row |
| FLEGACY | Các iteration: row:{id,c} không lpRows; lpContentColumns/columnIndex cũ; Hero ảnh+copy; Features items; agency/website/restaurant/local-service/registration renderer family; template HTML | Từng specimen có ID, hash, ảnh baseline và manifest family riêng; không chuyển đổi layout chỉ vì mở Builder |
| FTEXT | FBASE; tA=T1; tB=T2; title dài T4; text body T5; list 3 dòng | Font/style, newline, width/height, link baseline được ghi trước edit |
| FMEDIA | Ảnh tự tạo sở hữu test: landscape 1200×400, square600×600, portrait400×600; PNG/JPEG/WebP/GIF; tên `anh-thu.png` và tên UUID dài; ảnh 404, decode chậm2s, bytes lỗi | Asset server loopback/stub; hash/dimensions/MIME/bytes xác định. Không tải ảnh người dùng để làm fixture |
| FCATALOG | Mỗi type trong VTYPE17 lấy defaultBlock/preset hiện có, sửa nội dung QA và remap ID. Chụp manifest variant/preset thực trước run | Mỗi case type là một tập iteration, không biến số template thành số case đã chạy |
| FFORM | LeadForm fA có name:text required, phone:tel required, email:email optional; thêm iteration textarea/select/checkbox/radio; Button bForm trỏ #lead-form | field.id/name ổn định; giá trị QA `Người thử LPB2`, phone0900000001, qa@example.test; pipeline/stage/owner thuộc tenant A |
| FNET | FBASE lưu revision10; local edit tA=`LOCAL-11`; tab B edit tB=`SERVER-11`; request aliases reqA/reqB | expected lưu từ revision và nội dung, không dựa timestamp máy |
| FPUB | Draft của A có tA=`DRAFT-11`; publishedSpec cũ tA=`PUBLIC-10`; có snapshot version1, version2 | GET draft và public khác nhau có chủ ý, version/history count và revision baseline được lưu |
| FPACK | Pack hợp lệ do test sở hữu gồm manifest.json/template.json/assets, có Row con/Form/CTA; HTML nhỏ gồm 2 Section với CSS màu riêng, một script marker không được chạy | ZIP hash + số file/asset/byte; template admin thuộc ENV-DB; không import vào kho hệ thống thật |
| FAI | Đầu vào sản phẩm `Gói tư vấn kiểm thử`, thương hiệu `LPB2 QA`, goal sales; provider stub trả ba lựa chọn `A-QA`,`B-QA`,`C-QA`, delay2s, timeout và lỗi429/500 | Ghi snapshot field lúc request, revision, usage counter/credit balance test; không gọi provider trả phí |
| FSEC | Tenant A/B; account editor A, editor B, platform admin test; page/template/media/form của từng tenant; archived A | Danh sách quyền/ID/status rõ; kiểm 401/404/400 theo contract cụ thể, không đoán mọi lỗi là403 |
| FUX | Sao chép F0/FBASE vào context riêng từng người P01..P05 | Nội dung, browser và hướng dẫn ban đầu giống nhau; không ghi PII |

FBASE/FNEST dùng action/factory hiện hữu để tạo Text/Button; không viết block type `Text`, `Image`, `Tabs` mới vì chúng không nằm trong 17 block type. Ảnh thuần/Text có thể là composition/style của type hiện hành. Unit fixture có thể gán alias ID cố định; UI/API fixture phải lưu ID map sau seed.

## 4. Danh sách tham số bắt buộc

- VTYPE17: Header, Hero, Benefits, Features, Product, Pricing, Testimonials, Gallery, Video, Process, Speaker, Guarantee, FAQ, LeadForm, CTA, Footer, Countdown.
- VROW10: one-col, two-col, three-col, four-col, large-left, large-right, equal-2, equal-3, equal-4, equal-5.
- VSPAN: 1,2,3,4,6,8,11,12; invalid 0,13,−1,2.5,NaN/chuỗi không số ở lớp cho phép nhập; COL count12→13.
- VBREAK: 767,768,1023,1024 effective CSS px; shell1279,1280; phone360/390; browser zoom100/125/150%; canvas scale50/75/100% khi hỗ trợ.
- VDROP: tâm, mép trái/phải3px, mép trên/dưới3px, giữa hai Element; rỗng/có nội dung; root/con/cháu; locked/unlocked; trước/sau scroll; payload text/image/button/form/icon/box/social và block/item reorder đang có.
- VTEXT/STYLE: T1..T5, font size16/24/48, line-height1.2/1.6, left/center/right/justify, màu `#123456`, 0/false/transparent, padding0/8/24/48 từng phía; chỉ dùng control/schema hỗ trợ.
- VMEDIA-LIMIT: 0 byte, 1 byte sai header, đúng10MiB, 10MiB+1 cho Media/image; background25MiB và25MiB+1 theo upload-policy.ts, vẫn phải đúng MIME/extension và quota của tenant test. Không áp nhầm limit Media sang background. Template ZIP20MiB, unpacked40MiB, file count40, asset8MiB; bulk256MiB theo source template-pack.ts.
- VCOUNTDOWN: clock cố định2030-01-01T00:00:00Z; endsAt +10s/−1s; timezone Asia/Ho_Chi_Minh và UTC; zero/hide/message/cta; styleVariant hiện có. Stub clock đồng bộ FE/API; không chờ theo ngày thật.
- VMOTION11: fade, slide-down/up/right/left, zoom-in/out, slide-down-right/left, slide-up-right/left; duration150/1200, delay0/400; legacy trigger load được normalize scroll theo contract hiện hành.
- VCATALOG: manifest các entry thực sự hiển thị của Section, Text, Button/group, Form, Box/Icon/Photo/Graphics, Countdown và API template; legacy Section catalog có mục tiêu100 entry riêng. Ghi từng ID và kết quả materialize→edit→save→reload→preview/public. Chưa tạo manifest runtime trong lượt tài liệu này, không coi sweep đã sẵn sàng/chạy.

## 5. Task người mới

U01 tìm Section và chọn đúng phần; U02 tạo Section trống, thêm Row2 cột; U03 thêm chữ trái/ảnh phải; U04 chia cột phải thành2 cột con; U05 sửa chữ và thay ảnh bằng click/menu; U06 hoàn tác một lần xóa nhầm; U07 xem và chỉnh Mobile mà giữ Desktop; U08 lưu, mở lại và xuất bản vào path test.

Nói mục tiêu, không đọc hộ đường bấm. Mỗi task lưu success/time/error/help/SEQ1–7/video; người quan sát không gợi ý trong lần đo đầu. Sau đó mới ghi các đoạn khó hiểu để đề xuất tối ưu. Người tham gia chưa có = NOT_RUN.

## 6. Chuỗi dữ liệu và cleanup

Mỗi run có manifest `runId → tenant/page/template/media/version/job/providerReceipt`; mọi iteration bắt đầu từ fixture hợp lệ mới hoặc reset trên môi trường test riêng đã xác minh. Không ghi/restore website. Step thất bại vẫn chạy finally; ghi actual cleanup gồm IDs còn lại, hash sentinel, port/browser/container/network và trạng thái pending. Tách riêng bộ dữ liệu đã ACK với local unsaved để không xóa bằng chứng lỗi ghi đè.
