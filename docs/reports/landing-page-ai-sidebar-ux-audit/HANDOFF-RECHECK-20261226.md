# Kiểm chứng tiến độ sau bàn giao Antigravity — 26/12/2026

## 1. Kết luận

**Code đã triển khai phần lớn luồng “Tạo nội dung cho mẫu bằng AI”, bao gồm
sidebar theo mockup và nhóm bổ sung ảnh/Countdown/CRO; bản mới đang chạy ở
local8080. Chưa nên kết luận toàn bộ kế hoạch đã hoàn tất.**

Lượt này chỉ đọc source, nội dung bàn giao, bằng chứng Test Lab và trạng thái
local; tạo báo cáo kiểm chứng. Không sửa code sản phẩm, build, deploy, chạy
LLM trả phí, gửi Form hoặc ghi/restore DB website. Nội dung hội thoại dán từ
Antigravity được dùng làm danh sách tuyên bố cần đối chiếu, không làm bằng
chứng đã thực hiện.

## 2. Hạng mục quan trọng còn phải xử lý/chốt

### 2.1. Chốt lại việc tự gia hạn đồng hồ sau72giờ

- `packages/shared/src/landing-page-template-content.ts:1166` đã có
  `stabilizeTemplateVisualAndCountdownProposals` và được gọi trong
  `apps/api/src/landing-pages/landing-pages.service.ts:2800`.
- Nếu Countdown đang hiển thị, không khóa, không có giá gốc mới,
  `keepCountdown !== false`, không nhập lịch riêng: giữ mốc còn hạn; với mốc
  đã hết hạn, dòng1257 tạo `now + 72h` và trả proposal `ready`.
- Checkbox giữ đồng hồ mặc định bật trong dialog. Proposal mới có thể được
  chọn/áp dụng theo phạm vi được duyệt; không có bước xác nhận riêng rằng
  một hạn ưu đãi thật đã được chủ Spa xác nhận.
- Test `MC-L02` hiện **mong đợi tự làm mới mốc cũ**
  (`expiredRenewedInFuture: true`). PASS của test này không chứng minh quy tắc
  “không tự gia hạn lịch cũ” trong báo cáo/contract ban đầu được giữ nguyên.

**Đề nghị ưu tiên:** tách lịch chủ Spa xác nhận khỏi lịch đề xuất. Khi lịch cũ
hết hạn, yêu cầu chọn/duyệt ngày mới hoặc chọn chỉ hiển thị ưu đãi. Không coi
việc để nguyên checkbox là xác nhận một chương trình ưu đãi có hạn thật.
Đây là khác biệt nghiệp vụ giữa hai đợt triển khai, không phải kết luận đã
tái hiện lỗi Date.parse trên trang thật của người dùng.

### 2.2. Outline toàn trang mới hoàn thiện một phần

- Đã có planner sinh dàn ý cho nhiều Section và màn hình xem dàn ý toàn trang.
- `landing-page-ai.service.ts:83` vẫn lấy `manifest.primaryBoxSectionId`;
  nhánh refine tại dòng167 chỉ thay heading/boxes của Section chính.
- Dialog vẫn dùng `updatePrimaryOutlineHeading`,
  `updatePrimaryOutlineBoxIdea`, `primaryOutlineSection` cho phần sửa/duyệt.
- Sinh **nội dung chữ** đã dùng outline nhiều Section và chia batch theo
  Section; không phải toàn bộ nội dung chỉ được tạo cho một Section.

**Còn thiếu:** AI tinh chỉnh, sửa và duyệt riêng dàn ý của tất cả Section/hộp,
giữ đúng ID, số hộp, khóa/ẩn và kiểm chứng dữ kiện. Không đánh đồng “có danh
sách outline toàn trang” với “AI đã tinh chỉnh outline toàn trang”.

### 2.3. Luồng “Tạo trang mới bằng AI” chưa kế thừa phần bảo toàn ảnh/Countdown

`packages/shared/src/landing-page-ai-draft.ts:153` vẫn bỏ
Testimonials/Speaker/Countdown/Video, bỏ Gallery khi không nhập ảnh; Hero
chuyển về `minimal-copy` khi không có ảnh đầu vào. File này không nằm trong
các source đã thay đổi từ baseline đầu đợt sidebar.

Stabilizer mới được nối vào luồng tạo nội dung **theo mẫu đang mở**. Chưa có
bằng chứng nó được nối vào luồng tạo trang mới. Nếu nghiệm thu bao gồm cả
hai luồng, phần này chưa hoàn tất; cần chốt hành vi trước khi sửa.

### 2.4. CRO đã thay đổi nhưng một số câu chưa gắn dữ kiện xác nhận

Prompt, dàn ý và fallback đã được viết lại theo hướng hấp dẫn hơn.
Tuy nhiên fallback Spa hiện tự có các câu như “không phát sinh phụ phí ẩn”,
“phản hồi nhanh qua Zalo”, “không làm phiền”, tư vấn/phác thảo1:1. Ví dụ:
`landing-page-template-content-plan.ts:799`, `:853` và nhóm Process/Gallery.
Không phải tất cả câu này đều phụ thuộc vào một trường cam kết đã được Spa
điền/xác nhận. Một số ý Process còn mô tả quy trình thực hiện dịch vụ cụ thể.

Regex vẫn chặn nhiều giá, số liệu và cam kết y khoa thiếu bằng chứng; riêng
“1:1” đã được loại khỏi kiểm tra số. Không nên suy ra toàn bộ fallback CRO
đã được xác nhận chỉ vì guard cho nội dung AI đạt PASS.

**Đề nghị:** ngôn từ thẩm mỹ có thể dùng linh hoạt; quy trình, thời gian phản
hồi, kênh liên hệ, chính sách phí và quyền lợi thật phải được lấy từ thông
tin Spa xác nhận. Tránh biến câu mẫu trong code thành cam kết của mọi Spa.

## 3. Những phần đã có code thực tế

| Hạng mục | Tiến độ xác nhận được |
|---|---|
| Footer | Header/vùng cuộn/footer tách riêng, có lý do khóa Apply và bảo vệ Cancel/Accept/conflict. |
| Lịch/giá/chế độ | Calendar + giờ Spa, parserVNĐ, select timer/offer, bảo vệ priceControlled, validation trước Apply. |
| Focus/preview | Tìm anchor trường ổn định, highlight, không cuộn theo từng phím; SEO có snippet; mobile dùng tab có chủ đích. |
| Outline sidebar | Section theo thứ tự trang, SEO cuối, hộp xổ riêng, tách khóa/ẩn, không báo0/0thành hoàn tất. |
| Gợi ý từng trường | APIfield hiện có, kiểm chứng proposal, chống lặp/hủy/stale; chọn gợi ý chưa ghi draft. CTA dùng gợi ý theo hành động xác định. |
| Quyền lợi tư vấn | Bước1 có ô quyền lợi/ưu đãi, chip gợi ý theo nhóm dịch vụ; có toggle Smart Media và giữ Countdown. |
| Smart Media | Catalog11ảnh; bộ chân mày4SVG; thay ảnh khác ngành/ô trống và giữ ảnh cùng ngành khi phù hợp. Ảnh bổ sung được gộp vào availableImages và xác minh ở API. |
| CSS ảnh hộp | Renderer đã xử lý selector data-lp-element-field cho itemImage, ngoài elementId. |
| Form đứng một mình | Gỡ biến float/width đăng ký cũ khi mất cặp Countdown/LeadForm, căn giữa tối đa720px. |
| Pricing rỗng | Renderer thường và agency có thẻ mời tư vấn báo giá khi không còn gói hiển thị. |
| CRO | Prompt/outline/fallback/nhãn CTA thay đổi; CTA/Form-label vẫn không được gửi vào lô sinh copy tự do bằng LLM. |

Smart Media hiện chủ yếu phân nhánh **chân mày / Spa chung / dịch vụ chung**;
chưa phải kho ảnh riêng hoàn chỉnh cho mọi tiểu ngành chăm sóc da, massage,
dưỡng sinh. Khi chưa chọn ảnh thật, code có thể dùng catalog dù thư viện tổ
chức đã có ảnh; chưa tự gợi ý/chọn3–4ảnh mới nhất của thư viện như phương án
ban đầu. Catalog không phải bằng chứng ảnh khách hàng hay kết quả dịch vụ.

Form chủ yếu được đổi câu chữ/nhãn/placeholder. Chưa thấy bước rút gọn tự
động các trường và required trong luồng patch nội dung mẫu; cấu hình Form/CRM
hiện có tiếp tục được giữ.

## 4. Xác nhận bản đang chạy local

Đọc trực tiếp trạng thái container và bundle lúc15:08UTC ngày26/12/2026:

- Web build ID: `lpb-4823c1e5-7f87-47c6-bb7e-c0ae5b834b86`.
- Bundle production có `data-apply-footer`, `data-template-schedule`,
  `data-template-field-ai`, `data-template-box`, `data-search-preview`,
  `keepCountdown`, `useSmartMedia` và `spa-brow-hero.svg`.
- API compiled service tại `/app/dist/landing-pages/landing-pages.service.js`
  có tích hợp stabilizer.
- HTTP đọc trạng thái local: `/api/v1/health`, `/api/v1/ready`,
  `/landing-pages` trả200; bốn SVG chân mày trả200 và hash trùng file nguồn.
- API/web đang chạy, imageID lần lượt:
  `sha256:4db3dc128ec1efeb6f98af59023b492c4b0e48c01ba3e25a268143fd29a6a9ca`,
  `sha256:e820156ad408adaec26f822922f294090faabff13830e92586b45949acae9250`.
- Runtime hiện trùng baseline của lượt hậu deploy `e183005d9a65`.

Đây là đọc trạng thái/marker/asset thực tế, chưa phải E2E có đăng nhập trên
trang thật hoặc một lượt tạo nội dung bằng LLM thật. Không triển khai lại
website trong lượt kiểm chứng này.

## 5. Đối chiếu các lượt test được nêu trong nội dung bàn giao

Các report JSON được tìm thấy, có event case/assertion và cleanup riêng.

| Suite | Run | Kết quả đã ghi | Source hiện tại |
|---|---|---|---|
| media-countdown-typecheck | `3da05913490b` | 1case/1assertion PASS, cleanup PASS | Khớp |
| media-countdown-logic | `39b52b9a77d4` | 4case/5assertions PASS, cleanup PASS | Khớp |
| media-countdown-ui | `e56a3382970d` | 2case/5assertions PASS, cleanup PASS | Khớp |
| sidebar-typecheck | `d6e6f96d3998` | 1case/1assertion PASS, cleanup PASS | Khớp |
| sidebar-complete-ui | `e183005d9a65` | 17case/51assertions PASS, cleanup PASS | Khớp |

**Tổng5suite cuối:25case (gồm2case typecheck),63assertions; source hash hiện
tại khớp baseline của từng lượt.** Đây là kết quả có sẵn được kiểm chứng hồ
sơ, không phải25case vừa chạy lại trong lượt audit này.

Bảy lượt hồi quy khác cũng thực sự ghi PASS + cleanup PASS:
`975dbee3afee`, `760e472922fa`, `2d2717abefe3`, `40e020de1b3d`,
`958a6adcd5a5`, `198d52b8ad3f`, `10f92c908ac0` — tổng27case.
Tuy nhiên **7file sản phẩm đã đổi sau các lượt đó**, gồm service, plan,
content, pricing, dialog/CSS và design-style. Do đó không gộp27case lịch sử
thành bằng chứng hồi quy trên source cuối hiện tại.

Cần chạy lại các bộ hồi quy liên quan nếu muốn nhận hoàn tất trên bản cuối.
Không sửa expected để hợp thức hóa hành vi tự gia hạn; chốt contract nghiệp
vụ rồi bổ sung test rõ ràng. Không tính số lượng này thành618/688TC tổng thể.

Các UI/API ở đây dùng fixture/provider mô phỏng và môi trường riêng. Chưa
xác nhận UAT người mới, LLM trả phí thực tế, gửi lead CRM/Zalo thực tế hay
toàn bộ trang hiện có trên8080. Không dùng lời mô tả “đã dọn PG/Redis” làm
bằng chứng nếu cleanup JSON/adapter chỉ xác nhận container, browser/server
và baseline.

Trang xem report: http://127.0.0.1:4401.

## 6. Ảnh gửi kèm và dữ liệu trang đã lưu

Ảnh vẫn cho thấy khoảng trống Hero, Form nhỏ về một bên, gallery có hình
khác ngành và bảng giá ít nội dung. Không thể dùng riêng ảnh này để kết luận
bundle mới chưa được tải, hoặc trang đã được tạo lại/duyệt/lưu/xuất bản sau
deploy; ảnh không hiển thị đầy đủ sidebar và trạng thái dữ liệu.

Cập nhật code không tự sinh lại nội dung cho tất cả trang cũ. Nếu ảnh đã bị
đánh dấu elementHidden/khóa từ lượt trước, collector/stabilizer giữ cơ chế
bảo vệ và có thể không tự thay/hiện lại ảnh đó. Cần kiểm trên bản sao của
đúng trang đang có vấn đề, phân biệt draft/preview/public, rồi mới quyết định
khôi phục phần nào. Không tự gỡ khóa hay hiện toàn bộ dữ liệu cũ.

## 7. Facebook App Review và phạm vi thay đổi

So với baseline đầu đợt sidebar:

- Có17file source khác biệt, đều nằm trong Landing Page web/API/shared.
- Không có source thay đổi bên ngoài vùng Landing Page; các file config/env
  được baseline theo dõi không đổi; digest environment container không đổi.
- Có thay đổi renderer/design-style dùng chung các Landing Page, nên cần
  hồi quy các mẫu cũ; không chỉ có CSS của riêng sidebar.
- Chưa chạy lại luồng Facebook App Review trên image cuối trong lượt audit
  này. Hash/source/env không đổi không thay thế cho kiểm tra luồng thực tế.

## 8. Việc nên làm tiếp theo theo thứ tự

1. Chốt/sửa hành vi tự gia hạn72giờ và các lời hứa CRO chưa được Spa xác nhận.
2. Hoàn thiện AI Outline và editor dàn ý cho từng Section/hộp toàn trang.
3. Quyết định có đưa bảo toàn ảnh/Countdown sang luồng Tạo trang mới bằng AI
   hay không; viết expected trước khi thay hành vi hiện có.
4. Chạy lại các suite hồi quy cũ trên source cuối, giữ nguyên oracle phù hợp
   contract và xác nhận cleanup riêng.
5. UAT trên bản sao đúng trang Sương Spa: nhập ít thông tin → gợi ý/duyệt
   outline → sinh đủ hộp → ảnh đúng dịch vụ → lịch đúng → Apply → save/reload
   → preview/public. Chỉ gọi LLM thật khi đã thống nhất lượt thử có tính phí.

## 9. Bằng chứng của lượt audit

- `tmp/lp-ai-sidebar-handoff-audit/baseline.json`: source/runtime khi bắt đầu.
- `tmp/lp-ai-sidebar-handoff-audit/inventory.json`:12report, số case/assertion,
  so sánh source và vùng bảo vệ.
- `tmp/lp-ai-sidebar-handoff-audit/runtime-evidence.json`: bundle/API/HTTP/asset.
- `tmp/lp-ai-sidebar-handoff-audit/verification.json`: đối chiếu sau audit.

Không có lượt kiểm thử chức năng mới hoặc thay đổi code sản phẩm trong báo cáo này.
