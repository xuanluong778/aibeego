# Báo cáo kiểm tra và phương án đơn giản hóa sidebar Tạo nội dung AI

Ngày lập: 26/12/2026. Căn cứ: 6 ảnh người dùng gửi và source hiện tại. **Chỉ đọc code, phân tích và tạo báo cáo; chưa sửa giao diện/code sản phẩm, chưa gọi AI, chưa chạy kiểm thử chức năng, chưa build/deploy.**

## 1. Kết luận và thứ tự ưu tiên

**Sidebar có đủ nhiều cơ chế cần thiết, nhưng đang hiển thị theo danh sách trường kỹ thuật thay vì hướng dẫn người mới hoàn thành từng phần.** Cần giữ giao diện xanh/cam, preview và cơ chế bảo vệ hiện có, rồi tổ chức lại cách nhập/duyệt.

| Ưu tiên | Hạng mục | Đã xác nhận |
|---|---|---|
| P0-01 | Nút áp dụng luôn trong tầm nhìn; giải thích điều kiện đang khóa ngay cạnh nút | Nút nằm cuối danh sách dài, không có footer cố định; ảnh 6 cho thấy nút có mặt nhưng đang disabled. |
| P0-02 | Chọn lịch, nhập giá và chế độ bằng đúng loại ô; chặn dữ liệu sai trước khi áp dụng | Bước Thông tin có datetime-local, bước Xem đề xuất dùng textarea chung cho lịch/giá/clockMode. Có đường sanitizer thay lịch sai thành sau 3 ngày. |
| P0-03 | Chọn phần/nhấp vào trường thì preview cuộn và làm nổi đúng vị trí | Hiện chỉ cuộn theo block khi bấm summary, dropdown hoặc cảnh báo; không có handler focus của từng ô. |
| P1-01 | Outline theo Section, mở một phần cần điền; cấu trúc bên trong theo hộp | Đã có details nhưng mở sẵn hai phần, các phần khác mở độc lập; fields hộp trải phẳng và có quá nhiều checkbox. |
| P1-02 | Giảm cảnh báo lặp, số liệu và nhiều thanh cuộn | Sidebar, danh sách cảnh báo và textarea đều có thể cuộn; tổng kết hiện nhiều số theo slot/hộp/phần. |
| P1-03 | Nhãn dễ hiểu và ví dụ mờ riêng từng trường | Review dùng nhãn H2/Meta/clockMode, mọi textarea dùng cùng placeholder; trường ngắn vẫn có chiều cao như mô tả. |
| P1-04 | Gợi ý AI tại các trường chữ phù hợp, có duyệt và chống ghi đè | Có AI mô tả/khách hàng, viết lại Section và component Inline AI riêng; chưa tích hợp gợi ý từng trường vào review. |
| P1-05 | Trạng thái khóa/ẩn/chưa duyệt rõ, số đếm không gây hiểu nhầm | Slot.locked đang gộp cả khóa và phần tử ẩn; UI có 0/0 hộp và nhiều vị trí giữ nguyên khiến người mới khó biết việc cần làm. |

P0 ở đây là mức cản trở thao tác hoặc có rủi ro dữ liệu trong luồng này, không phải kết luận về lỗ hổng bảo mật. Thứ tự triển khai đề xuất: nút áp dụng → lịch/giá/control đúng kiểu → cuộn theo trường → outline/giảm rối → ví dụ/AI → hồi quy.

## 2. P0-01 — Nút “Dùng nội dung này”: đang ở quá xa và không rõ lý do bị khóa

### Bằng chứng

- Ảnh 6 có nút `Dùng nội dung này (87)`, màu sẫm; không thể kết luận bị CSS ẩn hoàn toàn.
- `landing-page-template-content-dialog.tsx:2753`: disabled khi `busy || !selected.length || briefDirty || wholePageApprovalRequired`.
- `:553`: wholePageApprovalRequired khi chọn toàn trang mà chưa duyệt thay thế. Ảnh 1 có thông báo đúng trạng thái này; đây là nguyên nhân có cơ sở mạnh cho ảnh, nhưng chưa đọc state của đúng phiên chụp để loại trừ các điều kiện khác.
- Nút nằm sau toàn bộ `groups.map`, checkbox cân box và nội dung review. `.lp-template-ai-panel` cuộn cả sidebar; `.lp-template-ai-cta-area` chỉ có margin/padding, không sticky hay vùng footer riêng.

### Phương án sửa

1. Tách sidebar thành header ngắn, vùng nội dung cuộn và **footer thao tác luôn nhìn thấy**. Footer chỉ có một nút chính và một hành động phụ.
2. Nút chính mặc định: **Áp dụng vào bản nháp**. Khi cần duyệt toàn trang, hiển thị ngay tại footer: “Bạn chưa duyệt thay N vị trí đã chỉnh”, kèm hành động **Duyệt thay thế** hoặc flow **Duyệt và áp dụng** có bước xác nhận phạm vi rõ ràng.
3. Khi nút chưa dùng được, hiện lý do cụ thể cạnh nút: chưa chọn nội dung / thông tin đã thay đổi / đang tạo / chưa duyệt thay thế. Có nút dẫn tới đúng việc cần xử lý.
4. Giữ nguyên khóa, xác nhận nội dung user, xác nhận ẩn, snapshot/conflict, kiểm tra ảnh và apply atomic. **Không bỏ disabled/guard chỉ để nút sáng.** Tập slot và giá trị xác nhận phải được duyệt trên cùng snapshot trước commit.
5. Với nháp còn mục không chặn, vẫn giữ khả năng áp dụng một phần sau thông báo rõ; không ép mọi trường tùy chọn đầy đủ mới cho lưu nháp. Không tự publish.
6. Footer có vùng đệm tránh che trường cuối, không bị bàn phím mobile che hoặc đè lên thông báo. Disabled có phong cách riêng dễ đọc, không làm người dùng hiểu nút biến mất.

**Nghiệm thu:** ở đầu/giữa/cuối sidebar và trên 1280/768/390/320, người dùng đều thấy nút và lý do nếu bị khóa; hủy xác nhận không đổi selection/draft/public.

## 3. P0-02 — Chọn lịch thống nhất; tránh nhập ngày và enum vào textarea

### Những gì code đã có và còn thiếu

- Bước Thông tin: `:1908` có `input type=datetime-local`, nằm trong Thông tin bổ sung → Giá dịch vụ & ưu đãi. Không phải hoàn toàn chưa có lịch chọn.
- Bước Xem đề xuất: `:2668–2725` chỉ phân nhánh image/clear/text; các trường text khác đều thành textarea. Vì vậy ảnh 3 có thể gõ câu “khuyến mãi từ 26/12 tới ngày 29/12” vào **Mốc thời gian đã xác nhận**.
- `clockMode` là enum `timer | offer` trong shared types, nhưng review vẫn hiển thị nó như text nhập tự do và còn gắn role price. Lời nhắc “dữ liệu từng gói” ở ảnh 4 không giúp người dùng chọn chế độ đồng hồ.
- `patchProposal` tại `:815` coi một giá trị text không rỗng là ready; không kiểm date/enum ngay ở đây.
- `applyTemplateContent` chỉ chặn rỗng/độ dài/HTML và conflict cho text chung, chưa kiểm ISO ngày ở nhánh ghi text này.
- `landing-page-lifecycle.ts:1364`: endsAt rỗng hoặc Date.parse không hợp lệ bị thay bằng thời điểm hiện tại + 3 ngày. Builder persist có gọi sanitizer (`landing-page-builder.ts:2239`). **Đây là rủi ro từ đường code, chưa tái hiện lưu ảnh 3 và chưa kết luận lịch người dùng đã bị đổi.**

### Thiết kế nhập đề xuất

| Nội dung | Ô nhập phù hợp | Quy tắc |
|---|---|---|
| Kết thúc ưu đãi | Nút “Chọn ngày và giờ”, calendar/time picker | Hiện ngày dễ đọc và múi giờ Spa; không yêu cầu gõ ISO. |
| Chế độ đồng hồ | Hai lựa chọn “Đếm ngược đến ngày đã chọn” / “Chỉ hiển thị ưu đãi” | Map về timer/offer, không mở textarea kỹ thuật. |
| Giá gốc / giá ưu đãi | Input tiền VNĐ có định dạng | Dùng parseTemplateVnd và price preview hiện có; cảnh báo tại ô nếu sai. |
| Nội dung ưu đãi bằng chữ | Textarea mô tả riêng | Tách khỏi endsAt; không dùng câu văn làm mốc thời gian. |
| Khi ưu đãi hết hạn | Select hành vi + input thông báo khi cần | Không tự tạo/gia hạn lịch để che dữ liệu sai. |

Ưu tiên kế thừa cách mở picker đã có trong `content-auto-post/auto-post-schedule-datetime-input.tsx` (click mở showPicker với fallback) hoặc Calendar chung tại `components/ui/calendar.tsx`. Không sửa module Auto Post/Facebook để thực hiện việc này; chỉ kế thừa mẫu tương tác hoặc tạo adapter cục bộ cho Landing Page.

### Ràng buộc quan trọng

- Một nguồn giá/lịch thống nhất giữa hai bước. Trường `priceControlled` tiếp tục được bảo vệ; không chỉ đổi textarea sang editable picker rồi vượt điều kiện giá. Có thể đưa người dùng tới ô cấu hình chung bằng **Sửa giá/lịch**.
- Nhập lịch mới phải xác nhận múi giờ Spa, không ngầm đồng nhất timezone máy người nhập với Asia/Ho_Chi_Minh. Bước Thông tin đang dùng `new Date(localValue).toISOString()`, cần kiểm tra khi máy ở timezone khác.
- Kiểm tra lỗi trước apply/persist; với lịch người dùng vừa xác nhận, không để sanitizer âm thầm tạo mốc khác. Giữ tương thích dữ liệu cũ bằng đường xử lý riêng, không sửa đại trà ngày của trang cũ.
- Ưu đãi mới đếm ngược cần mốc hợp lệ trong tương lai. Lịch cũ/đã hết hạn phải có trạng thái rõ, không tự gia hạn. Không bắt buộc mọi sự kiện lịch sử đều phải ở tương lai.
- Schema hiện thấy endsAt và một brief.schedule, chưa có startsAt cho khoảng bắt đầu–kết thúc. Đợt nhỏ đầu tiên nên chọn **thời điểm kết thúc** đúng contract hiện có. Nếu cần chọn cả khoảng ngày, phải bổ sung/chốt schema bắt đầu trước; không giả lập hai mốc bằng một trường.
- AI chỉ gợi ý cách viết thông báo; ngày giờ, giá, mức giảm và số suất do người dùng xác nhận. Không suy ra “chỉ 10 suất” trong ảnh là AI bịa vì chưa có lịch sử nhập của phiên đó.

## 4. P0-03 — Bấm vào ô nào, preview phải tới đúng nội dung đó

### Hiện trạng

`focusBlock` tại `:839` cuộn preview tới `[data-lp-block-id]`. Nó được gọi khi bấm summary Section, chọn dropdown hoặc bấm cảnh báo. `focusReviewIssue` còn mở panel và cuộn tới dòng lỗi bên sidebar. **Không có onFocus/onFocusCapture của các trường để đồng bộ theo từng vị trí.**

### Hành vi cần có

1. Mở phần trong outline: preview cuộn tới Section và hiển thị viền nhẹ “Bạn đang sửa phần này”.
2. Focus tiêu đề/mô tả/hình ảnh/nhãn nút: tìm đúng element của slot, cuộn vào vùng nhìn thấy và làm nổi tạm thời; không chỉ cuộn chung Section dài.
3. Tái dùng blockId, slot.id, slot.elementId và anchor `data-lp-element-id` có sẵn trong Canvas UX, kể cả wrapper khi không có editing handlers. Tránh dò nội dung bằng text hoặc dùng thứ tự DOM vì dễ nhầm box trùng chữ.
4. Không giật về đầu hoặc cuộn lại ở mỗi phím gõ. Chỉ đổi mục focus, throttle hợp lý; giữ caret và focus bàn phím trong ô đang nhập, không chuyển sang preview.
5. Không bật chế độ kéo thả/chỉnh layout trong preview khi focus; không biến việc xem thành một thao tác ghi draft.
6. Nếu field không có element riêng thì fallback Section. Trường đang ẩn không được tự hiện lại chỉ để cuộn; hiển thị lý do và nút “Xem vị trí” có chủ đích.

**Ngoại lệ bắt buộc:** SEO title/meta/OG không có vị trí trực tiếp trên canvas. Hiển thị preview kết quả tìm kiếm/chia sẻ nhỏ hoặc thông báo “Thông tin này hiển thị khi chia sẻ/tìm kiếm”, không cuộn người dùng tới Header như thể đó là chữ trên trang. Cài đặt hành vi đồng hồ cũng không phải ô text để highlight.

Mobile không nên tự kéo người dùng qua cả form dài tới preview ở cuối khi vừa focus input. Dùng tab “Điền nội dung / Xem vị trí” hoặc khung preview thu gọn với nút mở; giữ nguyên vị trí nhập và trạng thái đang mở khi quay lại.

## 5. P1-01 — Outline bấm xổ xuống, mở một phần cần điền

Hiện đã có details theo group, nhưng `open={groupIdx < 2}` và native details độc lập không tạo trạng thái một phần đang làm. Tên group ưu tiên question của Outline (`:459`), có thể dài và trùng ý; SEO nằm đầu theo collector, không giống thứ tự nội dung người dùng nhìn thấy.

Đề xuất giữ hai bước **Thông tin → Xem đề xuất**, tổ chức review thành outline Section theo thứ tự trang:

```text
NỘI DUNG TRANG                 [Tới phần cần sửa ▾]
Còn 3 phần cần kiểm tra        [Điền tiếp]

▸ Thương hiệu & nút liên hệ                Cần duyệt
▾ Đầu trang                               Cần kiểm tra
    Tiêu đề                      [Gợi ý AI]
    Mô tả                        [Gợi ý AI]
    Nút liên hệ                  [Gợi ý AI]
▸ Lợi ích dịch vụ                          3 hộp
▸ Giá & thời gian ưu đãi                   Thiếu lịch
▸ Quy trình                               Sẵn sàng
▸ Câu hỏi thường gặp                      Cần kiểm tra
▸ Thông tin tìm kiếm & chia sẻ             Tùy chọn

────────────────────────────────────────────────────
Chưa duyệt thay thế nội dung đã chỉnh      [Duyệt]
[ Áp dụng vào bản nháp ]
```

Đây chỉ là phác thảo cấu trúc trong báo cáo, chưa tạo UI chạy được. Tên phần dùng nhãn ngắn như “Đầu trang”, headline dài là dòng mô tả phụ khi mở. Không đổi số Section hoặc bố cục thật để đạt sơ đồ minh họa.

- Dropdown đầu sidebar chỉ để **đi tới phần**; các ô nhập nằm trong phần xổ xuống, không nhét form vào HTML select.
- Mặc định mở phần có lỗi có thể xử lý đầu tiên; bình thường một Section mở. Cho phép mở thêm có chủ đích khi so sánh, giữ trạng thái sau sửa.
- Section nhiều box: nhóm thành “Hộp 1”, “Hộp 2”… chứa title + description + ảnh, thay cho danh sách phẳng mọi slot. Không tự thay số hộp hay ID.
- Mặc định chỉ hiện nội dung cần điền/chữ/ảnh. Checkbox từng slot, SEO kỹ thuật và cấu hình ít dùng ở “Tùy chọn chi tiết”; giữ đầy đủ khả năng chọn riêng.
- Outline điều hướng/nhập liệu này khác với AI tạo dàn ý chi tiết toàn trang. API Outline hiện vẫn chỉ tinh chỉnh primary Section; phần thay đổi logic đó cần đợt riêng đã được yêu cầu trước, không gắn nhãn đã có AI Outline đầy đủ khi chưa triển khai.

## 6. P1-02 — Một luồng cuộn chính, cảnh báo theo việc cần làm

Ảnh 1 có khung cảnh báo tự cuộn; ảnh 2 có textarea tự cuộn; sidebar cũng cuộn. CSS xác nhận panel overflow-y:auto, review-issues max-height260/overflow-y:auto, textarea min-height84 (slot68) và resize vertical. Mobile đổi panel overflow visible và dồn preview xuống dưới, nên footer ở cuối càng xa.

### Phương án

- Một vùng cuộn chính cho nội dung sidebar, footer không cuộn. Tránh danh sách cảnh báo dài có scrollbar riêng ở chế độ cơ bản.
- Tổng kết ngắn: **Còn N phần cần kiểm tra**, nút tới phần kế tiếp. “31 mục/87 vị trí/21 hộp/32 khóa” vẫn giữ trong chi tiết nếu cần kiểm toán, không dồn tất cả lên màn hình mặc định.
- Gom nhiều cảnh báo cùng Section/field thành một việc có hành động: “Chọn lịch”, “Chọn ảnh hoặc ẩn”, “Duyệt thay nội dung cũ”. Mở phần sẽ thấy chi tiết từng slot.
- Phân biệt lỗi nhập liệu cần sửa, nội dung cần duyệt và thông tin giữ nguyên vì khóa. Không dùng cùng một khối vàng lớn cho mọi trạng thái.
- Không che lỗi chặn Apply sau accordion; footer phải chỉ ra việc đang cản và điều hướng tới đó.
- Textarea mô tả tự tăng vừa phải, có giới hạn; nội dung rất dài mở rộng editor riêng có chủ đích. Trường ngắn dùng input một dòng thay vì textarea cao68px cho cả nhãn nút, giá và mode.

## 7. P1-03 — Ví dụ mờ theo trường và nhãn dễ hiểu

Bước Thông tin đã có ví dụ cho thương hiệu, giá…; bước review dùng chung “Bổ sung thông tin đã xác nhận”. Khi ô đã có chữ, placeholder không xuất hiện; nội dung AI hiện trong value là dữ liệu đề xuất, không được làm mờ để giống ví dụ trống.

| Nhãn đề xuất | Kiểu ô | Ví dụ mờ/hướng dẫn |
|---|---|---|
| Thương hiệu | Input | Ví dụ: Sương Spa |
| Dịch vụ | Select dịch vụ + nhập tên khác | Ví dụ: Điêu khắc chân mày 3D |
| Mô tả dịch vụ | Textarea | Ví dụ: Tư vấn dáng mày hài hòa với khuôn mặt… |
| Khách hàng phù hợp | Textarea ngắn + Gợi ý AI | Ví dụ: Người muốn tìm hiểu dáng mày trước khi lựa chọn… |
| Tiêu đề phần | Input | Ví dụ: Tìm dáng chân mày phù hợp cùng Sương Spa |
| Tiêu đề hộp | Input | Ví dụ: Trao đổi dáng mày mong muốn |
| Mô tả hộp | Textarea | Nêu một ý chính, thông tin được Spa xác nhận và bước tiếp theo. |
| Chữ trên nút | Input | Ví dụ: Nhận tư vấn; phải khớp hành động của nút. |
| Giá gốc/giá ưu đãi | Input tiền | Ví dụ: 1.800.000 / 900.000; chỉ là ví dụ, không tự điền thành giá thật. |
| Ngày giờ kết thúc | Picker + helper | “Chọn ngày và giờ · giờ Việt Nam”; không phụ thuộc placeholder trong datetime-local. |
| Thông báo hết hạn | Input/textarea ngắn | Ví dụ: Ưu đãi đã kết thúc. Bạn vẫn có thể gửi nhu cầu tư vấn. |
| Ảnh | Chọn/tải ảnh và thumbnail | “Chọn ảnh thật của dịch vụ”; thiếu ảnh thì có lựa chọn ẩn sau duyệt. |

Đổi H1/H2 thành “Tiêu đề đầu trang/tiêu đề phần”; Meta description thành “Mô tả khi tìm kiếm”; OG Image thành “Ảnh khi chia sẻ”. Tên kỹ thuật chỉ ở trợ giúp/chi tiết. Label/body nên dễ đọc hơn cỡ chữ nhỏ hiện tại; giữ màu xanh/cam, tăng phân cấp bằng khoảng cách và trọng lượng chữ, không thêm màu trang trí mới khắp app.

Ví dụ phải là placeholder/helper, không tính là dữ kiện đã xác nhận, không tự lưu vào CRM/draft, không lấy số lượng/ưu đãi giả làm evidence AI.

## 8. P1-04 — Vị trí thêm Gợi ý AI và phần cần người dùng xác nhận

### Có thể kế thừa

- Dialog có gợi ý description/targetCustomer, trả ba lựa chọn.
- Endpoint brief hiện hỗ trợ description, targetCustomer, painPoint, uspBenefits; không cần xây lại toàn bộ dịch vụ chỉ để thêm gợi ý nhu cầu/lợi ích.
- Có `LandingPageInlineAiField`, hỗ trợ headline/subheadline/body/CTA/item title–description/FAQ/SEO/label–placeholder, hủy request, content hash và xử lý gợi ý cũ.
- Đã có viết lại Section. Giữ chức năng này nhưng trình bày thành một nút phụ “Gợi ý cho phần này” trong phần đang mở.

| Trường | Đề xuất AI | Giới hạn |
|---|---|---|
| Mô tả, khách hàng | Giữ 3 gợi ý hiện có | Dựa dịch vụ/thương hiệu, không thêm quyền lợi chưa xác nhận. |
| Nhu cầu/vấn đề, lợi ích | Thêm tùy chọn trong nhóm thông tin | Tận dụng field painPoint/uspBenefits; hiển thị theo nhu cầu, không bắt mọi người điền thêm. |
| Tiêu đề/mô tả Section và hộp | Thêm Gợi ý AI, viết ngắn hơn, rõ hơn | Đúng slotId/boxId, ý Outline và fact ID; không đổi số hộp, không ghi đè khóa. |
| CTA | Gợi ý chữ nút | Phải khớp đích: tư vấn/đặt lịch/thanh toán; không đổi URL hoặc hành động thực. |
| FAQ | Gợi ý câu hỏi và diễn đạt câu trả lời | Câu trả lời có dữ kiện; thiếu thì hỏi bổ sung hoặc dùng câu hỏi trung tính. |
| SEO title/meta | Gợi ý trong mục tìm kiếm nâng cao | Giữ giới hạn độ dài và đúng dịch vụ, không hứa TOP/hiệu quả quảng cáo. |
| Nhãn Form, placeholder, thông báo thành công/hết hạn | Gợi ý cách viết dễ hiểu | Không đổi name/type/required/CRM routing, không tự xác nhận đặt lịch. |
| Alt ảnh | Chỉ khi có nội dung ảnh đã xác định | Không suy ra ảnh SEO thành ảnh Spa từ tên dịch vụ; cần adapter riêng nếu chưa có. |
| Giá, ngày giờ, mức giảm, số suất, chế độ timer/offer | **Không dùng AI tự tạo giá trị** | Người dùng nhập/chọn và xác nhận; code tính phần trăm. |
| Review, tên khách, chứng chỉ, cam kết, chính sách | Không tự sinh dữ kiện | Chỉ biên tập dữ kiện thật đã cung cấp, có nguồn và duyệt. |

**Không cắm component Inline AI vào rồi dùng nguyên mặc định:** nó có thông báo “Đã áp dụng — sẽ autosave”, trong khi dialog mới chỉ sửa proposal trước khi Apply. Cần adapter cục bộ cập nhật proposal, wording “Đã chọn gợi ý, chưa áp dụng”, và truyền context hiện đang xem thay vì draft đã lưu cũ. Inline component cũng chưa có đầy đủ goal booking trong type prop hiện tại; phải kiểm tra compatibility trước tái sử dụng.

Gợi ý trong review phải qua validation/fact catalog của Template AI vừa sửa, hoặc contract tương đương được kiểm thử; không mở đường vòng để bỏ AI_EVIDENCE/claims guard. Không tự gọi AI mỗi lần focus/gõ, chỉ khi bấm; có loading/hủy, không áp gợi ý cũ sau khi đổi dịch vụ/field, không trừ lượt lặp do double-click.

## 9. P1-05 — Giải thích đúng khóa, ẩn, chưa duyệt và 0/0 hộp

`retainedLockedCount` đếm slot.locked; collector có thể đặt locked khi elementHidden. Vì vậy số “32 vị trí khóa” trong ảnh có thể gồm phần ẩn, không nhất thiết 32 vị trí bị người dùng bấm khóa. Chưa có state phiên chụp để chia chính xác từng nhóm.

Đề xuất trạng thái dễ hiểu:

| Trạng thái | Người dùng cần làm |
|---|---|
| Thiếu thông tin bắt buộc | Mở đúng ô và điền/chọn. |
| Chưa duyệt thay nội dung đã chỉnh | Duyệt thay hoặc giữ nguyên có chủ đích. |
| Đang khóa | Giữ nguyên; chỉ đưa thao tác mở khóa vào tùy chọn rõ ràng, không yêu cầu nhập vào ô disabled. |
| Đang ẩn | Không phải việc cần nhập ngay; không tự mở lại. |
| Đã có đề xuất | Chưa đồng nghĩa được chọn/applied. |
| Đã chọn đủ nội dung của phần | Chuẩn bị Apply, vẫn cần kiểm chất lượng/dữ kiện. |
| Chưa có gói/box hiển thị | Thay “0/0 hộp” bằng lý do thực tế, không suy ra thiếu nội dung hoặc thành công. |

Giữ riêng số hộp có đề xuất, chọn đủ và applied như P0 đã sửa; chỉ đổi cách trình bày để dễ hiểu, không cộng các số này thành một phần trăm hoàn tất giả.

## 10. Cấu trúc luồng người mới nên dùng

1. **Thông tin:** lấy thương hiệu/dịch vụ từ hồ sơ/danh mục đang có. Hiện nhóm đang thiếu đầu tiên; mô tả/khách hàng có Gợi ý AI. Tách nhóm Giá & lịch, Ảnh, Thông tin bổ sung bằng disclosure rõ ràng; không nhân đôi cùng một dữ liệu ở hai nơi.
2. **Tạo đề xuất:** giữ trạng thái/hủy hiện có. Không thêm màn hình hoặc wizard dài mới.
3. **Xem đề xuất theo outline:** mặc định tới phần cần kiểm tra đầu tiên; từng phần mở gồm các hộp, ô đúng kiểu và nút gợi ý phù hợp. Focus ô đồng bộ preview.
4. **Footer duyệt và áp dụng:** một việc chính, hiện rõ tác động thay thế/ẩn; nội dung cũ được giữ hoặc khóa phải được giải thích.
5. **Sau áp dụng:** báo số thực đã cập nhật và việc còn lại, có đường xem/hoàn tác; giữ trạng thái bản nháp/public rõ ràng.

Mục tiêu giảm thao tác và chữ phải đọc, không cắt mất trường. Không giảm input bắt buộc của API bằng cách gửi ví dụ mờ như dữ liệu thật; nếu muốn người dùng chỉ nhập brand/service thì phải có luồng lấy/gợi ý và duyệt các dữ kiện còn thiếu theo contract.

## 11. Phạm vi kế thừa và triển khai từng đợt

| Đợt | Phạm vi | Điều kiện chuyển đợt |
|---|---|---|
| A — thao tác và dữ liệu | Footer cố định/lý do khóa; date/time picker + currency + enum đúng kiểu; focus/scroll tới vị trí | Các case cản thao tác và lịch/giá PASS, cleanup PASS. |
| B — tổ chức nội dung | Accordion Section/hộp; một vùng cuộn; cảnh báo theo hành động; nhãn/ví dụ mờ | Đủ trường/IDs/khóa/ẩn, không mất lựa chọn hoặc nội dung khi đóng/mở; responsive PASS. |
| C — Gợi ý AI tại chỗ | Nối adapter vào AI hiện có, context/fact IDs/abort/stale, mục advanced | AI/evidence/claims/credit/idempotency hồi quy đạt; người mới thao tác hoàn thành được. |

Whitelist dự kiến: dialog/CSS Template Content, các component nhỏ Landing Page phục vụ form/footer/điều hướng; shared adapter/validation lịch nếu thật sự cần. Tách scope sửa dữ liệu khỏi CSS đơn thuần.

Giữ nguyên palette, builder layout/drag-drop/Row–Column, IDs, apply atomic, history, Form CRM, preview/public, AI evidence và quyền. Không sửa Auth, sidebar app dùng chung, Facebook App Review, OAuth/callback/scopes/Pages, policies hoặc domain marketingautoaz.com. Không sửa trực tiếp Auto Post chỉ để dùng date picker.

## 12. Kiểm thử và giới hạn của báo cáo

Đã đọc source web/shared/API/renderer và 6 ảnh đính kèm. Các nhận định về footer, handler focus, textarea, disabled, datetime và sanitizer có bằng chứng source. Chưa mở trình duyệt/tái hiện session của người dùng, chưa lưu giá/lịch thử, chưa đo cuộn/contrast hoặc chạy suite UI trong lượt này. **Không có test chức năng PASS mới được tuyên bố.**

Danh sách expected cần chốt khi triển khai nằm tại [ACCEPTANCE-PLAN.md](./ACCEPTANCE-PLAN.md), tất cả CHƯA CHẠY. Khi được triển khai, dùng Test Lab theo AGENTS.md, ghi input/expected/actual từng bước, test fixture cô lập, cleanup/baseline riêng; không restore DB website.

[Bằng chứng không thay đổi source/runtime trong khoảng lập báo cáo](./AUDIT-VERIFICATION.json). Không dùng đối chiếu hash thay cho kiểm thử UI hoặc kết luận toàn bộ Facebook App Review đã PASS.
