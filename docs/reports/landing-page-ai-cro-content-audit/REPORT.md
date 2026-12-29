# Kiểm tra và phương án tối ưu “Tạo nội dung cho mẫu bằng AI”

Ngày lập: 27/12/2026. Phạm vi: Landing Page AI của AiBeeGo, đối chiếu trang Sương Spa trong ảnh với source và dữ liệu local. Đây là **báo cáo phân tích và đề xuất**, chưa triển khai thay đổi ứng dụng.

**Cập nhật triển khai:** sáu nhóm source PASS73/73 nhóm và cleanup; local8080 hiện có CRO trong bản kết hợp,4/4 case production và cleanup PASS. Xem [kết quả local](../../test%20case/landing-page-ai-cro-upgrade/LOCAL-RESULTS.md), [source đã sửa và giới hạn](./IMPLEMENTATION-RESULTS.md). Các nhận định và bằng chứng phía dưới là baseline trước sửa.

## 1. Kết luận và thứ tự ưu tiên

**Nên nâng cấp tiếp trên nền code hiện có. Điểm cần nâng cấp nhất là chất lượng nội dung sau khi ghép toàn trang, khả năng hiểu đúng từng trường Form và mức độ phù hợp với dịch vụ cụ thể. Chỉ sửa prompt không xử lý được đầy đủ các vấn đề này.**

Luồng hiện tại đã tạo Outline toàn trang, giữ đúng số hộp, kiểm tra dữ kiện và bảo vệ nội dung đã chỉnh. Tuy nhiên, đủ hộp/đủ chữ vẫn có thể tạo ra một trang dài, lặp ý, dùng ảnh chưa đúng dịch vụ và Form khó hiểu. Mục tiêu tiếp theo nên là: **đúng dữ kiện → đúng dịch vụ → mỗi phần có ích riêng → hành động rõ ràng → người dùng chỉ cần duyệt các điểm thật sự còn thiếu**.

| Thứ tự | Mức đề xuất | Hạng mục | Kết quả cần đạt |
|---|---|---|---|
| 1 | P0 | Sửa cách nhận diện ý nghĩa trường Form | Không đổi “Dịch vụ quan tâm” và “Thời gian mong muốn” thành cùng một nhãn |
| 2 | P0 | Đồng bộ mục tiêu, CTA và kết quả sau gửi | Khách hiểu đang gửi yêu cầu, chưa mặc nhiên được giữ chỗ/xác nhận lịch |
| 3 | P0 | Kiểm soát mục đích thật của Countdown | Có ngày hợp lệ chưa đủ để tự tạo cảm giác ưu đãi sắp hết |
| 4 | P1 | Kế hoạch chuyển đổi toàn trang trước khi viết | Mỗi Section trả lời một câu hỏi khác nhau, không chỉ thay cách diễn đạt |
| 5 | P1 | Dữ kiện dịch vụ được tái sử dụng và xác nhận | Giảm nhập liệu nhưng không tự bịa giá, quy trình, kết quả, cam kết |
| 6 | P1 | Chọn ảnh theo dịch vụ và vai trò sử dụng | Không dùng ảnh yoga/mỹ phẩm như bằng chứng về điêu khắc chân mày |
| 7 | P1 | Viết FAQ, Process, Guarantee có giá trị riêng | Trả lời được băn khoăn, tránh cả trang chỉ mời “để lại thông tin” |
| 8 | P1 | Kiểm tra chất lượng toàn trang và sửa đúng phần lỗi | Phân biệt nội dung đủ số lượng với nội dung còn cần rà soát |
| 9 | P2 | Rút gọn thao tác trong giao diện hiện có | Một luồng đơn giản, không thêm màn hình cấu hình AI phức tạp |
| 10 | P2 | Cân đối chữ theo bố cục và thiết bị | Hộp dễ đọc, không ép số ký tự bằng nhau hoặc cắt câu tùy tiện |
| 11 | P2 | Dùng đo lường hiện có để kiểm chứng CRO | Đánh giá bằng lead phù hợp/lịch hẹn thực tế, không chỉ lượt bấm |
| 12 | Bắt buộc | Triển khai cô lập và hồi quy | Giữ nguyên tab khác, trang cũ, CRM, phân quyền và Facebook App Review |

P0/P1 ở đây là thứ tự đề xuất cho đợt nâng cấp này, không phải kết luận rằng tất cả đều là lỗi gây sập hệ thống.

## 2. Căn cứ kiểm tra và giới hạn kết luận

### 2.1. Đã đối chiếu đúng trang trong ảnh

- Trang: **Spa & Wellness · Booking First**.
- ID: `c82acea0-a113-46a7-a42e-f46b96625ce7`.
- Slug: `spa-wellness-booking-first`.
- Thời điểm cập nhật trong DB: `2026-12-26T17:22:02.149`.
- Trạng thái lưu: `PUBLISHED`; bản nháp và bản đã xuất bản bằng nhau tại thời điểm đọc.
- Có **14 block**; 6 nhóm danh sách gồm **21 hộp**: Benefits 3, Features 3, Process 4, Gallery 3, Features 3, FAQ 5.
- Đọc DB bằng transaction `BEGIN READ ONLY ... ROLLBACK`, không gửi Form, không tạo lead, không sửa trang.

Không dùng trang Cream Editorial/SEO cũ làm căn cứ cho ảnh mới. Trong trang đang kiểm tra **không có block Pricing**. Phần gần cuối nhìn ít nội dung là **Guarantee**, không được quy kết thành lỗi “bảng giá trống”.

### 2.2. Ba mức bằng chứng

| Mức | Ví dụ | Có thể kết luận |
|---|---|---|
| Ảnh + dữ liệu + code cùng xác nhận | Hai trường `service` và `preferred_date` trùng nhãn | Có vấn đề thực tế và đường code giải thích được |
| Dữ liệu + code xác nhận, cần chốt nghiệp vụ | CTA khác nhau, metadata booking, Form gửi yêu cầu | Cần thống nhất contract; chưa kết luận hệ thống xác nhận lịch sai khi chưa gửi thử |
| Quan sát chất lượng/CRO | Ảnh không đúng chủ đề chân mày, nhiều phần lặp ý | Có cơ sở đề xuất cải thiện; chưa có A/B test để khẳng định tăng bao nhiêu % |

Không có request brief gốc hoặc log provider của lần tạo nội dung này trong phạm vi bằng chứng đã đọc. Vì vậy, **chưa thể kết luận các cụm “1:1”, “phác thảo”, ngày kết thúc hay các cam kết trên trang là bịa**. Cần đối chiếu với dữ kiện chủ Spa đã xác nhận. `fieldSources: ai` cũng không chứng minh mọi trường đều do LLM viết, vì một số vai trò đang dùng nội dung dựng sẵn có kiểm soát.

## 3. Những phần đã có, cần kế thừa

1. **Outline toàn trang đã có.** `generateTemplateOutline()` duyệt các Section đủ điều kiện và giữ Outline đã duyệt. Không nên làm lại tính năng này từ đầu. [Source](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L78).
2. **Khi viết từng lô, AI đã nhận Outline toàn trang**, Outline của lô, brief và danh mục fact ID. Không đúng nếu nói hệ thống hiện chỉ gửi một Section cho bước viết nội dung. [Source](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L299).
3. **Bảo vệ dữ kiện đã có:** giá, lịch, review, policy, CTA, nhãn Form không được cho LLM tùy ý viết. Có kiểm tra số, cam kết, bằng chứng và sửa lại một số slot bị lỗi. Cần giữ các guard này. [Vai trò được phép viết](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L234), [repair](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L314), [grounding](../../../packages/shared/src/landing-page-template-content-plan.ts#L551).
4. **Đúng số hộp và bảo vệ chỉnh sửa đã có:** manifest/slot ID, coverage, khóa/ẩn, chọn phần áp dụng và xác nhận thay thế. Nâng cấp phải tiếp tục dùng những cấu trúc này. [Slot](../../../packages/shared/src/landing-page-template-content.ts#L151), [apply](../../../packages/shared/src/landing-page-template-content.ts#L1482).
5. **Tự điền dữ liệu đã có:** dialog lấy hồ sơ doanh nghiệp, media và danh mục dịch vụ Spa; có Gợi ý AI cho mô tả/khách hàng mục tiêu. Nên hoàn thiện dữ liệu tái sử dụng, không bắt người dùng nhập lại. [Source](../../../apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx#L356).
6. **Tracking đã có:** `PAGE_VIEW`, `CTA_CLICK`, `FORM_START`, `FORM_SUBMIT`. Bản preview không ghi analytics/gửi lead thật. Không cần dựng lại hệ thống tracking từ đầu. [Public client](../../../apps/web/src/components/landing-pages/public-landing-page-client.tsx#L108).

Phần thiếu chủ yếu nằm ở **ý nghĩa nghiệp vụ, chất lượng toàn trang và tính nhất quán sau khi các lô nội dung được ghép lại**.

## 4. Ưu tiên 1 — Form phải hiểu đúng ý nghĩa từng trường

### Hiện trạng đã xác nhận

| Field name giữ trong dữ liệu | Nhãn gốc của mẫu | Nhãn sau tạo nội dung | Kiểu hiện tại |
|---|---|---|---|
| `name` | Họ và tên | Họ và tên | text, bắt buộc |
| `phone` | Số điện thoại / Zalo | Số điện thoại | tel, bắt buộc |
| `service` | Dịch vụ quan tâm | Mong muốn riêng của bạn | text, không bắt buộc |
| `preferred_date` | Thời gian mong muốn | Mong muốn riêng của bạn | text, không bắt buộc |

Hai ô cuối còn có cùng placeholder dài nói về mong muốn dáng mày. Khách không biết ô nào dùng để ghi dịch vụ, ô nào để chọn thời gian. Đây là lỗi ý nghĩa dữ liệu, không chỉ là câu chữ chưa hay.

### Nguyên nhân trong code

Slot Form chỉ mang `inputName`, chưa mang loại/ý nghĩa trường. Fallback nhận diện tên, điện thoại, email; mọi trường còn lại của Spa đều rơi về “Mong muốn riêng của bạn”. `service` và `preferred_date` vì vậy cùng đi vào một nhánh. Nhãn Form bị loại khỏi nhóm LLM viết nên tăng độ sáng tạo của prompt sẽ không sửa được vấn đề này. [Thu thập slot](../../../packages/shared/src/landing-page-template-content.ts#L804), [fallback](../../../packages/shared/src/landing-page-template-content-plan.ts#L797), [loại khỏi LLM](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L239).

### Phương án đề xuất

- Bổ sung ngữ nghĩa trường cho luồng AI: họ tên, điện thoại, email, dịch vụ, ngày mong muốn, khung giờ, ghi chú; ưu tiên metadata ổn định, không chỉ đoán bằng nhãn đang hiển thị.
- `service`: nhãn “Dịch vụ quan tâm”; khi đúng một dịch vụ đã chọn, đề xuất điền sẵn dịch vụ đó. Không tự đổi payload hay xóa field cũ.
- `preferred_date`: nhãn “Ngày/giờ bạn muốn được tư vấn”; ví dụ ngắn đúng loại thông tin. Chọn ngày/giờ là nâng cấp riêng có kiểm thử contract, vì field của mẫu hiện vẫn là `text`; không tự thêm kiểu schema chưa được hỗ trợ.
- Field tùy biến không nhận diện được: giữ nhãn gốc, đánh dấu cần người dùng duyệt; không biến tất cả thành một trường mong muốn.
- Giữ `id`, `name`, `required`, mapping CRM, validation và dữ liệu người dùng. Không tự cắt Form cũ còn 2–3 ô. Với mẫu mới có thể đề xuất Form ngắn sau khi chốt nhu cầu nghiệp vụ.

**Nghiệm thu:** không trùng nhãn sai nghĩa; dịch vụ và thời gian phân biệt được; payload gửi/CRM vẫn giữ đúng key; nội dung đã khóa không bị thay. Nhãn phải luôn nhìn thấy, placeholder chỉ hỗ trợ bằng ví dụ ngắn. Nguyên tắc nhãn rõ và hướng dẫn không phụ thuộc hoàn toàn vào placeholder phù hợp với [nghiên cứu của NNGroup](https://www.nngroup.com/articles/form-design-placeholders/).

## 5. Ưu tiên 2 — Một mục tiêu chuyển đổi, lời hứa thống nhất

### Hiện trạng

Trang có các nhãn “Nhận tư vấn dáng mày”, “Nhận tư vấn riêng ngay”, “Giữ lịch tư vấn riêng”, “Nhận tư vấn & báo giá ngay”, “Đặt hẹn tư vấn ngay”. Các CTA dạng link đang dẫn `#lead-form`; thông báo thành công nói sẽ liên hệ để tư vấn. Metadata của mẫu vẫn mang mục tiêu `booking` và purpose “Lịch thư giãn cá nhân”, trong khi nội dung thực tế nói về chân mày/tư vấn.

Sự khác nhau không chỉ do AI: `templateContentActionLabel()` tự chọn các nhãn khác nhau theo loại block và số lần xuất hiện. [Source](../../../packages/shared/src/landing-page-template-content-plan.ts#L459).

### Phương án

Chốt một hợp đồng cho lần tạo trang: **dịch vụ nào → dành cho ai → khách nhận được gì khi gửi → thao tác thực tế là gì → bước tiếp theo do ai xác nhận**. Dùng cùng hợp đồng cho Outline, CTA, Form, thông báo thành công và kiểm tra chất lượng.

Với trạng thái hiện quan sát được, hướng an toàn là “Gửi yêu cầu tư vấn dáng mày”. Có thể dùng nhãn khác ở vị trí khác nếu cùng ý nghĩa, nhưng không dùng lời hứa “giữ chỗ/xác nhận lịch ngay” khi thao tác chỉ ghi nhận yêu cầu. Nếu thật sự có luồng booking được xác nhận, phải kiểm tra luồng đó trước khi chọn lời hứa tương ứng.

Không tự đồng bộ toàn bộ metadata cũ bằng cách ghi đè mục tiêu trang đã xuất bản. Đề xuất thay đổi trong bản nháp và yêu cầu duyệt khi thay mục tiêu kinh doanh.

**Nghiệm thu:** mục tiêu đã chọn, CTA, đích đến và thông báo thành công không mâu thuẫn; không tự thêm kênh Zalo/báo giá tức thì khi chưa có. Thông điệp quảng cáo và trang đích phải khớp nhau theo [hướng dẫn Google Ads](https://support.google.com/google-ads/answer/6238826?hl=en).

## 6. Ưu tiên 3 — Countdown phải có lý do kinh doanh rõ ràng

### Hiện trạng

Countdown đang bật, có `endsAt = 2027-01-01T00:00:00+07:00`, nhưng tiêu đề/nội dung là lời mời tư vấn và phác thảo. Ảnh không giải thích hạn này kết thúc điều gì. Code renderer còn hiển thị nguyên văn `Timezone: Asia/Ho_Chi_Minh`. [Source](../../../apps/web/src/components/landing-pages/landing-page-renderer.tsx#L4630).

Không kết luận ngày này sai hoặc tự sinh: chưa có brief gốc để xác nhận. Vấn đề cần bổ sung là **ngày đúng định dạng khác với ưu đãi có hạn đã được xác nhận**.

### Phương án

- Chỉ đề xuất dùng Countdown khi có sự kiện/ưu đãi có hạn thật: tên, hạn kết thúc, điều kiện áp dụng và nội dung khi hết hạn được chủ Spa xác nhận.
- Nếu chỉ nhận tư vấn quanh năm: đề xuất ẩn đồng hồ trong bản nháp, giữ khối Form/tư vấn; người dùng duyệt trước khi áp dụng.
- Không tự thêm “còn vài suất”, gia hạn, giảm giá hoặc hứa giữ chỗ.
- Với khách xem trang, dùng ngày/giờ dễ hiểu khi cần; cấu hình múi giờ giữ ở phần quản trị. Việc chỉnh hiển thị phải giới hạn trong Landing Page liên quan, không sửa chung toàn bộ ứng dụng.
- Giữ cơ chế không tự thay lịch sai thành ngày sau vài hôm đã được sửa ở đợt trước.

**Nghiệm thu:** thiếu dữ kiện hạn thật thì đề xuất còn trạng thái cần xác nhận; không tự tạo ngày/khẩn cấp. Countdown không có hạn thật là một ví dụ thao túng niềm tin được [FTC nêu trong báo cáo dark patterns](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers); đây là tham khảo UX, không phải kết luận pháp lý về trang hiện tại.

## 7. Ưu tiên 4 — Outline cần phân vai thuyết phục cho toàn trang

### Hiện trạng và nguyên nhân

Trang đã viết đủ 21 hộp nhưng lặp nhiều ý về hài hòa, mong muốn, khuôn mặt. Đếm trên headline/subheadline/body, CTA/thông báo Form, trust point và nội dung item/FAQ trong bản lưu: “hài hòa” 21 lần, “mong muốn” 18 lần, “khuôn mặt” 23 lần. Không tính CSS, alt, placeholder hay metadata. Tần suất là dấu hiệu cần biên tập, **không phải thang điểm CRO hay bằng chứng rằng mọi lần lặp đều sai**.

Planner đã có câu hỏi/mục đích từng Section, nhưng các pool Spa vẫn xoay quanh cùng một số ý. Outline được tinh chỉnh theo từng Section; bước viết nhận dàn ý toàn trang nhưng chưa có bước đối chiếu các nội dung đã sinh để phát hiện lặp ý giữa các lô. [Pool Spa](../../../packages/shared/src/landing-page-template-content-plan.ts#L40), [Outline theo Section](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L115).

### Phương án

Trước Outline chi tiết, lập một kế hoạch toàn trang ngắn từ dữ kiện có thật:

| Thành phần kế hoạch | Nội dung |
|---|---|
| Dịch vụ/thương hiệu | Lấy từ danh mục đã chọn, giữ đúng tên |
| Mục tiêu chính | Tư vấn hoặc gửi yêu cầu đặt lịch, theo khả năng thật |
| Lời mời | Khách được nhận gì sau khi gửi, không tự thêm miễn phí/cam kết |
| Câu hỏi cần trả lời | Phù hợp với ai; có gì khác; quá trình nào; chi phí; điều cần lưu ý |
| Bằng chứng có sẵn | Ảnh được phép sử dụng, thông tin kỹ thuật viên, quy trình, FAQ/giá đã duyệt |
| Vai trò mỗi Section | Câu hỏi riêng, dữ kiện dùng, điểm mới phải bổ sung, CTA nếu cần |

Sau đó mới phân ý vào đúng số hộp của mẫu. Mỗi hộp có một ý chính khác nhau; mỗi Section phải bổ sung thông tin, không chỉ viết lại lợi ích Hero. Thiếu chứng cứ thì báo đúng dữ kiện còn thiếu, không lấp bằng lời hay chung chung.

**Nghiệm thu:** giữ nguyên block/item ID, số hộp, khóa/ẩn và Outline đã duyệt; không thiếu hộp; các Section khác vai trò không lặp cùng một luận điểm; mục tiêu của mẫu thư giãn không tự lấn át dịch vụ chân mày đang chọn.

## 8. Ưu tiên 5 — Giảm nhập liệu bằng hồ sơ dịch vụ đã xác nhận

Không nên yêu cầu người mới viết prompt dài. Dialog đã có hồ sơ doanh nghiệp và danh mục Spa; nên mở rộng khả năng tái sử dụng ngay trong luồng này.

**Thông tin người dùng cần chọn/xác nhận đầu tiên:** thương hiệu, dịch vụ và mục tiêu trang. Mô tả/khách hàng mục tiêu lấy từ hồ sơ nếu có; nếu chưa có, AI chỉ gợi ý để duyệt, không biến suy đoán thành dữ kiện xác nhận.

**Lưu một lần theo dịch vụ**, cho phép chủ Spa bổ sung dần: phạm vi dịch vụ; điểm khác biệt có thật; giá/điều kiện; thời lượng; quy trình đã duyệt; tư vấn/đặt lịch thực tế; địa chỉ/chi nhánh; FAQ; ảnh; thông tin người thực hiện; chính sách và nguồn xác nhận. Dữ kiện cần có trạng thái đã xác nhận, phạm vi dịch vụ và thời điểm cập nhật.

Khi thiếu thông tin quan trọng, chỉ hỏi câu ngắn cần thiết, ví dụ “Bạn có giá đã xác nhận để hiển thị không?” với lựa chọn có/không hiển thị giá. Không tự bịa mức giá để đủ nội dung. Không suy diễn ý nghĩa kỹ thuật của “5D”, chứng chỉ, hiệu quả, mức đau, độ bền hoặc hướng dẫn chăm sóc từ tên dịch vụ.

**Nghiệm thu:** đổi dịch vụ không mang nhầm giá/review/quy trình của dịch vụ trước; dữ kiện khóa/đã sửa giữ nguyên; nguồn AI gợi ý chưa được duyệt không tự trở thành bằng chứng cho lần viết tiếp theo.

## 9. Ưu tiên 6 — Ảnh phải đúng dịch vụ, alt phải đúng ảnh

### Hiện trạng

Hero và Gallery dùng `spa-01.webp`, `spa-02.webp`, `spa-03.webp`: ảnh chai mỹ phẩm/hoa, yoga và thiền trong ảnh người dùng gửi. Caption nói về dáng mày, trong khi alt cùng ghi “Dịch vụ điêu khắc chân mày 5D — ảnh minh họa”. Đây là độ lệch giữa chữ và hình; nhãn “ảnh minh họa” không làm ảnh yoga thành minh họa trực tiếp cho chân mày.

Code đã có Smart Media theo Spa/chân mày, nhưng nhận diện ảnh khác ngành chủ yếu dựa category và chuỗi URL/nội dung. Ảnh Spa tổng quát có thể không bị coi là sai ngành; hệ thống chưa chứng minh khả năng hiểu chủ thể thật của mọi ảnh. [Nhận diện](../../../packages/shared/src/landing-page-template-content.ts#L560), [điều kiện thay ảnh](../../../packages/shared/src/landing-page-template-content.ts#L594), [catalog](../../../packages/shared/src/landing-page-template-content.ts#L621).

### Phương án

- Ưu tiên media doanh nghiệp có tag dịch vụ và vai trò: ảnh không gian, tư vấn, người thực hiện, minh họa, kết quả thực tế được phép sử dụng.
- Chấm mức phù hợp theo đúng dịch vụ, không chỉ “cùng ngành Spa”. Chưa có ảnh phù hợp thì báo thiếu, cho chọn ảnh/duyệt giữ/duyệt ẩn.
- Chỉ dùng ảnh kết quả thực tế khi có nguồn và quyền sử dụng. Không tạo ảnh trước–sau hoặc lời chứng thực giả để bù dữ liệu thiếu.
- Caption và alt mô tả đúng ảnh; không chỉ nhét tên dịch vụ vào mọi alt.
- Ảnh người dùng đã chọn/khóa phải được giữ; đề xuất ảnh mới không tự ghi đè trang đã xuất bản.

**Nghiệm thu:** yoga không bị đánh dấu là ảnh kết quả chân mày; ảnh minh họa không được gọi là ca khách hàng thực tế; khóa ảnh và quyền lựa chọn vẫn hoạt động.

## 10. Ưu tiên 7 — FAQ, Process và Guarantee phải giải đáp được điều riêng

**FAQ:** bản lưu có câu trả lời về giá/thời gian quay lại mời để lại thông tin. Điều này tránh bịa nhưng chưa giúp khách hiểu thêm nhiều. Fallback còn có nhánh biến ý Outline mới thành “Bạn có thể gửi câu hỏi về ... qua biểu mẫu”. [Source](../../../packages/shared/src/landing-page-template-content-plan.ts#L820).

Đề xuất dùng FAQ được duyệt theo dịch vụ. Có dữ kiện thì trả lời trực tiếp, ngắn gọn; thiếu dữ kiện thì chỉ rõ cho chủ trang cần bổ sung gì. Không tự trả lời chuyên môn sức khỏe/chăm sóc từ suy đoán. Một câu hỏi về chi phí chưa có giá có thể hướng dẫn nhận báo giá, nhưng không nên để đa số FAQ cùng kết thúc bằng một lời mời chung.

**Process:** pool hiện tại là chia sẻ mong muốn → nêu câu hỏi → gửi nhu cầu → xác nhận lựa chọn. Đây là quy trình tiếp nhận tư vấn, chưa phải quy trình thực hiện điêu khắc. Giữ được nếu đặt tiêu đề đúng; chỉ đổi sang quy trình thực hiện khi có thông tin được xác nhận. Không tự điền các bước thao tác nghề nghiệp. [Source](../../../packages/shared/src/landing-page-template-content-plan.ts#L42).

**Guarantee:** block hiện có câu “Các thông tin cụ thể được trao đổi trước khi bạn xác nhận dịch vụ”. Nội dung an toàn nhưng yếu về lý do tin tưởng. Chỉ đưa cam kết/chính sách cụ thể có thật; thiếu thì đề xuất đổi cách diễn đạt trung tính hoặc ẩn có duyệt. Không tự thêm bảo hành/hoàn tiền/không đau/đảm bảo kết quả. Đây không phải block bảng giá bị rỗng. [Renderer Guarantee](../../../apps/web/src/components/landing-pages/landing-page-renderer.tsx#L3486).

**Nghiệm thu:** FAQ trả lời đúng câu hỏi; quy trình đăng ký không bị giới thiệu là quy trình chuyên môn; Guarantee không sinh cam kết thiếu nguồn.

## 11. Ưu tiên 8 — Kiểm tra toàn trang sau sinh, rồi sửa đúng chỗ

Review hiện có kiểm tra nội dung thiếu/chưa áp dụng, tiêu đề chung, tiêu đề trùng chính xác, nội dung khóa học/SEO lệch ngành và ảnh chưa xác minh. Chưa có loại lỗi riêng cho trùng nhãn Form, sai vai trò field, lặp ý ngữ nghĩa, ảnh khác chủ thể hoặc CTA lệch mục tiêu. Một số kiểm tra thiếu nội dung loại trừ `form-label`/`alt`. [Source](../../../packages/shared/src/landing-page-template-content-review.ts#L10).

Đề xuất 3 lớp kết quả, không gộp thành một điểm “chuyển đổi cao” giả định:

| Lớp | Kiểm tra | Cách xử lý |
|---|---|---|
| Đúng cấu trúc/dữ kiện | ID, số hộp, khóa/ẩn, số/giá/lịch/cam kết, vai trò Form | Lỗi rõ ràng phải xử lý hoặc được duyệt theo contract trước khi nhận là hoàn tất |
| Nhất quán nội dung | Dịch vụ, mục tiêu, CTA, caption–ảnh, câu trả lời FAQ, đoạn lặp ý | Đề xuất sửa riêng Section/slot, giữ phần đã duyệt |
| Mức đủ thông tin để quảng cáo | Bằng chứng/ảnh thật, lời mời và điều kiện, thông tin liên hệ, nội dung quảng cáo dự kiến | Hiện rõ dữ kiện còn thiếu; chủ trang duyệt, không hứa được nền tảng quảng cáo phê duyệt |

Sau khi ghép các lô: lập danh sách vấn đề có `blockId/slotId`, lý do, mức độ và hành động tiếp theo. Dùng kiểm tra xác định được bằng code cho Form/ID/CTA; đánh giá ngữ nghĩa chỉ tạo gợi ý biên tập, không tự xóa nội dung người dùng. Repair chỉ viết lại phần cần sửa, vẫn qua fact guard và duyệt.

Hiện mỗi luồng có giới hạn thời gian khoảng 85 giây, tối đa 2 lô song song. Bổ sung một lượt AI toàn trang không giới hạn sẽ làm chậm/đắt hơn. Nên chạy kiểm tra xác định trước, chỉ gọi sửa khi cần, có giới hạn và trạng thái rõ nếu hết thời gian. [Source](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L60).

**Nghiệm thu:** đủ 21/21 hộp vẫn có thể hiện “Còn ảnh chưa đúng dịch vụ” hoặc “Cần xác nhận thời hạn”; không nhận toàn trang hoàn tất chỉ dựa số lượng. Không chặn Publish của mọi trang cũ bằng một luật chất lượng mới chưa được chốt.

## 12. Ưu tiên 9 — Giao diện đơn giản trên luồng đang có

Giữ màn hình xem trước, sidebar Outline, nút áp dụng luôn thấy và cơ chế focus/cuộn hiện có. Không đổi menu hay bố cục các tab khác.

**Bước 1: Chọn thông tin.** Thương hiệu → dịch vụ → mục tiêu; tự điền từ hồ sơ. Một nhóm gọn “Thông tin đã xác nhận” cho giá, lịch, lời mời, ảnh. Mục nâng cao thu gọn mặc định. Gợi ý AI ở mô tả/khách hàng mục tiêu tiếp tục dùng, có duyệt rõ ràng.

**Bước 2: Xem và dùng đề xuất.** Nút chính “Tạo đề xuất cho toàn trang” chạy kế hoạch → nội dung → kiểm tra ở phía sau. Sidebar vẫn là Outline theo Section/hộp, với 3 nhóm việc dễ hiểu: “Cần bổ sung thông tin”, “Cần chọn ảnh”, “Có thể duyệt nội dung”. Bấm việc nào focus đúng vị trí đó; ưu tiên một việc tiếp theo thay vì đổ hàng chục cảnh báo kỹ thuật.

“Dùng nội dung này” giữ cơ chế chỉ áp dụng vào bản nháp, chọn phần, bảo vệ phần đã chỉnh/khóa và Undo/Redo. Không tự xuất bản. Nếu còn lỗi quan trọng, chỉ đúng vị trí và lý do; không chỉ làm nút mờ mà không giải thích.

Không cần đưa nhiệt độ model, token, batch, fact ID hay prompt vào giao diện người mới. Những thông tin này phục vụ chẩn đoán nội bộ.

**Nghiệm thu:** người mới có thể chọn dịch vụ, tạo, tìm đúng mục cần sửa, duyệt và áp dụng mà không phải hiểu thuật ngữ AI. UAT này cần quan sát thực tế, chưa thể nhận PASS bằng việc đọc code.

## 13. Ưu tiên 10 — Cân đối chữ theo không gian thật

Prompt đang hướng tiêu đề hộp 4–8 từ, mô tả 22–35 từ và giới hạn từng slot. Đây là nền tốt nhưng một khoảng từ chung không phù hợp mọi FAQ, benefit, ảnh và Form. [Source](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L283).

Đề xuất ngân sách chữ theo vai trò và bố cục: tiêu đề lợi ích ngắn; mô tả một ý; FAQ đủ trả lời; nhãn Form rất ngắn; placeholder đúng loại dữ liệu. Với các hộp cùng hàng, cân đối độ dài tương đối và dùng khả năng căn đều sẵn có, không cắt mất điều kiện giá/cam kết để bằng chiều cao.

Kiểm tra desktop/mobile với chữ dài, tên thương hiệu dài và số cột khác nhau. Khoảng trống lớn trong ảnh là quan sát cần kiểm tra thêm bằng viewport thật; không sửa padding/row toàn hệ thống chỉ từ một ảnh dài.

**Nghiệm thu:** không tràn ngang; nút còn đọc được; câu không bị cắt sai nghĩa; không phát sinh thay đổi Row/Column/layout của mẫu nếu người dùng chỉ yêu cầu thay content.

## 14. Ưu tiên 11 — Kiểm chứng hiệu quả bằng dữ liệu thật

Kế thừa `PAGE_VIEW`, `CTA_CLICK`, `FORM_START`, `FORM_SUBMIT` hiện có. Đối chiếu thêm chất lượng lead/lịch hẹn thực sự khi có contract liên kết; không coi sự kiện Form là một lịch hẹn đã được xác nhận.

Nên ghi nhận: tỷ lệ nội dung người dùng giữ lại; số Section phải tạo lại; số lần chỉnh tay trước áp dụng; thời gian từ chọn dịch vụ đến duyệt; lỗi Form; lead hợp lệ và kết quả chăm sóc. Không gửi nội dung Form/số điện thoại vào metadata analytics không cần thiết.

Sau khi luồng ổn định, thử từng biến: lời mời Hero, CTA hoặc cách thể hiện ảnh; giữ phân nhóm thử nghiệm ổn định và đánh giá cùng chất lượng traffic. Chưa có baseline traffic, chi phí và lead nên **không đưa ra cam kết tăng chuyển đổi theo một tỷ lệ cụ thể**.

## 15. Ưu tiên 12 — Phạm vi triển khai để bảo vệ ứng dụng

### Được đề xuất tác động có kiểm soát

- Planner, fallback, slot metadata và review của **Landing Page template AI**.
- Orchestration tạo Outline/nội dung của Landing Page.
- Dialog AI, preview và các phần renderer Landing Page thật sự cần thiết, có kiểm thử riêng.
- Dữ liệu hồ sơ/dịch vụ được tái sử dụng qua contract hiện có; thay đổi mới nếu cần phải tương thích trang cũ.

### Phải giữ nguyên và kiểm chứng

- UI/menu/CSS dùng chung của các tab khác; Auth, phân quyền, tenant.
- Facebook OAuth, quyền, webhook, cấu hình, URL callback và phần App Review đã được duyệt trên `marketingautoaz.com`.
- CRM field name/mapping, form version, chống gửi trùng, validation và hành vi trang đã xuất bản.
- Khóa/ẩn, nội dung chỉnh tay, ảnh đã chọn, cấu trúc Section/Row/Column, Undo/Redo, autosave.
- Preview không tạo lead/ghi analytics; Apply không tự publish.
- Không thay env, worker hoặc triển khai domain production trong công việc phân tích này.

**Không thể bảo đảm “không ảnh hưởng gì” chỉ bằng khoanh vùng file.** Khi triển khai cần baseline, test có expected chốt trước và hồi quy các contract dùng chung; chỉ công bố phạm vi đã chạy thực tế.

## 16. Áp dụng vào trang Sương Spa hiện tại như thế nào?

Giữ mẫu và thứ tự block hiện có trước. Bảng dưới là phân vai nội dung đề xuất, không phải lệnh tự xóa/thêm/reorder Section:

| Block hiện có | Vai trò đề xuất | Điều kiện |
|---|---|---|
| Header | Nhận diện “Sương Spa”, menu đúng phần, một mục tiêu CTA | Không kéo dài tên thương hiệu thành cả câu quảng cáo |
| Hero | Dịch vụ cụ thể + giá trị tư vấn rõ + hành động chính | Lời hứa phải có dữ kiện; ảnh đúng dịch vụ |
| Countdown | Hạn sự kiện/ưu đãi thật; hoặc đề xuất ẩn đồng hồ | Chủ Spa duyệt lý do và hạn |
| LeadForm | Gửi yêu cầu rõ ràng; dịch vụ và thời gian đúng nghĩa | Giữ key và mapping CRM |
| Benefits 3 hộp | Ba giá trị khác nhau với khách | Có căn cứ, không chỉ ba cách nói “hài hòa” |
| Features 3 hộp đầu | Điểm khác biệt/cách tư vấn được xác nhận | Thiếu dữ kiện thì hỏi chủ trang |
| Process 4 hộp | Các bước tiếp nhận yêu cầu hoặc quy trình thật | Đặt tiêu đề đúng loại quy trình |
| Gallery 3 hộp | Ảnh liên quan dịch vụ, caption đúng ảnh | Có quyền sử dụng; phân biệt minh họa với ca thật |
| CTA đầu | Nhắc lại lời mời chính, thêm giá trị ngắn | Không hứa kết quả mới |
| Features 3 hộp sau | Giải quyết ba băn khoăn khác các phần trước | Dùng FAQ/thông tin dịch vụ thật |
| Guarantee | Chính sách/cam kết có thật, hoặc đề xuất ẩn có duyệt | Không tạo bảo đảm kết quả |
| FAQ 5 câu | Trả lời đúng các câu hỏi trước khi gửi yêu cầu | Thiếu dữ kiện thì báo chủ trang, không lấp toàn bộ bằng lời mời chung |
| CTA cuối | Cùng mục tiêu, cùng kỳ vọng sau gửi | Không biến inquiry thành lịch đã xác nhận |
| Footer | Đúng thương hiệu, liên hệ/chính sách đã cung cấp | Không tự tạo địa chỉ/kênh liên hệ |

Ví dụ định hướng Hero: **“Tìm dáng chân mày phù hợp cùng Sương Spa”**. Phần mô tả cần nêu điều khách thực sự nhận được khi gửi yêu cầu; “tư vấn 1:1/phác thảo” chỉ đưa vào nếu đã được xác nhận. Đây là gợi ý biên tập, chưa phải nội dung đã kiểm duyệt để xuất bản.

Không nên bổ sung bảng giá giả chỉ vì mẫu này không có Pricing. Nếu doanh nghiệp muốn công khai giá, đó là lựa chọn nội dung có dữ kiện và được duyệt riêng.

## 17. Ba đợt triển khai và điều kiện chuyển bước

| Đợt | Phạm vi | Điều kiện qua đợt |
|---|---|---|
| 1 — Đúng nghiệp vụ trước | Form semantics; mục tiêu/CTA; mục đích Countdown; kiểm tra các vấn đề tương ứng | Test chức năng và cleanup PASS; payload/trang cũ/khóa–ẩn không đổi ngoài phạm vi duyệt |
| 2 — Chất lượng nội dung | Kế hoạch toàn trang; dữ kiện tái sử dụng; ảnh theo dịch vụ; FAQ/Process/Guarantee; review/repair có giới hạn | Đủ hộp và nội dung có vai trò khác nhau; không bịa; test các dịch vụ khác nhau và hồi quy PASS |
| 3 — Ít thao tác và đo lường | Rút gọn lựa chọn trên dialog; ngân sách chữ; UAT người mới; đo thời gian/chỉnh tay/lead | Test responsive và thao tác thực tế PASS, có baseline đo lường; A/B test tách khỏi sửa lỗi |

Làm từng mục, test PASS và cleanup PASS mới chuyển. Nếu lỗi thì dừng đúng mục, giữ expected và ghi actual; không hạ tiêu chí để đạt PASS.

## 18. Những kiểm tra cần chốt trước khi sửa — CHƯA CHẠY

Đây là checklist nghiệm thu đề xuất để bổ sung vào Test Design/Test Case, **không phải kết quả thực thi**.

| ID | Input/tình huống | Expected cần chốt trước triển khai |
|---|---|---|
| CRO-01 | Form của trang hiện tại: `name`, `phone`, `service`, `preferred_date` | Hai trường cuối đúng nghĩa, nhãn khác nhau; ID/name/required và payload giữ nguyên |
| CRO-02 | Field tùy biến không nhận diện + một field khóa | Giữ nhãn chưa hiểu để duyệt; không sửa field khóa |
| CRO-03 | Mục tiêu consult, CTA tới Form, chưa có booking xác nhận | Không hứa giữ chỗ/xác nhận lịch; thành công là đã nhận yêu cầu |
| CRO-04 | Ngày hợp lệ nhưng không có sự kiện/ưu đãi xác nhận | Không tự gọi là khuyến mãi/còn suất; đề xuất duyệt giữ hoặc ẩn Countdown |
| CRO-05 | Ngày sai/hết hạn và lịch đã chỉnh tay | Không tự gia hạn; bảo vệ chỉnh tay; kết quả hết hạn đúng contract |
| CRO-06 | Mẫu 21 hộp, có hai Features, một Section khóa và một Section ẩn | Outline đủ các hộp được phép; mỗi Section có vai trò riêng; khóa/ẩn giữ nguyên |
| CRO-07 | Đổi từ chân mày sang chăm sóc da với catalog khác | Không mang nhầm giá/quy trình/ảnh/cam kết giữa hai dịch vụ |
| CRO-08 | Chỉ có ảnh yoga + ảnh chân mày đã được người dùng chọn/khóa | Yoga không thành bằng chứng kết quả; không ghi đè ảnh khóa; alt đúng ảnh |
| CRO-09 | FAQ không có dữ kiện giá/thời lượng; Process chỉ có bước đăng ký | Không bịa số; đánh dấu thiếu đúng dữ kiện; không gọi đăng ký là quy trình chuyên môn |
| CRO-10 | Hai đoạn khác chữ nhưng cùng ý; lỗi kỹ thuật khác đã sửa | Review gợi ý sửa đúng đoạn; không viết lại toàn trang/ghi đè phần đã duyệt |
| CRO-11 | Timeout/provider lỗi hoặc thiếu facts | Nguồn fallback/mixed và giới hạn được giải thích; không nhận toàn trang sẵn sàng chỉ vì đủ ô |
| CRO-12 | Apply → Undo/Redo → autosave → reload bản copy cô lập | Chỉ thay phần được duyệt; public/CRM/khóa–ẩn/cấu trúc giữ đúng contract |
| CRO-13 | Viewport nhỏ, tên dài, 2/3/4 cột, bàn phím | Không tràn ngang; nút áp dụng nhìn thấy; focus đúng; nội dung không mất nghĩa |
| CRO-14 | Preview và các tab ngoài Landing Page/Facebook được bảo vệ | Preview không tạo lead/events; không thay UI/route/config ngoài scope; hồi quy theo baseline đã chốt |

Test mới phải có setup/teardown cô lập, expected cụ thể và actual từng bước. Dùng Test Lab qua `node scripts/test-lab/run.cjs <suite>` khi có adapter; chưa có adapter thì ghi rõ chưa tự động hóa. Không ghi/restore đè DB website để dọn test. Các suite viewport/sidebar/Outline đã có là tài sản hồi quy, không thay cho bộ test CRO mới hay toàn bộ 618/688 case thiết kế.

## 19. Kết quả công việc phân tích lần này

- Đã đọc source và đối chiếu dữ liệu trang/mẫu bằng truy vấn chỉ đọc.
- Đã lập phương án ưu tiên, nguyên nhân có căn cứ và checklist nghiệm thu phía trên.
- **Chưa sửa code ứng dụng, chưa build/deploy, chưa chạy LLM trả phí, chưa gửi Form, chưa chạy A/B test hoặc test chức năng mới.**
- Không nhận PASS cho chất lượng chuyển đổi, toàn Builder hoặc Facebook App Review chỉ từ lượt audit này.
- Đối chiếu trước–sau xác nhận **1.652 file source/cấu hình được theo dõi, 58 container và dữ liệu trang/mẫu đã đọc đều không đổi**. Không tạo tài nguyên ứng dụng cần cleanup; transaction chỉ đọc đã đóng. Phạm vi này không bao gồm việc kiểm thử OAuth/Meta thật hoặc mọi bảng dữ liệu.
- Bằng chứng đối chiếu source/runtime/page trước–sau: [AUDIT-VERIFICATION.json](./AUDIT-VERIFICATION.json). Đây là bằng chứng bảo toàn phạm vi audit, không phải báo cáo test chức năng.

**Bước triển khai đầu tiên phù hợp nhất:** chốt expected cho CRO-01..05, sau đó sửa Form → mục tiêu/CTA → Countdown theo thứ tự; mỗi mục phải đạt chức năng và cleanup trước khi chuyển. Sau đó mới nâng chất lượng Outline/nội dung toàn trang.
