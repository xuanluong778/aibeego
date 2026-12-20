# Báo cáo phân tích nâng cấp Landing Page Builder AiBeeGo

Ngày lập: 19/12/2026. Phạm vi: đọc tài liệu, ảnh tham khảo và mã nguồn; đề xuất nâng cấp theo thứ tự ưu tiên.

**Trạng thái: báo cáo thiết kế, chưa triển khai. Chỉ tạo file báo cáo này; không sửa mã nguồn, cấu hình, dữ liệu, không build, deploy, commit hoặc push trong lượt phân tích. Không chạy test trong lượt này.**

Nguồn khảo sát là workspace `D:\Backup VPS\Backup new\aibeego`, nhánh `feat/port-fanpage-chatbot-cskh`, HEAD `844028f0` cùng các thay đổi local đang có. Đây không phải xác nhận rằng GitHub `dev` hoặc máy chủ đang chứa toàn bộ source local này.

Đã đọc đủ đặc tả `AiBeeGo-Landing-Page-Builder-Dac-ta-nang-cap.md` gồm 403 dòng và đối chiếu 5 ảnh được gửi trong yêu cầu. Tài liệu nhắc đến 2 ảnh Column từ trước; 2 ảnh đó không nằm trong bộ 5 ảnh lần này, nên các chi tiết Column được đối chiếu từ nội dung đặc tả, không coi là đã quan sát trực tiếp ảnh thiếu.

Các câu yêu cầu triển khai trong tài liệu được xem là yêu cầu sản phẩm để đánh giá. Yêu cầu trực tiếp của chủ dự án ở lượt này là chỉ phân tích, được áp dụng cho toàn bộ công việc.

Qua code, AiBeeGo đã có nền tảng chỉnh sửa, thư viện, kéo thả, resize, lịch sử, autosave và xuất bản. Phần cần nâng cấp tập trung vào **chèn theo vị trí rõ ràng, cây Section/Row/Column/Element và cấu hình Row theo lưới 12 phần**. Các mục dưới đánh số theo mức ưu tiên, với P0 cần hoàn thành trước, P1 hoàn thiện sau nền tảng, P2 là mở rộng.

## 1. P0 — Thêm “+ Thêm phần tử” ngay trong tab Section

### 1.1. Hiện trạng có bằng chứng

- Panel đang có hai tab **Thêm** và **Section**. Tab Section lấy trực tiếp `blocks`, duyệt `blocks.map(...)`, có chọn, kéo đổi vị trí, nút lên/xuống, nhân bản và xóa [E01].
- Chưa có nút thêm phần tử ở cuối danh sách hoặc bên trong mỗi Section trong nhánh giao diện này.
- Builder truyền `blocks={spec.blocks}`, vì vậy số ghi trên tab đang là tổng số block, gồm cả block có `sectionPlacement`; chưa thể hiểu là số Section cấp cao thực tế [E02].
- Luồng chèn đã có `LpSidebarInsertPos`, vị trí `section-element`, anchor, `columnIndex`, `rowOp` và cơ chế mở picker rồi chèn vào vị trí chờ [E03, E04]. Có thể mở rộng các điểm này.

### 1.2. Giao diện đề xuất

1. Cuối danh sách trong tab Section có một nút **“+ Thêm phần tử”**, luôn tìm thấy khi danh sách rỗng hoặc dài.
2. Mỗi Section được chọn có nút `+` nhỏ; tooltip **“Thêm vào Section này”**. Menu gồm **Thêm phần tử**, **Thêm hàng**, **Thêm Section phía dưới**.
3. Mở kho ngay trong panel 320px hiện tại; dòng trên cùng ghi đích chèn, ví dụ **“Chèn vào: Dịch vụ › Hàng 1 › Cột 2”** và có nút quay lại.
4. Chọn Text/Ảnh/Nút/Form bằng click hoặc bàn phím để chèn. Các mục cần mẫu hoặc Media vẫn mở picker đang có.
5. Chèn xong chọn phần tử mới, mở đúng Inspector và cuộn tới phần tử. Không sinh thêm một bản do click cuối thao tác kéo.

### 1.3. Quy tắc vị trí để người mới không chèn nhầm

| Vị trí người dùng bấm | Đích chèn đề xuất |
|---|---|
| `+` của Column | Cuối Column đó; không tạo cột mới |
| `+` giữa hai Element | Đúng giữa hai phần tử trong cùng Column |
| `+` của Row | Chọn Column trong Row, hoặc mở mẫu bố cục nếu Row mới |
| `+` của Section | Cuối vùng nội dung Section; dùng hàng mới nếu cần cấu trúc |
| Nút cuối tab khi có lựa chọn | Hiển thị rõ đích theo lựa chọn trước khi chèn |
| Nút cuối tab khi chưa có lựa chọn | Mở lựa chọn Thêm Section/Thêm vào Section, hoặc tạo Section đầu tiên nếu trang trống |

Không dùng vị trí con trỏ cũ còn sót lại làm đích. Nếu Section bị khóa hoặc đã bị xóa khi picker đang mở, báo ngắn và giữ nguyên dữ liệu. Nhãn “Thêm Section phía dưới” cần phân biệt rõ với “Thêm vào Section”.

**Phạm vi nâng cấp:** mở rộng panel hiện tại và bộ phân giải vị trí; tái sử dụng catalog/picker/handler. Rủi ro chính là callback mở thư viện không giữ đúng target. Nghiệm thu bằng QA-N01–N03 tại mục 14. Liên quan STR-05, EL-02, CAN-02.

## 2. P0 — Row theo lưới 12 phần, kèm preset dễ dùng

### 2.1. Hai cơ chế đang tồn tại cần phân biệt

| Cơ chế hiện có | Dữ liệu/giới hạn | Hành vi thực tế trong code |
|---|---|---|
| Cột nội dung của Section | `lpContentColumns`, `columnIndex`, `lpNativeColumnIndices`; tối đa 12 | Chia các cột bằng nhau, có xử lý nội dung native của template [E05] |
| Row của Element chèn thêm | `sectionPlacement.row = { id, c }`; `LP_ROW_MAX_COLUMNS = 4` | Các Element cùng slot/row được nhóm theo chỉ số cột `c`, rộng bằng nhau [E06, E07] |
| Canvas document dùng chung | `page → section → container → element` | Có hàm chuẩn hóa dạng view, chưa phải cây Row/Column lưu độc lập hoặc cây đang được panel Section sử dụng [E08] |

**Giới hạn 12 cột bằng nhau hiện tại chưa đáp ứng việc chọn một Column rộng 8/12 và Column khác rộng 4/12.** Chỉ đổi hằng số Row từ 4 lên 12 sẽ chưa tạo ra tính năng này.

### 2.2. Contract đề xuất cho Row mới

- Một Row có lưới cơ sở 12 phần. Mỗi Column có độ rộng nguyên từ 1 đến 12 và cấu hình riêng theo thiết bị khi có override.
- Mặc định người mới chọn preset 1–4 cột; tùy chỉnh 1/12–12/12 nằm trong phần Bố cục nâng cao.
- Hỗ trợ tối đa 12 Column chiếm 1 phần trên một dòng, nhưng không tạo sẵn 12 ô nhỏ trên mọi Row.
- Cột chứa nhiều Element xếp dọc theo thứ tự; thêm một Element vào Column không tự sinh thêm Column.
- Một thao tác **“Thêm cột”** ở chế độ Chia đều sẽ phân bổ lại toàn Row. Thả vào cạnh cột hiển thị nhãn **“Thêm cột”** trước khi xác nhận drop.

| Preset | Phân bổ Desktop | Cách hiện trên giao diện |
|---|---|---|
| 1 cột | 12 | Một ô toàn hàng |
| 2 cột đều | 6 + 6 | Hai ô bằng nhau |
| 3 cột đều | 4 + 4 + 4 | Ba ô bằng nhau |
| 4 cột đều | 3 + 3 + 3 + 3 | Bốn ô bằng nhau |
| Trái lớn | 8 + 4 | Hai ô đúng tỷ lệ |
| Phải lớn | 4 + 8 | Hai ô đúng tỷ lệ |
| Media trái/phải | 6 + 6 | Đặt sẵn placeholder Ảnh và Nội dung |
| Media lớn trái/phải | 8 + 4 hoặc 4 + 8 | Dùng lại picker ảnh và Text/Nút |

Các biến thể full width, đổ bóng, viền nét đứt có thể bổ sung ở P1 bằng style preset dùng chung. Không cần tạo block type riêng cho từng biến thể.

### 2.3. Giữ hành vi chia đều đã có

Chế độ **Chia đều** phải tiếp tục cho kết quả 2 cột 50/50, 3 cột khoảng 33,333% mỗi cột, 4 cột 25% mỗi cột, tính trên vùng nội dung sau gutter. Cột mới không được chỉ chia nhỏ riêng ô Gallery cuối hàng như lỗi đã xử lý trước đó [E09].

Cần giữ trường hợp 5 cột bằng nhau hoặc các số không chia hết 12. Ví dụ 5 × 20% không thể biểu diễn bằng 5 span nguyên bằng nhau trong lưới 12 phần. Đề xuất giữ **hai chế độ bố cục có tên rõ ràng**:

- **Chia đều:** tiếp tục dùng các track bằng nhau, kế thừa trang cũ và lựa chọn chia đều của người dùng.
- **Tỷ lệ 12 phần:** dùng span nguyên; áp dụng khi người dùng chọn preset tỷ lệ hoặc chỉnh độ rộng Column.

Không tự chuyển 5 cột đều sang 2+2+2+3+3. Nếu đổi chế độ, hiện bản xem trước và cách phân bố để người dùng chọn.

### 2.4. Gutter, wrap và thay đổi tỷ lệ

- Gutter thuộc Row; không cộng phần trăm cột rồi cộng thêm gap gây tràn 100%.
- QA đo kích thước DOM theo thuật toán layout đã chọn. Cột span nhiều track bao gồm các khoảng gutter nội bộ; không dùng máy móc `width = span/12 × viewport` làm oracle.
- Mặc định Row mới mobile xếp dọc 12/12. Tablet: preset 4 cột có thể hiển thị 2 hàng, mỗi hàng 2 cột. Dùng breakpoint đang có.
- Khi sửa span khiến tổng vượt 12, hiển thị vị trí xuống dòng theo thứ tự gốc; với hai cột đang kéo ranh giới, tăng cột này và giảm cột sát cạnh trong cùng dòng, giữ tổng ban đầu.
- Khi giảm số cột có nội dung: xem trước việc chuyển các Element sang cột còn lại theo thứ tự; chỉ áp dụng sau thao tác rõ ràng. Có Hủy và Undo. Không làm rơi nội dung.
- Bố cục tỷ lệ tùy chỉnh không tự trở lại Chia đều chỉ vì người dùng thêm Text. Thao tác Thêm cột cần lựa chọn phân bố phù hợp.

**Nghiệm thu:** QA-N04–N10, N15. Liên quan ROW-01–05, COL-01, RESP-01–05.

## 3. P0 — Bảo toàn nội dung và bổ sung dữ liệu Row/Column bền vững

### 3.1. Rủi ro giới hạn 80 block

`sanitizeLandingPageSpec` hiện duyệt `blocksIn.slice(0, 80)` [E10]. Element gắn Section vẫn là một block trong `spec.blocks`. `addBlocks` tạo block, đưa vào mảng rồi gọi bộ chuẩn hóa; trong đường đi đã đọc không có bước kiểm hạn mức trước thao tác đó [E11].

Đây là **rủi ro suy ra từ code, chưa tái hiện runtime trong lượt này**: thêm hoặc nhân bản nhiều nội dung có thể khiến block vượt giới hạn không còn trong kết quả chuẩn hóa. Nâng cấp cây/hàng/cột sẽ làm người dùng chạm giới hạn dễ hơn.

Đề xuất bắt buộc trước phát hành:

1. Thống nhất hạn mức client/server, kiểm trước toàn bộ transaction thêm/nhân bản/import.
2. Nếu vượt giới hạn, từ chối rõ ràng và giữ nguyên bản nháp; không cắt mảng âm thầm.
3. Đo hiệu năng và payload trước khi quyết định nâng giới hạn; không bỏ giới hạn vô điều kiện.
4. Tách khái niệm số Section, số Element và số container. Không để chỉ báo Section tính tất cả block.

### 3.2. Row/Column rỗng cần tồn tại sau reload

Hiện `SectionRow` dựng danh sách cột từ các chỉ số `c` đang có Element. Vì vậy mô hình này chưa lưu được một Column rỗng độc lập, cũng chưa có cấu hình style riêng cho Column [E06, E07]. Chèn Row 6/6 rỗng và reload giữ hai ô là yêu cầu dữ liệu, không chỉ thêm nút vào DOM.

Hướng mở rộng đề xuất:

- Giữ `LandingPageSpec.blocks` là nguồn nội dung hiện hành, giữ ID block/field/form.
- Thêm cấu hình Row/Column tùy chọn, có kiểu và version trong spec/Section hiện có; tên trường và vị trí chính xác sẽ được chốt khi thiết kế kỹ thuật triển khai. Đây là đề xuất, chưa có schema mới trong repo.
- Mỗi Row/Column mới có ID ổn định, danh sách/thứ tự, chế độ chia đều hoặc 12 phần, span và style/override. Element tham chiếu Column qua thông tin tương thích bổ sung.
- Đọc `row:{id,c}`, `columnIndex` và layout native cũ qua adapter. Chỉ lưu cấu hình mới khi người dùng chủ động tạo/chỉnh bố cục mới.
- Legacy không có cấu hình mới phải render như trước. Không chạy chuyển đổi hàng loạt, không thay default của template đã lưu.
- Row/Column rỗng vẫn được lưu. Placeholder chỉ có trong editor; phần public giữ hình học theo cấu hình nhưng không hiển thị nút thêm.

### 3.3. Khả năng đọc sau rollback

Sanitizer Row cũ giới hạn `c` vào 0–3 [E06]. Nếu chỉ phát sinh cột thứ 5 trở lên rồi quay lại code cũ, dữ liệu có nguy cơ bị ép về cột thứ 4 khi lưu.

Do đó, rollback phải đi cùng reader tương thích hoặc khóa chỉnh sửa tài liệu dùng layout mới trên bản cũ. Feature flag chỉ ẩn nút mới chưa đủ bảo đảm an toàn. Cần kiểm round trip, clone, duplicate, template export/import và rollback với dữ liệu mới trước khi phát hành.

**Rủi ro:** cao. **Nghiệm thu:** QA-N08, N09, N14, N17–N20. Liên quan DATA-01, DATA-07–08, QA-24 của đặc tả.

## 4. P0 — Nâng tab Section thành cây cấu trúc thật

### 4.1. Kế thừa phần sẵn có

Giữ tab Section và vị trí panel. Thay phần danh sách phẳng bằng tree nhỏ gọn phản ánh quan hệ thật:

```text
Section (3)
▾ Giới thiệu                  ⋯
  ▾ Hàng 1 · 6/6             ⋯
    ▾ Cột 1 · 6/12           +
       Tiêu đề
       Đoạn văn
       Nút tìm hiểu
    ▾ Cột 2 · 6/12           +
       Ảnh
    + Thêm hàng
▸ Dịch vụ                     ⋯
▸ Đăng ký                     ⋯

+ Thêm phần tử
```

Đây là sơ đồ đề xuất, chưa phải ảnh giao diện đã triển khai.

### 4.2. Tránh cây giả hoặc hai nguồn dữ liệu

- Normalizer canvas dùng chung hiện có thể tái sử dụng một phần. Tuy nhiên model chỉ có `page/section/container/element`; hàm chuẩn hóa chưa diễn tả Row/Column theo `row.c` và panel hiện tại chưa dùng nó [E08].
- Tree mới cần projection thống nhất từ spec và layout; không lưu một cây khác trong localStorage làm nguồn cấu trúc.
- Native content của Hero/Features/Form không phải tất cả đã là block độc lập. Hiển thị các node tương ứng field/item đang có; không tự chuyển chúng thành block mới khi mở cây.
- Element có `sectionPlacement` phải nằm dưới đúng Section/Row/Column. Nội dung cũ chưa có row metadata được thể hiện là nhóm nội dung hiện có; không bịa Row có thể sửa khi chưa có contract lưu tương ứng.
- Khi click cây, gọi selection hiện tại bằng block/element/field đúng loại; không luôn gọi `element:'section'` như danh sách hiện tại [E02, E12].

### 4.3. Thao tác và trạng thái

Mỗi dòng chỉ hiện tên ngắn, mũi tên nếu có con, trạng thái ẩn/khóa và menu `⋯`. Đưa nhân bản/xóa vào menu thay vì chiếm nhiều chiều ngang mỗi dòng. Giữ các thao tác hiện có và đường dùng bằng bàn phím.

Tên lấy từ `layerName` hoặc nhãn nội dung; hỗ trợ đổi tên theo dữ liệu hiện hành. Row/Column mới cần nhãn riêng. Chọn trên canvas mở đúng các tổ tiên trong cây, cuộn tới node và giữ trạng thái mở/đóng khi quay lại tab. Trạng thái node ẩn/khóa phải dựa vào dữ liệu thật.

Kéo trong cây cần xác thực parent, không cho đưa container vào hậu duệ của chính nó. Cung cấp **Di chuyển tới…** và lên/xuống làm phương án thay thế kéo. Giữ ID khi di chuyển; nhân bản sinh ID mới và remap mọi reference liên quan.

**Nghiệm thu:** QA-N02, N11, N12, N18. Liên quan STR-01–07.

## 5. P0 — Click để chèn và kéo thả có ý định rõ ràng

### 5.1. Kho phần tử chưa hỗ trợ click ở thẻ chính

`ComponentCard` trong Add Components chặn click và double-click với các thẻ không phải `layers`, gọi `ignoreSidebarElementClick`, dù component vẫn nhận callback `runQuick` [E13]. Vì vậy không thể chỉ kết luận “đã có onClick nên đã hỗ trợ click chèn”.

Đề xuất mở click ở các thẻ thực sự hỗ trợ, gắn target của mục 1. Phân biệt:

| Vị trí drop | Ý định hiển thị |
|---|---|
| Giữa Column | Thêm vào cột này, giữ độ rộng các cột |
| Khoảng giữa hai Element | Chèn trước/sau, giữ cùng cột |
| Cạnh Column | Thêm cột vào Row; chỉ báo dọc và thông tin chia lại |
| Trên/dưới Row | Tạo hàng mới; chỉ báo ngang |
| Ngoài Section | Thêm Section ở trước/sau |

Drop và click phải gọi cùng command cập nhật spec, dùng lại kiểm quyền khóa, sanitizer, history và autosave. Giữ cơ chế chặn ghost click sau drag.

### 5.2. Canvas cho người mới

- Column rỗng hiện một vùng **“+ Thêm phần tử”**, chiều cao đủ bấm nhưng không áp min-height lớn lên trang public.
- Chỉ hiện đường viền của lựa chọn hiện hành. Nhãn nhỏ **Hàng**, **Cột 2 · 6/12** và menu `⋯`; ancestor thể hiện bằng breadcrumb khi cần.
- Chọn đúng Row/Column mới hiện tay nắm ranh giới cột. Kéo có snap, hiện giá trị, Escape hủy và Undo một bước.
- Giữ resize Text/Ảnh/Section đang có. Resize Column sửa span/layout; không ghi tọa độ tuyệt đối của free drag vào Column flow.
- Giữ chế độ vị trí tự do của nội dung hiện hành. Row mới dùng flow theo mặc định; chuyển sang bố cục mới là thao tác riêng, có xem trước khi ảnh hưởng tọa độ cũ.
- Inline text vẫn dùng editor hiện tại, không để drag chiếm click sửa chữ. Các handle cần nhãn focus và điều khiển bàn phím.

**Rủi ro:** cao ở lựa chọn target và xung đột flow/free. **Nghiệm thu:** QA-N03, N06, N07, N10–N13.

## 6. P0 — Đồng nhất Desktop/Tablet/Mobile và renderer

Nền tảng đã có `responsiveFreeLayout`, responsive inline text, visibility theo thiết bị, khung thiết bị và chuyển width media query thành container query cho preview [E14]. Renderer cũng dùng `LandingPageSectionElements` cho nội dung chèn thêm [E15]. Những phần này cần tiếp tục được tái sử dụng.

Điểm còn thiếu là contract responsive chung cho Row/Column mới: span, gap, padding, căn chỉnh, order và visibility của container. Có trường `responsiveStyle` trong type chưa đủ chứng minh mọi thuộc tính đã được render/Inspector hỗ trợ.

Đề xuất:

1. Dùng breakpoint hiện hành; không tạo bộ breakpoint thứ hai riêng cho Row. Đo cả sát hai phía ngưỡng đang có, đặc biệt quy tắc 767px trong section elements.
2. Base/Desktop → Tablet → Mobile; chỉ lưu override người dùng thực sự đặt. Nút reset bỏ override thay vì sao chép default xuống tất cả thiết bị.
3. Chuyển nút thiết bị chỉ thay phạm vi xem/sửa; bản thân thao tác chuyển không làm bẩn bản nháp.
4. Mobile của Row mới mặc định xếp dọc. Trang lịch sử dùng fallback hiện tại.
5. Một bộ tính layout/styles dùng cho canvas, preview và public. Áp dụng trên đúng renderer/template family, giữ scope CSS đang có.
6. `order` có thể thay vị trí thị giác nhưng phải kiểm thứ tự đọc/focus, không tùy tiện sắp DOM khác nhau theo thiết bị.
7. Giá trị `0`, `false`, `transparent` phải được giữ; xử lý bằng kiểm “có giá trị” đúng kiểu thay vì fallback bằng `||` cho các trường mới.

Kiến trúc hiện tại dùng portal và một phần di chuyển DOM native qua observer [E16]. Row mới cần tránh tạo thêm bộ bọc DOM cạnh tranh, tránh observer loop và lỗi quyền sở hữu React. Nhóm legacy tiếp tục qua adapter; layout Row mới nên được render từ dữ liệu có chủ sở hữu rõ ràng.

**Nghiệm thu:** QA-N04–N10, N13, N15–N17. Liên quan RESP-01–05, DATA-04.

## 7. P0 xuyên suốt — Giữ history, autosave, draft/publish, CRM và quyền

| Nền tảng hiện có | Phần kế thừa | Việc cần bổ sung khi có Row/Column |
|---|---|---|
| History `pushHistory`, Undo/Redo | Snapshot bản nháp, chống no-op, gom gesture [E29] | Một add/preset/drag/resize = một transaction; Undo khôi phục cả cấu trúc và nội dung |
| Autosave | Debounce, request ID, revision, chống ghi đè khi conflict [E30] | New layout nằm trong cùng payload; lỗi lưu giữ local draft và thông báo thật |
| Draft/published spec và version | DB lưu JSON riêng, publish tạo version [E31] | Chỉnh draft không làm đổi trang public; flush edit/autosave trước publish |
| Nhân bản/template copy | Có remap block/nested field/anchor [E32] | Bổ sung remap ID Row/Column mới, custom DOM ID và form reference |
| Xóa Section/Element | Có xử lý ownership của section element [E05] | Cascade layout metadata hợp lệ; Undo khôi phục, không để orphan |
| Khóa/ẩn | Có block, per-element và thiết bị | Phân cấp Row/Column; khóa tổ tiên chặn cả click/drag/keyboard chèn |
| Tenant/form/CRM | API xác thực page theo organization, submit lead hiện có [E33] | Giữ source/form ID, tenant, action và attribution sau move/copy |
| Preview/public | Dùng renderer hiện tại | Không có dấu cộng/handle/tree labels; preview không tạo lead/event thật |

Không thêm Apply/Discard thứ hai cho toàn Inspector đang lưu realtime. Khi đổi preset nguy cơ ảnh hưởng nội dung, dùng preview giao dịch cục bộ, Apply một lần rồi đi vào history/autosave hiện có; Discard khôi phục snapshot của giao dịch đó.

Không cần mặc định thêm bảng DB mới cho Row/Column vì `draftSpec/publishedSpec` đã là JSON. Quyết định lưu trường mới vẫn cần types, runtime validation, version và tương thích đọc ghi ở cả web/API. Việc field JSON được giữ nguyên không thay thế kiểm tra dữ liệu đầu vào.

## 8. P1 — Inspector Column gọn, tái sử dụng control hiện hành

Inspector hiện có các context Section/Text/Card/Image/Icon/Button/Form/Video/Countdown, chưa có context Row/Column [E17]. Các control nền, typography, spacing, border/radius, shadow, transform, custom class/CSS và motion đã có một phần ở Inspector hiện hành [E18].

Đề xuất giữ các tab **Nội dung / Thiết kế / Nâng cao / Thiết kế tổng thể** và rail hiện tại. Chọn Row/Column mở các nhóm tương ứng trong panel đó, không thêm một sidebar cạnh tranh.

Column mặc định mở: **Độ rộng**, **Khoảng cách**, **Căn chỉnh**, **Nền**. Border/Shadow, kích thước nâng cao, Effects, CSS đóng sẵn. Row mặc định mở preset và gutter. Không hiện đủ 40 trường cùng lúc.

### Đối chiếu đầy đủ COL-01–40

Trong bảng dưới, “Có nền tảng” nghĩa là đã có control/model ở node khác để tái sử dụng; **chưa có Inspector Column hoàn chỉnh cho trường đó**.

| Mã | Thuộc tính | Hiện trạng đối chiếu | Phương án / ưu tiên |
|---|---|---|---|
| COL-01 | Width 1–12 | Cột đang chia đều; width section/element đã có | Thêm span và tay nắm Column / P0 |
| COL-02 | Min/max width | Có width/maxWidth chung; thiếu control Column | Bổ sung constraint đúng flow / P1 |
| COL-03 | Height/min/max height | Có height/minHeight, resize Section/Element | Reuse; Column mặc định Auto, thêm max khi cần / P1 |
| COL-04 | Order | Có reorder block/item; thiếu order Column theo thiết bị | Bổ sung, kiểm focus/reading order / P1 |
| COL-05 | Divider | Có viền/đồ họa; chưa có divider giữa các Column | Style Row/Column có scope / P1 |
| COL-06 | Padding | Có control spacing | Reuse, 4 cạnh + link/reset cho Column / P0 cơ bản |
| COL-07 | Margin | Có style/control ở node khác | Reuse và validate đơn vị / P1 |
| COL-08 | Gap | Row hiện có gap CSS cố định, Column xếp flex dọc | Cho sửa gap Row và nội dung Column / P0 |
| COL-09 | Text align | Có typography/textAlign | Thêm inheritance tại Column / P1 |
| COL-10 | Flex direction | Row-column hiện flex dọc, không có UI tương ứng | Mở tùy chọn Stack/Column nâng cao / P1 |
| COL-11 | Align items | Render có căn mặc định | Thêm control đúng parent / P0 cơ bản |
| COL-12 | Justify content | Chưa có Inspector Column | Bổ sung khi layout flex áp dụng / P1 |
| COL-13 | Flex wrap | Chưa có Inspector Column | Bổ sung theo chế độ flex; Row dùng policy lưới riêng / P1 |
| COL-14 | Sticky | Có sticky ở editor/header, chưa chứng minh Column sticky | Tính năng riêng, offset/device/container / P2 |
| COL-15 | Overflow | Có CSS nội bộ; chưa có UI Column | Bổ sung, kiểm radius/sticky/tooltip / P1 |
| COL-16 | Responsive | Có nền tảng thiết bị/override | Mở rộng contract Row/Column / P0 |
| COL-17 | Background color | Có color picker | Reuse và lưu ở vỏ Column / P1 |
| COL-18 | Gradient | Có nền gradient và picker | Reuse; xác định linear/radial theo mức hỗ trợ thật / P1 |
| COL-19 | Background image | Có Media/nền Section | Reuse size/position/repeat/overlay theo scope / P1 |
| COL-20 | Background video | Video block đã có; không tương đương nền Column | Bổ sung có poster/fallback/reduced motion / P2 |
| COL-21 | Radius | Có control bo góc | Reuse trên vỏ Column / P1 |
| COL-22 | Light/dark, color inheritance | Có theme tokens và màu element | Bổ sung kế thừa, giữ màu child đặt riêng / P1 |
| COL-23 | Text shadow | Không có control Column được xác nhận | Bổ sung preset nhẹ, phần nâng cao tùy chọn / P2 |
| COL-24 | Box shadow/depth | Có control ở node khác | Reuse / P1 |
| COL-25 | Border | Có control viền/radius | Reuse; mở rộng từng cạnh nếu thiếu / P1 |
| COL-26 | Hover depth | Không có contract Column được xác nhận | Thêm sau shadow thường / P2 |
| COL-27 | Entrance animation | Có 11 preset motion ở Section/Element | Mở target Column, tránh chạy lặp cha/con / P1 |
| COL-28 | Duration/delay/easing | Motion có duration/delay giới hạn; không có easing tự chọn trong type đã đọc | Reuse giới hạn, thêm easing nếu thật sự cần / P1–P2 |
| COL-29 | Hover effect | Chưa có control Column | Thêm lift/shadow có giới hạn / P2 |
| COL-30 | Tooltip nội dung | Có tooltip của UI; khác tooltip nội dung public | Tính năng mới, keyboard/focus / P2 |
| COL-31 | Parallax | Chưa thấy implementation Column trong phạm vi đọc | Để sau; có off/reduced motion / P2 |
| COL-32 | Transition | CSS UI có transition; chưa có config Column | Mở rộng cùng hover/effects / P2 |
| COL-33 | CSS ID | ID nội bộ đã có; khác custom DOM ID | Thêm trường public riêng, cảnh báo trùng / P1 |
| COL-34 | CSS Class | Có CustomCssPanel | Reuse, target Column / P1 |
| COL-35 | Custom CSS | Có CSS theo selection | Reuse scoping và validation, giữ cách ly shell / P1 |
| COL-36 | Z-index | Có layer rank/paint order của element | Mở cho Column khi cần, kiểm stacking context / P2 |
| COL-37 | Visibility | Có theo block/element và thiết bị | Mở rộng Row/Column / P1 |
| COL-38 | Copy/paste design | Có thao tác copy/paste style | Thêm bộ lọc style của Column; giữ ID/nội dung / P1 |
| COL-39 | Reset | Có reset ở từng khu vực, chưa có nhóm Column | Thêm reset field/group/override + Undo / P1 |
| COL-40 | Apply/Discard | Editor có history/autosave realtime | Dùng realtime + Undo; Apply chỉ cho giao dịch preset / P0 |

Nguồn chính: E06–E07, E14, E17–E19. Những trạng thái chưa xác nhận là kết quả đọc code trong phạm vi khảo sát, không phải chứng nhận đã thử mọi UI.

## 9. P1 — Tối ưu giao diện bằng vài phần bổ sung nhỏ

### 9.1. Giữ bố cục AiBeeGo đang có

Inspector hiện khai báo chiều rộng **320px**, rail **44px**, các tab quen thuộc, shell xanh `#0A3D30`; Add Components có bề mặt sáng [E20]. Giữ cách phối hợp đang có thay vì áp toàn bộ giao diện tối của ảnh Flatsome.

| Ảnh | Chi tiết nên học | Áp dụng trên AiBeeGo |
|---|---|---|
| 1 — Cây trang | Cấu trúc gọn, mở/đóng, Add ở cuối | Cải tiến tab Section; tận dụng chọn/nhân bản/xóa đang có |
| 2 — Kho bố cục | Search, nhóm chức năng, tile dễ nhận | Thêm nhóm Bố cục gồm Section/Row; tìm chung Việt–Anh |
| 3 — Kho nội dung | Tên/icon ngắn | Sắp lại catalog, giữ mọi element đang hỗ trợ |
| 4 — Row presets | Nhìn hình biết tỷ lệ | Chèn mẫu 6/6, 4/4/4, 3/3/3/3, 8/4; có thumbnail tự thiết kế |
| 5 — Canvas Row | Column rỗng có Add, nhãn hàng, ranh giới | Thêm placeholder/editor chrome theo node thật |

### 9.2. Wireframe panel đề xuất

```text
┌──────────────────────────────┐
│  Thêm       Section (3)      │  Giữ tab hiện có
├──────────────────────────────┤
│ Chèn vào: Dịch vụ › Cột 2   ←│  Chỉ hiện khi đang chèn
│ [ Tìm phần tử…             ]│
│ Bố cục                       │
│ [ Section ]   [ Hàng ]       │
│ Nội dung                     │
│ [ Văn bản ]   [ Ảnh ]        │
│ [ Nút     ]   [ Biểu mẫu ]   │
│ [ Video   ]   [ Thư viện ]   │
│ ... các phần tử đang có      │
└──────────────────────────────┘

Khi chọn Column:
┌──────────────────────────────┐
│ Giới thiệu › Hàng 1 › Cột 2  │
│ Thiết kế | Nội dung | ...    │
│ Độ rộng       [ 6/12 ▾ ]     │
│ Khoảng cách   [ 16 px  ]     │
│ Căn nội dung  [ Trên   ▾ ]   │
│ ▾ Nền                        │
│ ▸ Viền & đổ bóng             │
│ ▸ Nâng cao                   │
└──────────────────────────────┘
```

Thứ tự tab theo UI thực tế hiện hành; sơ đồ chỉ minh họa nội dung thêm vào panel. Không có nút giả cho tính năng chưa làm.

### 9.3. Luồng thao tác cho người mới

**Section → + Thêm hàng → chọn 2 cột → + trong cột trái → Văn bản → + trong cột phải → Ảnh → xem Mobile → Lưu/Xuất bản.**

Row preset mới chèn một lần. Nếu cần nút Áp dụng thì chọn tile chỉ preview, Áp dụng mới commit; nếu tile chèn trực tiếp thì không thêm nút Áp dụng gây chèn lần hai.

Giữ Save/Publish trên toolbar hiện tại. Nhãn lưu phản ánh trạng thái mạng thực. Tránh thêm nút Update ở đáy làm lặp Save, hoặc thêm màn hình xác nhận cho mọi thay đổi nhỏ. Các thao tác phá cấu trúc có nội dung mới cần bản xem trước/cảnh báo tương ứng.

Icon dùng hệ đang có, label tiếng Việt ngắn, tooltip, focus rõ. Vùng bấm của menu nhỏ vẫn đủ thao tác; tree dùng một menu thay cho nhiều nút lớn trên cùng dòng. Giữ scroll và trạng thái mở/đóng, không auto chuyển panel sau mỗi click ngoài ý định.

## 10. P1 — Catalog: tái sử dụng tương đương, chỉ bổ sung phần thật sự thiếu

Schema chính hiện có **17 block type**; nhiều “Element” quen thuộc được tạo từ field, item hoặc preset của block [E21]. Thư viện Section có nhiều nhóm, tìm kiếm, preview và nút thêm phần trống [E22]. Do đó, số block type không phải số khả năng người dùng đang có.

| Nhóm theo đặc tả/ảnh | Hiện trạng trong nguồn đã đọc | Đề xuất |
|---|---|---|
| Section, Page Header, Banner | Có Header/Hero/CTA và thư viện Section | Giữ mẫu; bổ sung nhãn/alias để dễ tìm |
| Row, Column | Có cấu trúc row theo Element và cột nội dung; chưa có node/Inspector hoàn chỉnh | P0 theo mục 2–4 |
| Grid | Có preset lưới ảnh `lpGrid` | Giữ; Grid chứa arbitrary Element là tính năng khác, P1 sau Row |
| Stack | Nội dung cột hiện xếp dọc bằng flex | Thêm lựa chọn hướng/gap trên container sau nền tảng, không lập engine mới |
| Slider | Chưa thấy container Slider tổng quát và quản lý slide trong catalog/schema khảo sát | P2; Gallery hiện có không chứng minh đã có Slider tổng quát |
| Block tái sử dụng | Có Khối đã lưu và Assets qua localStorage [E23] | Giữ bản sao; xác định riêng nhu cầu shared reference, quyền và đồng bộ nếu nâng cấp |
| Widget Area | Không có mô hình widget WordPress trong các contract khảo sát | Không áp dụng nguyên mẫu WP; chỉ làm slot tích hợp nếu có nhu cầu cụ thể |
| Text/Heading/Title | Có inline editor, content inspector, preset và typography | Reuse; thêm click chèn + target |
| Button | Có thư viện/preset/Inspector riêng | Reuse, giữ action/link/form behavior |
| Image/Logo | Có Media, frame, object fit và logo Header | Logo độc lập ưu tiên làm preset từ Image nếu đủ |
| Image Box/Icon Box | Có card/list item/Features/Product và box/icon preset | Dùng lại dạng phù hợp; bổ sung composition preset, không viết type trùng |
| Gallery | Có block, library và renderer | Giữ; cấu hình slider/lightbox cần inventory riêng trước khi công bố |
| Video | Có block và renderer | Giữ; video nền Column xét riêng P2 |
| Accordion/FAQ | FAQ có `details/summary` trong renderer [E24] | Reuse thành nội dung mở/đóng; kiểm keyboard và focus |
| Countdown | Có type, thư viện và logic hết hạn | Reuse, kiểm timezone/hết hạn theo contract hiện hành |
| Divider | Có border/đồ họa; chưa thấy primitive Divider độc lập trong block schema | Thêm primitive/preset mỏng sau nền tảng, không dựng Section nặng |
| Gap | Có spacing/padding/margin; chưa thấy primitive Gap công bố độc lập | Ưu tiên spacing, Gap chỉ khi cần khoảng trống có ý nghĩa |
| Follow Icons | Có Social Media entry và icon mạng xã hội | Kiểm link/accessible label khi đóng gói preset; không nhầm icon với feed |
| Menu/Navigation | Có Header menu/anchor, Inspector riêng [E25] | Reuse; menu độc lập bổ sung sau nếu cần |
| Form thu lead | Có LeadForm, theme/preset, CRM inspector, API submit | Reuse toàn bộ, kiểm reference khi move/clone |
| Pricing/Testimonial/CTA/Review/Social proof | Có block hoặc group template liên quan | Dùng preset hiện có, không tạo số liệu/đánh giá giả |
| Counter/Stats | Catalog có nhóm Stats/Numbers | Giữ hiển thị hiện có; animation đếm tăng là hạng mục riêng chưa xác nhận |
| Contact/Map | Có nhóm lead/contact; map tùy ý chưa được xác nhận thành primitive | Reuse contact; map cần nguồn cho phép và fallback |
| Tabs | Chưa thấy primitive Tabs quản lý nội dung con trong nguồn khảo sát | P1 sau Row nếu nhu cầu thực; keyboard/ARIA đúng |
| Blog posts | Chưa thấy element truy vấn bài thật trong builder khảo sát | P2; cần API dữ liệu, quyền, empty/error/cache |
| Instagram Feed | Có icon Instagram, chưa có feed được cấp quyền trong builder | P2 có tích hợp thật; không dùng ảnh giả làm feed |
| Lottie | Chưa thấy player/schema/catalog trong builder khảo sát | P2; lazy load, nguồn an toàn, giảm chuyển động |
| HTML | Có pipeline import và chỉnh HTML; khác nút thêm khối HTML tùy ý | Phân tích riêng tại mục 11 |

“Chưa thấy” giới hạn ở phạm vi Landing Page Builder và shared contract đã khảo sát. Không suy ra rằng toàn bộ nền tảng AiBeeGo không có dịch vụ tương ứng ở module khác.

## 11. P1/P2 — HTML import/export: giữ pipeline, mô tả đúng giới hạn

Đã có:

- Import template HTML/ZIP, chuyển đổi sang block/section, lưu `htmlSource`, `htmlSections`, ghi chú import [E26].
- Chỉnh các node HTML bằng Inspector và render trong Shadow DOM qua `LandingPageHtmlDocument`.
- Export template pack có `manifest.json`, `template.json`, assets; thêm `index.html` khi có `htmlSource` [E27].

Giới hạn quan trọng: runtime HTML hiện chủ động loại bỏ script, iframe/object/embed và một số thuộc tính nguy hiểm; code ghi rõ imported scripts không chạy [E28]. Vì vậy không hứa HTML/JS bất kỳ hoạt động nguyên vẹn; cũng không xem nút HTML mới là thao tác mở sẵn việc thực thi script.

Đề xuất:

1. Trong giai đoạn Row/Column, giữ nguyên pipeline import/render hiện tại và kiểm tương thích, không ép HTML layout thành Row mới hàng loạt.
2. Với section HTML chưa ánh xạ an toàn, giữ dạng HTML đang hỗ trợ và thông báo phạm vi chỉnh sửa; không giả tạo tree Column có thể chỉnh span khi DOM thực chưa đáp ứng.
3. Khối HTML thêm trực tiếp cần contract riêng về nội dung, scope CSS, quyền và isolation. Đưa sau P0.
4. Nếu cần JS được phép, lập thiết kế runtime cách ly riêng, whitelist/quyền và thông báo giới hạn; không bật script trực tiếp trong dashboard.
5. Export HTML độc lập từ mọi trang native, cùng round trip CSS/JS, chưa được chứng minh bởi việc có export pack cho template. Cần xác định phạm vi và test riêng trước khi cam kết.

Liên quan DATA-05–06 và QA-17. Tình trạng lượt này: chỉ đọc code, chưa thử import/export.

## 12. Phạm vi kỹ thuật dự kiến và rủi ro

Đây là bản đồ file cần xem xét khi triển khai, **không phải danh sách file đã sửa**.

| Cụm | File/điểm nối hiện có | Nâng cấp dự kiến | Rủi ro / kiểm chứng |
|---|---|---|---|
| Shared layout | `packages/shared/src/landing-page-section-rows.ts`, `landing-page-section-elements.ts`, `landing-page-types.ts`, `landing-page-canvas.ts` | Optional layout definition, adapter legacy, spans, stable IDs | Cao: fallback, c clamp, empty columns, clone, rollback |
| Shared lifecycle | `landing-page-lifecycle.ts` | Validate/serialize new layout, limit guard, remap copy | Cao: mất trường hoặc cắt nội dung; round trip và biên 80 |
| Add/Section panel | `landing-page-add-components-panel.tsx` | Tree, nút Add, search, context click insertion | Trung bình: sai target, focus; QA click/tree |
| Builder commands | `landing-page-builder.tsx` | Row/Column selection, one transaction, picker target | Cao: history/autosave/concurrency; QA lỗi mạng/Undo |
| Drag/drop | `landing-page-sidebar-dnd.ts`, `landing-page-section-insert-target.ts`, `landing-page-section-row-move.ts` | Chuẩn hóa intent, keyboard/menu alternatives | Cao: tự tạo row lồng, nhầm flow/free, zoom |
| Rendering | `landing-page-section-elements.tsx`, `landing-page-renderer.tsx`, section library renderers | Render new Row/Column, giữ legacy adapter và style scope | Cao: DOM ownership, observer, public parity |
| Inspector | `landing-page-inspector-context.ts`, `landing-page-inspector-design-tab.tsx`, responsive/motion panels | Context Row/Column và reuse controls | Trung bình: style ghi sai owner hoặc breakpoint |
| UI shell | `landing-page-inspector-rail.tsx`, inspector CSS, toolbar | Giữ shell; thêm breadcrumb và nhóm control phù hợp | Trung bình: panel overflow/focus trên màn nhỏ |
| API/export | `landing-pages.service.ts`, template-pack service, revision helpers | Kiểm serialize/version/tenant/new layout export | Cao: published/draft và dữ liệu template |
| QA | `scripts/test-lab/`, `tests/landing-page/` | Adapter mới cho contract mới, regression suite đang có | Cao: không lấy kiểm source thay E2E public |

Ưu tiên command/layout resolver dùng chung. Không viết một thuật toán chia cột riêng cho tree, một thuật toán cho drag và một thuật toán cho preview. Không thay toàn bộ builder hoặc bỏ những template/render family hiện có.

## 13. Lộ trình nâng cấp theo các phạm vi nghiệm thu nhỏ

| Đợt | Phạm vi | Điều kiện hoàn thành |
|---|---|---|
| A — Chốt contract | Layout mới/legacy, limit, ownership/IDs, mẫu đại diện và baseline | Quy tắc đọc/ghi/rollback rõ; expected xác định trước; chưa chuyển đổi trang cũ |
| B — Hai tính năng yêu cầu chính | Add ở tab Section, chèn bằng click, Row preset 1–4 cột và 8/4–4/8, cột rỗng, span 12 phần, tree tối thiểu | Tạo trang từ đầu, chèn đúng cột, mobile đúng, Undo/save/reload/public parity |
| C — Hoàn thiện dùng hằng ngày | Tree actions, di chuyển bằng menu, Column spacing/align/background/border, responsive reset, copy style | Không mất nội dung khi đổi bố cục; dễ dùng bằng chuột và bàn phím |
| D — Catalog và thiết kế | Preset còn thiếu, Tabs/Divider khi cần, Grid/Stack mở rộng, style nâng cao | Chỉ công bố phần tử hoạt động đủ insert/edit/save/render |
| E — Hiệu ứng và nguồn dữ liệu | Slider tổng quát, Lottie, parallax, feeds/blog, video nền theo nhu cầu | Có tích hợp thật, fallback, accessibility và hiệu năng đo được |
| Gate phát hành | Regression, legacy, tenant/CRM, HTML, version và rollback | Báo cáo test cùng cleanup xác nhận; quyết định phát hành theo quy trình dự án |

Row/Column có thể được bật dần bằng feature flag cho tài liệu mới hoặc opt-in. Flag không thay thế reader tương thích. Backup/rollback thực hiện trên môi trường triển khai thích hợp khi được yêu cầu triển khai; lượt này không thao tác hạ tầng.

Không ấn định số ngày hoàn thành chỉ từ khảo sát source: phần khó nằm ở native template/HTML, ownership DOM và round trip dữ liệu. Có thể chốt ước lượng sau khi contract đợt A và mẫu nghiệm thu được xác định.

## 14. Kế hoạch kiểm thử và tiêu chí nghiệm thu cụ thể

**Tất cả QA-N bên dưới: CHƯA CHẠY, là thiết kế kiểm thử đề xuất.** Các giá trị expected được xác định từ yêu cầu, không lấy kết quả thực tế làm chuẩn.

| ID | Setup/Input và thao tác | Expected trước khi chạy | Trạng thái |
|---|---|---|---|
| QA-N01 | Trang trống; mở tab Section; bấm Add và tạo Section | Nút tìm thấy; tạo đúng một Section và chọn nó | Chưa chạy |
| QA-N02 | Hai Section A/B, B có Row 6/6; bấm `+` ở B/cột 2 và chọn Text | Text chỉ thuộc cột 2 của B; A nguyên vẹn; tree/canvas cùng chọn Text | Chưa chạy |
| QA-N03 | Đang có target B/cột 2; click thẻ Ảnh, chọn Media; thử hủy picker và ghost click sau drag | Chèn một ảnh đúng target; hủy không thêm; ghost click không nhân đôi | Chưa chạy |
| QA-N04 | Row mới 6/6, 4/4/4, 3/3/3/3; container có width/gap cố định | 2/3/4 cột bằng nhau sau gutter, sai số làm tròn đã định trước; không scroll ngang | Chưa chạy |
| QA-N05 | Row tỷ lệ 8/4, 4/8; sửa span lần lượt 1–12 với policy wrap | Track/span đúng model và thuật toán đã chốt, preview/public giống nhau | Chưa chạy |
| QA-N06 | Row Chia đều 2 cột native + Element; thêm cột tới 3 rồi 4 từ cả hai cạnh | Các cột cấp Row bằng nhau; không chia nhỏ riêng cột cuối; thứ tự đúng | Chưa chạy |
| QA-N07 | Row 6/6 có nhiều Element; thả Text giữa Column, giữa hai Element, cạnh Column, dưới Row | Mỗi target tạo đúng stack/insert-column/new-row; indicator khớp kết quả | Chưa chạy |
| QA-N08 | Tạo Row hai cột rỗng; lưu/reload; xóa Element cuối một cột | Row và hai Column vẫn tồn tại; nút Add editor hiện; public không có chrome | Chưa chạy |
| QA-N09 | Ba cột có Text/Ảnh/Form; chọn preset hai cột, Hủy rồi Áp dụng/Undo | Hủy giữ nguyên; Áp dụng không mất node/action/ID; Undo phục hồi nguyên layout | Chưa chạy |
| QA-N10 | Row 6/6; kéo ranh giới sang 8/4 rồi Escape; lặp lại và thả | Escape giữ 6/6; thả commit đúng tỷ lệ; Undo một bước | Chưa chạy |
| QA-N11 | Tree nhiều cấp, lựa chọn Text nằm trong item; dùng click/Tab/phím chọn | Chọn đúng field, mở tổ tiên, đúng Inspector; không nhầm Section | Chưa chạy |
| QA-N12 | Khóa Section hoặc Row; thử click Add, drop, keyboard move; thử đưa Row vào hậu duệ | Tất cả đường bị chặn hợp lệ; không thay spec; không tạo cycle | Chưa chạy |
| QA-N13 | Desktop/Tablet/Mobile qua device switcher; đặt/reset override bằng 0/false/transparent khi hợp lệ | Thiết bị khác giữ giá trị; reset trở về inheritance; chuyển viewport không tự sửa spec | Chưa chạy |
| QA-N14 | Fixture 79/80 block; thêm 1/2 block, nhân bản Section có nhiều con | Trong giới hạn giữ đủ; vượt thì báo rõ và giữ nguyên trước thao tác; không cắt âm thầm | Chưa chạy |
| QA-N15 | Trang legacy không có layout mới, mẫu library v1/v2, Hero native, Features cards, free layout | Giao diện/nội dung cũ giữ baseline ở 3 thiết bị; chỉ thay đổi khi opt-in | Chưa chạy |
| QA-N16 | Canvas → Preview → Publish trên môi trường test riêng; chỉnh draft sau publish | Layout giống version được publish; không có editor chrome; sửa draft không đổi public | Chưa chạy |
| QA-N17 | Lưu/reload, offline/retry, hai tab lưu revision xung đột | Dữ liệu mới round trip; trạng thái lỗi thật; không ghi đè bản mới hơn | Chưa chạy |
| QA-N18 | Duplicate Row/Section và template copy có Form, anchor, custom ID, motion | ID mới đúng scope, reference remap, form nguồn đúng; original không đổi | Chưa chạy |
| QA-N19 | Export/import pack chứa layout mới, legacy và HTML hỗ trợ | Nội dung/layout trong phạm vi công bố giữ nguyên; script policy đúng; giới hạn được thông báo | Chưa chạy |
| QA-N20 | Mở tài liệu layout mới trên phương án rollback/flag off | Reader vẫn giữ dữ liệu hoặc chặn sửa an toàn; không clamp/làm mất cột | Chưa chạy |
| QA-N21 | Tài khoản tổ chức khác, submit Form trên public test, preview không submit thật | Không truy cập trái tenant; lead/action/tracking đúng nguồn, không phát sinh do editor | Chưa chạy |
| QA-N22 | Trang dài với số node/hạn mức đã chốt; drag/select/scroll/save, reduced motion | Đo trước/sau cùng fixture; không runtime error/observer loop; có số đo thay vì PASS suy đoán | Chưa chạy |

### 14.1. Kế thừa Test Lab đúng phạm vi

Đã đọc quy ước Test Lab [E34]. Các adapter hiện có phù hợp regression gồm:

| Suite đã có | Dùng cho lần triển khai sau | Giới hạn |
|---|---|---|
| `landing-page-equal-columns` | Chia đều cột trên các cấu trúc đã hỗ trợ | Không chứng minh span tùy chỉnh hoặc cây mới |
| `landing-page-section-height` | Resize chiều cao Section | Không thay cho kiểm Column resize |
| `landing-page-text-resize` | Resize Text | Không chứng minh mọi layout/template |
| `landing-page-ui` | Regression UI theo adapter hiện tại | Chỉ các contract case thực sự thực thi |
| Các suite release/deployed tương ứng | Bản production candidate và sau cập nhật | Chỉ chạy khi thực sự build/deploy trong nhiệm vụ triển khai |

Khi triển khai, chạy các adapter đã có bằng `node scripts/test-lab/run.cjs <suite>` theo README. Contract mới cần mở rộng hoặc thêm adapter trước khi được gọi là đã tự động hóa.

Trong `tests/landing-page/suites/LP04-builder-section-hang-cot.test.ts`, nhiều case Row/Column hiện được khai báo `todo(...)` [E35]. Có test design không đồng nghĩa đã chạy; báo cáo coverage cũng không chứng minh một lượt test thành công. Lượt phân tích này không xác nhận lại các kết quả test lịch sử và không gộp số assertion thành số ca nghiệp vụ.

### 14.2. Bằng chứng và cleanup

Mỗi ca chạy cần ghi setup, input, expected trước thao tác, actual đo được, assertion PASS/FAILED, ảnh/log và phiên bản source/build. Chạy ghi dữ liệu trong môi trường cô lập. Teardown nằm trong `finally`, xác minh browser/context/container/network/cổng và baseline website theo tài nguyên sở hữu; không restore đè DB website để dọn test.

Kết quả test và cleanup là hai kết quả riêng. Cleanup không xác nhận được thì lượt chạy không được gọi thành công. Không gọi bộ 618/688 case thiết kế là đã chạy chỉ vì validator tài liệu hoặc regression nhỏ chạy xong. Các nhãn QA của đặc tả chỉ được cập nhật khi có bằng chứng thực thi tương ứng.

## 15. Bảng truy vết yêu cầu từ đặc tả

Ký hiệu: **Một phần** = có nền tảng nhưng thiếu phần nêu trong đề xuất; **Có nền tảng** không phải chứng nhận runtime đầy đủ; **Chưa có ở Row/Column** không phủ nhận control tương tự ở node khác.

| Yêu cầu | Hiện trạng | Mã nguồn bằng chứng | Phần cần bổ sung | Rủi ro chính / kiểm thử |
|---|---|---|---|---|
| STR-01–02 | Một phần, danh sách phẳng | E01, E02, E08 | Tree đúng quan hệ, tên và menu gọn | Sai ownership / N02, N11 |
| STR-03 | Selection canvas có; tree chưa đủ | E02, E12 | Chọn theo field, mở tổ tiên | Chọn nhầm Section / N11 |
| STR-04 | Có nhiều action ở cấp block/element | E01, E18, E23, E32 | Đưa vào tree Row/Column và menu | Mất ID/form / N12, N18 |
| STR-05 | DnD có; click/target/context còn thiếu | E03, E04, E13 | Add contextual và keyboard move | Chèn sai/cycle / N01–03, N07, N12 |
| STR-06 | Có ẩn/khóa ở node hiện hành | E01, E14, E17 | Trạng thái Row/Column và trong tree | Rò hiển thị / N12–13 |
| STR-07 | Chưa đo tree mới | E16 | Projection/memo đúng scope, giữ scroll | Re-render/observer loop / N22 |
| EL-01 | Có search ở thư viện con, chưa có tìm chung tại root mới | E01, E22 | Search Việt–Anh theo tên/alias | Khó tìm/ẩn element cũ / N03, QA-23 |
| EL-02 | Có tile; root ưu tiên drag và chặn click | E13 | Click chèn cùng target/command | Nhân đôi do ghost click / N03 |
| EL-03, nhóm 6.1–6.3 | Nhiều block/preset đã có | E21–E25 | Theo bảng catalog mục 10 | UI giả, data source chưa có / QA-23 |
| ROW-01–02 | Có Section presets, thiếu Row preset editor hoàn chỉnh | E06–E07, E22 | Preset Row typed, chèn một transaction | Chèn trùng/mất node / N04–05, N09 |
| ROW-03 | Mobile stack đã có một phần | E07, E14 | Override Row/Column mới | Khác preview/public / N13, N15–16 |
| ROW-04–05 | Equal columns có; span/style/empty columns thiếu | E05–E07 | Layout 12 phần, mapping khi đổi preset | Rơi nội dung/overflow / N04–10 |
| CAN-01 | Có selection/outline/toolbar | E12, E17 | Row/Column outline và breadcrumb | Viền chồng/click sai / N11 |
| CAN-02 | Chưa có placeholder Column từ model độc lập | E07, E16 | Add rỗng và giữa Element | Reload mất Column / N08 |
| CAN-03 | Resize Section/Element có nền tảng | E07, E29, Test Lab | Resize span, snap, keyboard | Flow/free xung đột / N10, regression |
| CAN-04 | Có DnD và row move | E03, E04, E09 | Intent chung, khóa/cycle/target mới | Chia lồng sai / N06–07, N12 |
| CAN-05 | Có inline editor/content inspector | E12, E18 | Giữ behavior và kiểm xung đột drag | Mất format/focus / regression |
| CAN-06 | Có renderer/preview | E14–E15 | Tách chrome Row/Column đúng mode | Rò nút Add ra public / N16 |
| CAN-07 | Có một số phím/action; root click còn thiếu | E01, E13 | Keyboard cho tree/add/resize | Bắt buộc kéo chuột / N03, N10–12 |
| COL-01–40 | Chưa có Column Inspector riêng | E06–E07, E17–E20 | Theo bảng 40 thuộc tính ở mục 8 | Scope/style/override sai / N05, N10, N13 |
| RESP-01 | Có breakpoint/container foundation | E07, E14 | Reuse và kiểm sát ngưỡng | Hai hệ breakpoint / N13, N15 |
| RESP-02–03 | Có free/text/display override | E14–E15 | Row/Column inheritance/reset | Mất 0/false/transparent / N13 |
| RESP-04–05 | Đã có CSS responsive; thiếu nghiệm thu layout mới | E07, E14 | Gap, wrap, overflow, reading order | Tràn/focus sai / N04–05, N13 |
| DATA-01 | Spec/lifecycle/API có nền tảng | E10, E30–E31 | Optional typed layout và validation | Cắt 80 block/mất field / N14, N17 |
| DATA-02 | History/autosave/conflict có | E29–E30 | Transaction mới cùng engine | Undo nhiều bước/conflict / N09–10, N17 |
| DATA-03 | Draft/published/version có | E31 | Round trip layout và flush | Draft sửa public / N16–17 |
| DATA-04 | Renderer hiện có được tái sử dụng | E15–E16 | Style/layout chung cho container | Khác template family / N15–16 |
| DATA-05–06 | Import/export pack có, script bị chặn | E26–E28 | Công bố phạm vi, HTML primitive/runtime xét riêng | Hứa quá mức/mất style / N19 |
| DATA-07 | Template copy có remap | E32 | Remap Row/Column và kiểm legacy | Sửa nhầm mẫu gốc / N18–19 |
| DATA-08 | Có Form/CRM/tenant/action | E33 | Giữ ownership/reference khi sửa cấu trúc | Lead sai nguồn/tenant / N18, N21 |
| Hiệu năng/bảo mật/khả dụng mục 13 | Có nền tảng; chưa đo bản nâng cấp | E14, E19, E28, E33 | Baseline + thực thi QA đúng môi trường | Không đủ bằng chứng / N21–22 |
| QA-01–24, báo cáo bàn giao | Là tiêu chí phải thực hiện khi triển khai | E34–E35 | Test Lab, log/ảnh, cleanup và rollback riêng | Không suy PASS từ design; mục 14 |

## 16. Hồ sơ bằng chứng mã nguồn và giới hạn khảo sát

Các link dưới trỏ tới file local đã đọc, số dòng là vị trí tại thời điểm khảo sát. Workspace còn nhiều thay đổi từ các nhiệm vụ trước nên HEAD đơn lẻ không mô tả hết trạng thái source.

| Mã | Vị trí nguồn | Bằng chứng chính |
|---|---|---|
| E01 | [Add Components: tab Section](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-add-components-panel.tsx:458>) | Tab Thêm/Section, danh sách phẳng, action hiện hành |
| E02 | [Builder nối panel](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:7959>) | Truyền spec.blocks, selection element section, callbacks picker |
| E03 | [Sidebar insert positions](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-sidebar-dnd.ts:80>) | Target section-element/anchor/column/rowOp và các mode khác |
| E04 | [Builder: picker target](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:822>) | Vị trí chờ và guard target |
| E05 | [Shared section elements](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-elements.ts:4>) | Max 12 equal content columns, placement, split và ownership deletion |
| E06 | [Shared section rows](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts:5>) | Max 4, row.id/c, clamp, dùng cột có Element |
| E07 | [SectionRow renderer](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-elements.tsx:111>) | repeat equal tracks, cột lấy từ thành viên; CSS responsive ở cuối file |
| E08 | [Canvas view model](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-canvas.ts:1>) | View từ blocks, node kinds, normalizer; không phải persistent Row/Column editor |
| E09 | [Drop resolver](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-insert-target.ts:1209>) | Phân biệt chèn cột cùng cấp và row con |
| E10 | [Sanitizer: giới hạn block](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:476>) | Chỉ duyệt 80 block đầu |
| E11 | [Builder: addBlocks](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:2288>) | Tạo block rồi chuẩn hóa, resolve insert index |
| E12 | [Selection contract](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-canvas-selection.ts:5>) | Block/element/field và normalization |
| E13 | [ComponentCard: click bị chặn](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-add-components-panel.tsx:629>) | Handler click/double-click gọi ignore cho thẻ thường |
| E14 | [Preview viewport](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-preview-viewport.tsx:68>), [visibility](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-inspector-responsive.tsx:13>), [free layout](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-free-position.ts:313>) | Container query/device/responsive nền tảng |
| E15 | [Renderer nối section elements](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-renderer.tsx:5537>) | Renderer chung dùng component nội dung gắn Section |
| E16 | [Cột native và slot sync](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-elements.tsx:404>) | Tạo grid, di chuyển DOM, portal, observers, Undo khôi phục native |
| E17 | [Inspector context](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-inspector-context.ts:8>) | Context hiện chưa có Row/Column |
| E18 | [Design Inspector](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-inspector-design-tab.tsx:1453>), [Custom CSS](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-inspector-design-tab.tsx:1332>), [actions](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-inspector-element-actions.tsx:60>) | Các control/action tái sử dụng |
| E19 | [Motion schema](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-motion.ts:1>), [runtime](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-motion-runtime.ts:24>) | Preset/duration/delay và reduced motion |
| E20 | [Inspector rail/shell](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-inspector-rail.tsx:8>) | Panel 320px, rail 44px và tab/theme hiện hành |
| E21 | [Block types](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-types.ts:12>) | 17 block type hiện hành, style/responsive/placement |
| E22 | [Section library catalog](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-library-catalog.ts:18>), [modal](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-section-library-modal.tsx:149>) | Nhóm mẫu, search/preview, thêm phần trống |
| E23 | [Khối đã lưu](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4157>), [Assets](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:4307>) | Bản sao localStorage; không phải shared block server đã được chứng minh |
| E24 | [FAQ renderer](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-renderer.tsx:4099>) | details/summary, có khả năng accordion để kế thừa |
| E25 | [Header navigation](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-header-navigation.tsx:10>) | Menu dựa block/target ID, có xử lý template clone |
| E26 | [HTML import](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-html-import.ts:345>), [template upload](<D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-page-template-pack.service.ts:76>) | HTML/ZIP, sections, notes và nguồn HTML |
| E27 | [Export pack](<D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-page-template-pack.service.ts:515>) | ZIP spec/assets và index.html khi có source |
| E28 | [HTML isolate](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-html-isolate.ts:1>), [HTML document](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-html-document.tsx:118>) | Script không chạy, lọc embed và Shadow DOM |
| E29 | [History](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:1092>) | Snapshot/no-op/history cùng commit placement |
| E30 | [Autosave](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:1656>), [API autosave](<D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-pages.service.ts:949>) | Serialized saves, revisions, conflict, full draft payload |
| E31 | [DB LandingPage](<D:/Backup VPS/Backup new/aibeego/packages/database/prisma/schema.prisma:1925>), [API publish](<D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-pages.service.ts:1150>) | Draft/published JSON và version |
| E32 | [Duplicate trong builder](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-builder.tsx:3479>), [clone spec](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-lifecycle.ts:1474>) | Remap block/nested/anchor và metadata |
| E33 | [Page tenant guard](<D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-pages.service.ts:461>), [submit lead](<D:/Backup VPS/Backup new/aibeego/apps/api/src/landing-pages/landing-pages.service.ts:2972>) | Quyền tổ chức và luồng thu lead |
| E34 | [Test Lab README](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/README.md:1>), [catalog](<D:/Backup VPS/Backup new/aibeego/scripts/test-lab/catalog.cjs:857>) | Adapter hiện có, môi trường, report và cleanup |
| E35 | [LP04 test design/code](<D:/Backup VPS/Backup new/aibeego/tests/landing-page/suites/LP04-builder-section-hang-cot.test.ts:11>) | Nhiều ca vẫn là todo, chưa phải bằng chứng thực thi |

Các tài liệu chính thức được tham khảo bổ sung chỉ để xác nhận hướng tổ chức: UX Builder mô tả sidebar quản lý nội dung, chỉnh live và tùy chọn theo thiết bị [UX Builder](https://demos.flatsome.com/features/ux-page-builder/); demo có Row căn chỉnh, shadow, divider, background và nested rows [Rows / Columns](https://demos.flatsome.com/elements/rows-columns/). Đây là tham chiếu trải nghiệm; tỷ lệ 12 phần và chính sách tương thích trong báo cáo là phương án cho AiBeeGo dựa trên yêu cầu và code đã đọc.

Giới hạn khảo sát: không đăng nhập thao tác UI, không chạy trình duyệt E2E, không đọc/ghi DB website, không xác nhận production/GitHub đồng bộ với local. Những mục “đã có” trong báo cáo thể hiện bằng chứng implementation, không phải kết quả QA mới. Phạm vi sửa đổi của lượt này chỉ là tài liệu báo cáo.
