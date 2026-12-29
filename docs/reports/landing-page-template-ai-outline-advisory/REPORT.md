# Báo cáo tư vấn nâng cấp “Tạo nội dung cho mẫu bằng AI” của Landing Page

Ngày rà soát: 25/12/2026. Phạm vi: đọc source hiện tại và ảnh người dùng cung cấp; tư vấn kiến trúc, giao diện và thứ tự triển khai. **Chưa sửa tính năng, chưa chạy AI thật, chưa chạy test chức năng hoặc thay đổi dữ liệu website trong yêu cầu tư vấn này.**

Mục tiêu sản phẩm: chủ Spa chọn dịch vụ, bấm **Tạo đề xuất mẫu**, nhận nội dung đúng thương hiệu, đủ các hộp nội dung của mẫu và có bản xem trước dễ duyệt. Việc áp dụng vào bản nháp và xuất bản tiếp tục là thao tác có chủ đích. Giữ giao diện xanh đậm/cam hiện tại và vùng Facebook App Review đã duyệt.

## 1. Ưu tiên cao nhất: hoàn thiện việc nhận diện và điền đủ từng hộp nội dung

**Không cần xây lại toàn bộ tính năng.** Source đã có nền tảng lấy vị trí nội dung theo ID, sinh đề xuất, kiểm chứng dữ kiện, xem trước và áp dụng an toàn. Cần nâng từ “xử lý từng ô chữ” lên “hiểu một Section có những hộp nội dung nào và mỗi hộp đảm nhiệm ý gì”.

Đối chiếu hiện trạng:

| Hạng mục | Điều đã có trong code | Phần cần bổ sung |
|---|---|---|
| Nhận diện vị trí | `collectTemplateContentSlots()` lấy headline, mô tả, từng `items[].title/description`, ảnh, Form, SEO… bằng ID ổn định | Gom các vị trí thành hộp nội dung và nhóm cùng hàng; nhận quan hệ Section/Row/Column lồng nhau |
| Kiểm số lượng đầu ra | Validator chặn ID lạ/trùng; vị trí AI bỏ sót được bổ sung bằng fallback và ghi `AI_SLOT_MISSING` | Điều kiện rõ: Section có 3 hộp cần viết thì phải có đúng 3 hộp hoàn chỉnh; không gọi kết quả thiếu dữ kiện là đã hoàn tất |
| Outline | Backend đã lập và gửi `outline` cho AI | Outline có tiêu đề Section, danh sách ý của từng hộp, ID hộp và yêu cầu độ dài; cho người dùng xem/tinh chỉnh khi cần |
| Nội dung cân đối | Có giới hạn ký tự cho từng trường, renderer có các dạng grid/card | Ngân sách chữ theo nhóm hộp và kiểm tra sau render bằng font, chiều rộng thực tế |
| Dữ kiện | Có kiểm tra số liệu/giá/đánh giá/cam kết, phân biệt AI–fallback–user | Phân loại dịch vụ Spa và dữ kiện đã xác nhận; không để suy đoán của AI trở thành thông tin thật |
| Gợi ý đầu vào | Có component/API gợi ý cho luồng tạo trang khác | Tích hợp vào bảng tạo nội dung mẫu; bổ sung hỗ trợ mô tả dịch vụ |
| Giảm nhập liệu | Bảng hiện tại tự điền thương hiệu từ Business Profile | Tận dụng mô tả, dịch vụ, khách hàng và thông tin Spa đã lưu; giữ nội dung người dùng đang nhập |

Bằng chứng chính: [collector/schema](../../../packages/shared/src/landing-page-template-content.ts#L47), [planner/validator](../../../packages/shared/src/landing-page-template-content-plan.ts#L30), [AI service](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L73).

### Quy tắc nghiệp vụ cần chốt

1. Section có 3 hộp văn bản đang hiển thị, không khóa → Outline có đúng 3 ý tương ứng và kết quả có đúng 3 nội dung theo ID hộp.
2. Hộp gồm tiêu đề và mô tả phải có đủ hai phần nếu thiết kế yêu cầu. **3 hộp không đồng nghĩa với 3 trường chữ**: riêng 3 tiêu đề hộp + 3 mô tả + 1 tiêu đề Section đã là 7 trường.
3. Có 2 hộp được sửa và 1 hộp bị khóa → AI viết 2 hộp, giữ hộp khóa; giao diện nói rõ “2 hộp đã tạo, 1 hộp giữ nguyên”.
4. Icon/ảnh trang trí không tự được tính thành một hộp văn bản. Các trường Form và SEO được kiểm riêng.
5. Không tự thêm/bớt hộp, đổi số cột, mở khóa, hiện lại phần người dùng đã ẩn hoặc thay bố cục để vừa nội dung AI.
6. Đánh giá khách hàng, giá, chứng chỉ, thời gian ưu đãi và cam kết chỉ được điền từ thông tin có căn cứ. Nếu thiếu 3 đánh giá thật, không được bịa 3 đánh giá để đạt “đủ 3 hộp”; cần bổ sung hoặc người dùng duyệt ẩn phần đó.

## 2. Outline theo dịch vụ–thương hiệu, gắn đến từng hộp

### 2.1. Nhận định từ source

`TemplateContentSectionPlan` hiện chỉ có `blockId`, `blockType`, `question`, `purpose`, `occurrence`; chưa có danh sách ý theo hộp. `planTemplateContent()` tạo một mục theo mỗi block và chọn câu hỏi theo loại block/lần xuất hiện. Nhánh thông thường còn các câu chung như “Sản phẩm phù hợp với ai?”, “Đặc điểm đã xác nhận”.

Nhánh editorial từ URL có cơ chế chia facts theo item, nhưng hiện được thiết kế chuyên cho nguồn khóa học có dữ kiện giáo trình; chưa phải planner chuyên Spa. Không nên áp nguyên nhánh khóa học cho dịch vụ điêu khắc chân mày. Xem [editorial context và phân vai](../../../packages/shared/src/landing-page-template-editorial.ts#L118).

Đối với các hộp được dựng bằng Row/Column và các block con riêng, slot hiện chưa mang Section cha/Row/Column. Chỉ gom theo `blockId` chưa đủ để mô tả đúng cấu trúc mà người dùng nhìn thấy.

### 2.2. Outline nên có những gì

Ở mức trang: dịch vụ chính, thương hiệu, mục tiêu chuyển đổi, đối tượng gợi ý, thông điệp và thứ tự các phần đang có trong mẫu.

Ở mức Section:

- Tiêu đề chính và vai trò của Section trong hành trình ra quyết định.
- Đúng số ý theo số hộp thực tế; mỗi ý có ID hộp đích và vai trò riêng.
- Facts được phép dùng; điều chưa biết không được khẳng định.
- Giới hạn tiêu đề/mô tả theo nhóm hiển thị; quy tắc ảnh và nút nếu có.

Backend tự lập Outline khi người dùng bấm **Tạo đề xuất mẫu**. Người mới không cần viết prompt hoặc tự chia ý. Mục **Xem dàn ý** mở khi cần, không biến thành một màn hình phê duyệt bắt buộc cho mọi lần tạo.

Chỉ ánh xạ nội dung vào các phần có sẵn của mẫu. Không mặc định thêm 8 Section mới, sắp xếp lại mẫu hoặc xóa những phần AI thấy dư. Với mẫu có nhiều phần giống nhau, planner phân vai theo hành trình và dữ kiện; nếu không đủ dữ kiện thì thông báo cụ thể.

### 2.3. Ví dụ đúng yêu cầu 3 hộp

Đầu vào đã biết: **Sương Spa**, **dịch vụ điêu khắc chân mày**. Chưa có bằng chứng về công nghệ, tay nghề, thời lượng, chính sách dặm lại hoặc kết quả.

**Tiêu đề Section:** “Ba điều cần trao đổi trước khi điêu khắc chân mày tại Sương Spa”.

| Hộp | Ý trong Outline | Ví dụ nội dung có thể dùng khi thông tin còn ít |
|---|---|---|
| 1 | Mong muốn về dáng mày | **Dáng mày bạn mong muốn** — Chia sẻ phong cách và dáng mày đang quan tâm để đặt câu hỏi khi trao đổi với Sương Spa. |
| 2 | Thông tin dịch vụ cần biết | **Thông tin về dịch vụ** — Tìm hiểu cách thực hiện, thời gian dự kiến và chi phí điêu khắc chân mày theo thông tin Spa xác nhận. |
| 3 | Điều cần hỏi về chăm sóc | **Chăm sóc sau thực hiện** — Hỏi rõ hướng dẫn chăm sóc và các lưu ý cần biết trước khi quyết định sử dụng dịch vụ tại Sương Spa. |

Đây là ví dụ biên tập, chưa phải kết quả AI đã chạy hoặc đã đo chiều cao. Khi hồ sơ có facts thực tế, AI thay các câu hỏi chung bằng nội dung cụ thể có căn cứ. Không cần lặp tên thương hiệu/dịch vụ đầy đủ ở mọi hộp.

## 3. Cân đối nội dung và chiều cao bằng cả biên tập lẫn kiểm tra render

**Số chữ gần nhau chưa bảo đảm chiều cao bằng nhau.** Độ dài dòng phụ thuộc chiều rộng hộp, font, cỡ chữ, ảnh, khoảng cách và thiết bị. Hộp 8/12 và 4/12 cần ngân sách chữ khác nhau.

Đề xuất:

1. Nhận diện nhóm hộp đồng dạng cùng hàng. Đọc kích thước/cột hiện có, không giả định mọi hộp rộng bằng nhau.
2. Viết cùng cấp độ chi tiết: tiêu đề ngắn, mô tả cùng số câu, mỗi hộp một ý; không hộp một câu và hộp một đoạn dài.
3. Giá trị thử nghiệm ban đầu cho nhóm 3 hộp đều: tiêu đề khoảng 4–8 từ, mô tả khoảng 22–35 từ. Đây là **ngân sách biên tập cần hiệu chỉnh**, không phải chuẩn cố định cho mọi mẫu.
4. Dùng renderer/CSS hiện có để kiểm preview sau khi font và ảnh sẵn sàng. Kiểm số dòng, tràn, chiều cao nội dung, chiều cao vỏ hộp và vị trí nút.
5. Khi lệch lớn, yêu cầu AI viết gọn/viết lại **nhóm hộp bị ảnh hưởng**, giữ nguyên ý và facts. Không tạo lại toàn trang hoặc cắt mất phần cuối câu.
6. Nếu renderer cần điều chỉnh, chỉ dùng bố trí kéo giãn/flex trong đúng nhóm card thích hợp để vỏ hộp cùng hàng cao bằng nhau và nút thẳng hàng. Không đổi CSS toàn ứng dụng.
7. Mobile một cột ưu tiên chiều cao tự nhiên và khả năng đọc. Không ép mỗi card thành khoảng trắng rất lớn.
8. Giữ nguyên thiết kế chủ đích như masonry, timeline, ảnh tỷ lệ khác nhau hoặc chiều cao người dùng đã chỉnh. Nếu nội dung không vừa vùng đã khóa, báo cần kiểm tra; không tự tăng Section hoặc ghi đè kích thước.

Code hiện có nhiều variant grid/list/masonry trong `ListCards`, nên cần adapter theo variant, không một quy tắc `height` áp cho tất cả. [Renderer danh sách card](../../../apps/web/src/components/landing-pages/landing-page-renderer.tsx#L2460).

Mục tiêu nghiệm thu đề xuất: vỏ card đồng dạng cùng hàng chênh không quá sai số làm tròn 1–2px; không cắt chữ/đè nút. Ngưỡng chênh số dòng và khoảng trống bên trong cần chốt riêng cho từng mẫu sau khi đo. Không dùng `line-clamp`, chữ nhỏ bất thường hoặc đoạn văn đệm để che lỗi.

## 4. Giảm nhập liệu bằng hồ sơ Spa và dịch vụ đã lưu

Bảng hiện tại khởi tạo brief trống, mặc định mục tiêu `sales`, và từ Business Profile chỉ tự điền thương hiệu. Trong khi Business Profile đã có `description`, `productService`, `targetCustomer`, `usp`, liên hệ và nhận diện. Model `Service` có tên, mô tả, giá, thời lượng, nhóm và `organizationId`.

Nguồn: [khởi tạo bảng AI](../../../apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx#L54), [tự điền thương hiệu](../../../apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx#L169), [Business Profile](../../../apps/api/src/landing-pages/landing-pages.service.ts#L1731), [Service](../../../packages/database/prisma/schema.prisma#L2282).

Thứ tự lấy dữ liệu nên là:

1. Nội dung người dùng đang nhập/chỉnh trong lần hiện tại.
2. Brief của lần tạo trước đã được người dùng giữ lại cho đúng trang/dịch vụ.
3. Hồ sơ dịch vụ được chọn, thuộc đúng tổ chức và đang hoạt động.
4. Hồ sơ Spa đã xác nhận.
5. URL người dùng chủ động cung cấp, theo cơ chế đọc URL/nguồn an toàn đang có.
6. Gợi ý AI, được đánh dấu là gợi ý, không nâng thành facts đã xác nhận.

Không tự lấy mẫu chữ demo trong template làm nguồn thông tin doanh nghiệp. Không xem mọi giá trị trong DB là đã được duyệt để quảng cáo: ví dụ `durationMinutes` có mặc định 60; cần phân biệt giá trị mặc định, dữ liệu cũ và thông tin chủ Spa đã xác nhận. Không tự công bố giá 0 hoặc thời lượng mặc định.

Với Spa đã thiết lập hồ sơ, thao tác thường xuyên nên chỉ còn **chọn dịch vụ → Tạo đề xuất mẫu**. Với Spa mới, yêu cầu tên thương hiệu và tên dịch vụ; mô tả/đối tượng có thể được hỗ trợ bằng gợi ý. Muốn có nội dung thương mại cụ thể hơn, bổ sung vài facts thật một lần và tái sử dụng về sau.

Mặc định **Nhận tư vấn** cho ngữ cảnh dịch vụ Spa; cho phép người dùng đổi. Không đổi mặc định của các ngành/luồng khác trên toàn hệ thống.

## 5. Thêm “Gợi ý AI” cho mô tả và khách hàng mục tiêu

Đã có component `LandingPageAiBriefSuggestion` và API `/landing-pages/ai-suggest-brief` ở luồng khác. Component có trạng thái chờ/lỗi/thử lại, chọn một trong ba gợi ý, chống kết quả cũ và idempotency. Nên tái sử dụng.

Tuy nhiên schema hiện chỉ hỗ trợ `targetCustomer`, `painPoint`, `uspBenefits`; **chưa có trường `description`**. Không chỉ thêm một nút rồi gửi tên trường chưa được backend hỗ trợ.

Nguồn: [component gợi ý](../../../apps/web/src/components/landing-pages/landing-page-ai-brief-suggestion.tsx#L18), [schema trường gợi ý](../../../packages/shared/src/landing-page-ai-brief-suggest.ts#L4), [AI gợi ý](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L362).

Đề xuất hành vi:

- **Mô tả dịch vụ — Gợi ý AI:** soạn từ tên dịch vụ và facts đã lưu; cung cấp một bản đề xuất nổi bật và tùy chọn xem thêm hai cách diễn đạt. Không tự khẳng định máy móc, chuyên môn, giảm đau hay chính sách chưa được xác nhận.
- **Khách hàng mục tiêu — Gợi ý AI:** gợi ý nhóm theo nhu cầu tìm hiểu dịch vụ; cho chọn nhanh, vẫn sửa được. Đây là định hướng nội dung, không tự cấu hình đối tượng quảng cáo Meta.
- Không ghi đè đoạn người dùng đang nhập khi request trả về muộn. Đổi dịch vụ/thương hiệu phải làm gợi ý cũ hết hiệu lực.
- Lưu brief đã duyệt theo trang/dịch vụ, có nguồn gốc và phiên bản; không lưu nhầm dữ liệu giữa các tổ chức.

Với chỉ tên dịch vụ, AI có thể đề xuất mô tả trung tính hoặc câu hỏi cần làm rõ; không thể xác nhận lợi thế thực tế của một Spa từ tên gọi.

## 6. Giao diện đề xuất: giữ bảng hiện tại, ưu tiên một đường thao tác

Giữ luồng hai trạng thái **Thông tin → Xem đề xuất** đang có. Các thiết lập ít dùng mở trong “Thông tin bổ sung”. Cách này phù hợp nguyên tắc giảm thông tin phải xử lý ban đầu cho người mới của [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/).

Phác thảo nội dung trong bảng hiện tại, chưa phải mockup đã triển khai:

```text
TẠO NỘI DUNG CHO MẪU

Thương hiệu     Sương Spa              Đã lấy từ hồ sơ · Đổi
Dịch vụ        [Điêu khắc chân mày ▾]
Mục tiêu       ● Nhận tư vấn  ○ Mục tiêu khác

Mô tả dịch vụ                         [✨ Gợi ý AI]
[Đã điền từ thông tin dịch vụ…]

Khách hàng mục tiêu                   [✨ Gợi ý AI]
[Người đang tìm hiểu tạo dáng chân mày…]

▸ Thông tin bổ sung: giá, ảnh, ưu đãi, chính sách
▸ Xem dàn ý dự kiến và các hộp sẽ được điền

                 [✨ Tạo đề xuất mẫu]
```

Ở kết quả:

- Bản xem trước là phần chính; giữ chuyển Desktop/Mobile hiện có.
- Tóm tắt dễ hiểu: “Đã tạo đủ 3/3 hộp trong phần này”, “1 phần cần thêm thông tin”. Không bắt người dùng hiểu slot, schema, fallback hoặc mã lỗi AI.
- Outline là danh sách ngắn: tiêu đề phần → ba ý; bấm ý để xem hộp tương ứng.
- Mặc định chọn những đề xuất hợp lệ, không khóa và không ghi đè phần người dùng đã chỉnh; kế thừa cơ chế bảo vệ hiện có.
- Nút chính **Dùng nội dung này**; nút phụ **Sửa thông tin**. Mỗi Section có **Viết lại phần này**. Thao tác duyệt ẩn phần thiếu dữ kiện phải rõ ràng, không tự ẩn hàng loạt mà người dùng không hiểu.
- Thông báo ngắn: “Nội dung sẽ được áp dụng vào bản nháp; trang đang public chưa thay đổi”. Giữ Save/Publish hiện tại.
- Tiến trình theo công việc thật: “Đọc mẫu → Lập dàn ý → Viết nội dung → Kiểm tra”. Chỉ hiện số hộp hoàn tất khi đã kiểm chứng; không chạy phần trăm giả.

Không thêm menu ứng dụng, đổi màu toàn hệ thống hoặc tạo thêm màn hình phức tạp chỉ để dùng AI.

## 7. Quy trình kỹ thuật bên trong một lần bấm

Người dùng thao tác một lần, hệ thống thực hiện có kiểm soát:

1. **Đọc dữ liệu đã xác nhận:** dịch vụ, thương hiệu, facts, mục tiêu, ảnh được phép dùng; scope theo tổ chức/trang và quyền hiện có.
2. **Lập bản đồ mẫu:** Section gốc, block con, Row/Column, item ID, trường được viết, trạng thái ẩn/khóa, nhóm hiển thị và fingerprint cấu trúc.
3. **Lập Outline có cấu trúc:** mỗi Section có tiêu đề và đúng số ý; từng ý gắn ID hộp, facts và ngân sách chữ.
4. **Viết theo nhóm hộp:** ưu tiên gửi cùng tiêu đề Section và các hộp liên quan trong một lô; với nhóm lớn phải giữ Outline/ID/budget chung. Không cắt lô tùy ý khiến tiêu đề và mô tả của một hộp thiếu ngữ cảnh.
5. **Kiểm nội dung:** thiếu/thừa/trùng ID, đủ trường bắt buộc, đúng dịch vụ/thương hiệu, ý trùng, dữ kiện không được phép, demo còn sót và CTA đúng đích.
6. **Kiểm bản xem trước:** render bằng component hiện có, chờ font/ảnh, đo trên kích thước thực. Tính đến preview đang scale; không dùng số pixel đã bị thu nhỏ như số đo layout gốc.
7. **Sửa có giới hạn:** chỉ yêu cầu viết lại nhóm thiếu/lệch; giới hạn số lần và thời gian. Giữ nội dung người dùng đã sửa và kết quả hợp lệ khác.
8. **Trả bản đề xuất:** có mức độ hoàn thiện và vấn đề cụ thể; áp dụng bằng patch engine hiện có, không giao cho model đường dẫn ghi dữ liệu tùy ý.

Hiện AI service chia lô theo 22 slot, giới hạn hai worker và ngân sách khoảng 85 giây; một call tối đa 5.000 token. Cần kế thừa giới hạn, đo thêm thời gian kiểm layout và sửa nhóm trước khi tăng số call. Không gọi model một lần cho từng hộp trên toàn trang. [Batch runner](../../../apps/api/src/landing-pages/landing-page-ai.service.ts#L54).

Nên bổ sung metadata Outline/nhóm hộp theo cách tương thích ngược; dữ liệu trang cũ không bắt buộc có phiên bản mới. Lớp ghi cuối vẫn nhận danh sách `slotId` được server xác định. Có thể đặt tên nội bộ cho `sectionRootId`, `groupId`, `cardId`, `requiredFields`, `factIds`, `layoutFingerprint`; đây là thiết kế đề xuất, chưa tồn tại đầy đủ trong schema hiện tại.

## 8. Kiểm soát việc mẫu thay đổi trong lúc AI đang viết

`applyTemplateContent()` đã kiểm slot hiện tại với snapshot, tôn trọng khóa và hủy áp dụng toàn bộ lựa chọn nếu có conflict. Đây là phần nên giữ. [Patch engine](../../../packages/shared/src/landing-page-template-content.ts#L583).

Cần thêm kiểm chứng cấu trúc nhóm: trong lúc AI viết cho 3 hộp, người dùng có thể thêm hộp thứ tư mà các trường của 3 hộp cũ không đổi. Kiểm xung đột giá trị từng slot chưa tự bảo đảm Outline vẫn khớp số hộp hiện tại.

Đề xuất: fingerprint theo cấu trúc/ID/visibility/lock của nhóm. Khi thay đổi liên quan, báo “Phần này vừa đổi từ 3 sang 4 hộp — tạo lại nội dung cho phần này”; không báo “đã đủ 3/3” trên một nhóm đang có 4 hộp. Reorder giữ ID phải không làm nội dung chảy sang hộp khác. Gợi ý trả về sau khi đổi dịch vụ cũng phải được nhận diện là cũ.

Đây là rủi ro suy ra từ cách đối chiếu hiện tại, **chưa phải lỗi đã tái hiện bằng test trong lượt tư vấn**.

## 9. “Dùng để chạy quảng cáo” cần một trạng thái hoàn thiện có ý nghĩa

Nên đặt mục tiêu **“bản nháp đầy đủ để chủ Spa xem nhanh và xuất bản”**, với các điều kiện kiểm tra cụ thể; không gắn nhãn “đã được Meta duyệt” hoặc bảo đảm chỉ một lần tạo là quảng cáo chắc chắn được chấp nhận.

Meta mô tả quá trình xét duyệt có thể bao gồm cả nội dung quảng cáo, đối tượng và trải nghiệm sau click như Landing Page. [Nguồn Meta](https://www.secure.facebook.com/business/learn/video/advertising-guidelines).

Các trạng thái dễ hiểu:

| Trạng thái | Ý nghĩa |
|---|---|
| Đang tạo | Chưa có kết quả hoàn chỉnh |
| Cần thêm thông tin | Thiếu facts/ảnh bắt buộc hoặc phần nhạy cảm chưa được duyệt |
| Cần chỉnh nội dung | Sai chủ đề, thiếu hộp, trùng ý, chữ không vừa hoặc còn demo |
| Sẵn sàng xem và áp dụng | Các trường cần thiết đã được điền/giữ đúng hoặc được người dùng duyệt ẩn; các kiểm tra nội dung/layout đạt |
| Đã áp dụng vào bản nháp | Chưa đồng nghĩa với trang đã public hoặc chiến dịch đã chạy |

Vẫn cho lưu bản nháp đang làm dở theo luồng hiện tại, nhưng không dùng huy hiệu “sẵn sàng” khi còn vấn đề. `reviewTemplateContent()` đã có kiểm nội dung thiếu, thao tác ẩn/hiện chưa duyệt và tiêu đề chung/trùng; mở rộng kết quả này thay vì dựng một bộ cảnh báo song song. [Review engine](../../../packages/shared/src/landing-page-template-content-review.ts#L19).

Riêng nội dung Spa: tránh tự thêm cam kết kết quả, mô tả tiêu cực quy chụp ngoại hình người xem hoặc thông tin chưa được xác nhận. Chẳng hạn không tự sinh “không đau 100%”, “đẹp vĩnh viễn”, số năm kinh nghiệm, số khách hàng, chứng chỉ hay ưu đãi. Đây là kiểm tra chất lượng bản đề xuất, không thay đổi OAuth, quyền quảng cáo hay cấu hình App Review.

## 10. Hình ảnh, Form và CTA phải đi cùng nội dung

- Dùng ảnh thật đã được chọn trong thư viện đúng tổ chức; kế thừa kiểm tra ảnh và chọn ảnh chính hiện có.
- Không đổi ảnh sang hình không liên quan chỉ vì mô tả dài/ngắn chưa vừa. Không dùng ảnh tạo bằng AI làm bằng chứng kết quả khách hàng thật.
- Thiếu ảnh thì nêu rõ ảnh cần bổ sung; chỉ ẩn ảnh/khối theo thao tác đã duyệt. Không yêu cầu tải lại ảnh nếu đã có ảnh phù hợp được chủ Spa xác nhận.
- CTA cho dịch vụ Spa nên phù hợp đích đang có: tư vấn qua Form, Zalo hoặc điện thoại. “Đặt lịch” không được biến thành lời khẳng định đã xác nhận một lịch hẹn nếu hệ thống mới chỉ thu nhu cầu.
- Giữ các trường Form, CRM routing, người phụ trách, action URL, tracking và quyền. AI chỉ biên tập chữ được cho phép; không tự tạo luồng chăm sóc/gửi tin.
- Trong ảnh người dùng gửi có dòng kỹ thuật “Timezone: Asia/Ho_Chi_Minh”. Nên đưa vào hạng mục rà soát chữ hiển thị cho khách, ưu tiên diễn đạt thời hạn dễ hiểu khi có mốc hợp lệ. Từ ảnh không thể kết luận giá/giảm giá đang sai vì chưa có dữ liệu đầu vào để đối chiếu.

## 11. Thứ tự nâng cấp đề xuất — bốn đợt nhỏ

| Đợt | Làm gì | Điều kiện qua đợt |
|---|---|---|
| **1 — Đủ và đúng cấu trúc** | Manifest Section/Row/Column/hộp; Outline gắn ID; coverage đủ các hộp; phát hiện thay cấu trúc; không bịa facts | 2/3/4 hộp, hộp lồng nhau, khóa/ẩn, thay cấu trúc trong khi tạo đều đúng; chưa cần thay giao diện lớn |
| **2 — Ít nhập liệu, dễ dùng** | Tự điền từ hồ sơ/dịch vụ; Gợi ý AI cho mô tả/khách hàng; lưu brief; Outline xem tùy chọn; giữ màu và bảng hiện có | Chủ Spa có hồ sơ chỉ chọn dịch vụ và tạo; đổi dịch vụ không dùng lại gợi ý cũ; không ghi đè phần đang nhập |
| **3 — Cân đối và hoàn thiện bản đề xuất** | Ngân sách theo nhóm card; render/đo; sửa nhóm lệch; trạng thái sẵn sàng; hoàn thiện ảnh/CTA | Không thiếu hộp, không tràn/cắt chữ; card đồng dạng cân đối desktop/tablet/mobile; retry không mất nội dung |
| **4 — Đánh giá chất lượng sử dụng thực tế** | Người mới dùng thử, đo số lần sửa/thời gian, thử các mẫu Spa và các dịch vụ khác nhau | Có bằng chứng dùng được, không chỉ validator PASS; điều chỉnh theo lỗi thật trước mở rộng |

Chỉ chuyển mục sau khi test tương ứng và cleanup PASS. Trước sửa code: chốt requirements/expected theo từng đợt, viết Test Design/Test Case cho phần bị ảnh hưởng, rồi mới giao việc triển khai. Báo cáo này đề xuất phạm vi và tiêu chí; **không phải bộ test đã thực thi**.

## 12. Các tình huống phải có trong kế hoạch kiểm thử

1. Một Section có 2/3/4 hộp: đúng một tiêu đề phần và đúng số ý/nội dung theo ID; không thiếu mô tả.
2. Row lồng trong một cột; hộp là block con riêng; các nhóm độ rộng khác nhau; không gộp nhầm hai Section.
3. Hộp/element bị khóa, ẩn hoặc đã được người dùng sửa: giữ nguyên đúng phần được bảo vệ.
4. AI trả thiếu, thừa hoặc trùng ID; JSON lỗi; timeout; fallback hoặc mixed: thông báo đúng và không thành công giả.
5. Đổi Sương Spa sang thương hiệu khác, đổi điêu khắc chân mày sang chăm sóc da; không sót chủ đề cũ hoặc thông điệp khóa học/agency.
6. Dữ kiện quá ít: không bịa giá, review, công nghệ, số năm, kết quả hoặc chính sách. Không tạo chữ đệm để lấp đủ hộp.
7. Mô tả dài/ngắn, font thay đổi, ảnh tải muộn, cột lệch 8/4, thiết bị 1440/768/390/320; đo hình học và không cắt chữ.
8. Dịch vụ/profile thiếu hoặc không thuộc tenant; không lấy dữ liệu tổ chức khác. Giá/thời lượng mặc định chưa được xác nhận không tự đưa thành thông tin quảng cáo.
9. Đang tạo 3 hộp thì thêm/xóa/reorder hộp, đổi nội dung hoặc dịch vụ: không áp kết quả sai phiên bản.
10. Áp dụng → Undo/Redo → lưu → tải lại; published không tự đổi. Form/CRM/CTA/tracking giữ contract.
11. Bấm lặp, thử lại sau lỗi, đóng/mở bảng: không ghi đè dữ liệu mới; kế thừa idempotency. Cần đối chiếu cơ chế credit thực tế trước khi chốt expected trừ phí; lượt tư vấn chưa kiểm tra hạch toán credit đầu cuối.
12. Hồi quy vùng bảo vệ Facebook App Review: auth, menu dùng chung, bản dịch, OAuth/callback, kết nối/ngắt Page và policies không bị sửa do nâng cấp AI LP.

Đã thấy các bộ `scripts/test-landing-page-template-content.ts`, `...-v2.ts`, `...-service.cjs`, `...-database.cjs`, `qa-landing-page-template-content.cjs` và test brief-suggest. Nên tái sử dụng; không coi việc đọc các file này là đã chạy hoặc PASS. Ví dụ test v2 đã kiểm provenance của AI/fallback và `AI_SLOT_MISSING`, nên không cần viết lại toàn bộ kiểm tra cũ.

## 13. Chỉ số nghiệm thu nên đo

- Đủ nội dung: 100% hộp văn bản thuộc phạm vi cần viết đã có nội dung hợp lệ; không nhập nhằng với số field hoặc hộp bị khóa.
- Tính đúng: không sai thương hiệu/dịch vụ, không facts bịa, không ID lạ hoặc ghi sai hộp.
- Giao diện: không tràn/chồng/cắt chữ; nhóm card đồng dạng cân đối; thao tác được bằng bàn phím và trên 320px.
- Công sức: số trường phải nhập, số hộp phải sửa tay và thời gian từ mở bảng đến bản nháp được chấp nhận.
- Chất lượng thực tế: tỷ lệ chấp nhận ngay lần đầu, số lần tạo lại từng Section, lý do sửa của người dùng.
- Vận hành: độ trễ, timeout, tỷ lệ fallback, số call/token và chi phí theo lần tạo; so với baseline trước nâng cấp.

Chưa có số đo để cam kết tỷ lệ “ít phải sửa” hoặc thời gian hoàn thành. Mục tiêu thử nghiệm với người yếu công nghệ: chủ Spa có hồ sơ tìm được dịch vụ, tạo đề xuất, nhận biết chỗ thiếu và áp dụng bản nháp mà không cần hướng dẫn prompt.

## 14. Giới hạn thay đổi để kế thừa AiBeeGo

Phạm vi triển khai dự kiến chỉ nằm ở bảng AI template, shared planner/manifest/validators và endpoint LP liên quan; phần đo layout đi qua renderer LP hiện hữu. Bổ sung theo kiểu tương thích ngược, có thử trong sandbox trước.

Giữ nguyên bố cục, màu, Section/Row/Column/element IDs, thiết kế người dùng đã chỉnh và trang public. Không sửa shared sidebar, auth, subscription, global permissions/CSS, Meta app/config/scopes/OAuth/callback, Page connections, webhook hoặc data deletion. Khi cần dùng một component gợi ý chung, bổ sung contract có kiểm hồi quy; không thay hành vi của luồng cũ để phục vụ bảng mới.

Không bật quảng cáo, xuất bản tự động hoặc gửi tin sau khi AI tạo xong. Mọi thao tác ghi dữ liệu khi kiểm thử phải ở môi trường cô lập; kết quả test và cleanup báo riêng tại Test Lab theo AGENTS.md.

## 15. Bước tiếp theo nên thực hiện

**Chốt đợt 1: nhận diện đúng hộp + Outline đến từng hộp + kiểm đủ nội dung + phát hiện mẫu thay đổi.** Đồng thời chốt mẫu giao diện đơn giản ở mục 6 để các đợt sau thống nhất.

Sau đó lập Test Design/Test Case cho đợt 1 từ mục 12, giữ expected trước khi chạy, rồi mới viết prompt triển khai và sửa code trong whitelist LP. Ưu tiên ít nhập liệu bằng dữ liệu thật đã lưu; không dùng prompt dài để thay cho việc nhận diện cấu trúc và kiểm chứng kết quả.

## 16. Nguồn và mức độ xác minh

- Source đã đọc: bảng template-content, collector/schema/patch engine, planner/validator/fallback, review engine, editorial context, AI generation/batching, service/controller/DTO LP, Business Profile, model Service, brief-suggest UI/schema/service và các đoạn renderer card liên quan. Các link trong báo cáo trỏ đến source tương ứng.
- Ảnh cung cấp dùng để hiểu ngữ cảnh và vấn đề chữ hiển thị. Chưa truy cập bản ghi trang có ID trong ảnh, chưa xác nhận số hộp hoặc input thực tế của riêng trang đó từ DB.
- Tài liệu UX: [Nielsen Norman Group — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/).
- Tài liệu quảng cáo: [Meta — Create ads that comply with relevant policies](https://www.secure.facebook.com/business/learn/video/advertising-guidelines). Chỉ dùng để xác định phạm vi nội dung cần rà soát; không kết luận đã được duyệt quảng cáo.
- Những rủi ro và tiêu chí đề xuất trong báo cáo chưa được nhận PASS bằng kiểm thử. Lượt tư vấn chỉ tạo tài liệu; chưa triển khai nâng cấp AI hoặc deploy website.
