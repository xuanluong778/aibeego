# LP13: Test Design & Test Cases — Sửa lỗi di chuyển Form liên hệ (`LeadForm`) và Đồng hồ đếm ngược (`Countdown`)

Cập nhật: 18/12/2026. Kết quả thực thi tại Test Lab (`http://127.0.0.1:4318`):
- **`landing-page-ui`**: lượt `f8f0b13464ee` (**10/10 PASS** `LP-UI-01..10`, cleanup PASS) và lượt `0a6fbdbdd0fc` ngày 18/12/2026 (**16/16 PASS** `LP-UI-01..16` gồm thêm `LP-UI-16` resize Text Box, cleanup PASS). Đã kiểm chứng tự động **14 case toàn phần + 1 case một phần (`LP13-S02-TC005` nhánh `Escape`)** trong bảng dưới; **11 case còn lại chưa tự động hóa (`Chưa chạy`)**.
- **`landing-page-unit` (lượt `3e4bbfeea062`, hồi quy logic thuần)**: **57/57 PASS**, **cleanup: PASS** (đã đồng bộ `LP07-S05-TC002`/`TC003` theo `normalizeWebDomain`, 0 hồi quy mới).

Flow nguồn & phân tích mã nguồn: [../flows/LP13-builder-di-chuyen-leadform-countdown.md](../flows/LP13-builder-di-chuyen-leadform-countdown.md). Route giao diện: `/landing-pages/builder/[id]`.

---

## 1. Test Design (Thiết kế kiểm thử chi tiết)

### 1.1. Mục tiêu & Oracle định lượng (xác định trước khi chạy)

Mọi test case dưới đây sử dụng **oracle hình học đo trực tiếp trên DOM thật** (`getBoundingClientRect()` trên Playwright Chromium), không dùng cảm tính và không sửa oracle để ép PASS:

| Chỉ số kiểm chứng | Công thức Oracle | Ngưỡng đạt (Expected) |
|---|---|---|
| **Không phình khung khi bấm Move (Bước 1)** | `deltaW = Math.abs(rectOnPointerDown.width - rectBefore.width)`<br>`deltaH = Math.abs(rectOnPointerDown.height - rectBefore.height)` | `deltaW <= 4px` và `deltaH <= 4px` |
| **Không tràn biên Safe-Area (Bước 1)** | `rect.left >= safeLeft - 2` và `rect.right <= safeRight + 2` | Không tràn trái/phải vượt vùng nội dung khi phần tử đang nằm trong vùng hợp lệ |
| **Độ bám con trỏ từng bước kéo (Bước 2)** | `errX = Math.abs((rectNow.x - rectStart.x) - (mouseX - startMouseX))`<br>`errY = Math.abs((rectNow.y - rectStart.y) - (mouseY - startMouseY))` | `errX <= 8px` và `errY <= 8px` (trong vùng chưa chạm biên clamp/snap) |
| **Không nhảy ngược / đổi chiều khi kéo (Bước 2)** | Khi kéo sang phải (`dx > 0`), `rectStep[i].x >= rectStep[i-1].x - 2`; tương tự trục Y | Chuyển động đơn điệu theo hướng chuột, không có bước nhảy ngược `> 12px` |
| **Ổn định sau khi thả chuột (Bước 2)** | `dropDrift = Math.hypot(rectAfterUp.x - rectLastMove.x, rectAfterUp.y - rectLastMove.y)` | `dropDrift <= 4px` (không bị bật văng khi nhả chuột) |
| **Countdown di chuyển thật (Bước 3)** | `movedDist = Math.hypot(rectAfter.x - rectBefore.x, rectAfter.y - rectBefore.y)` | Khi kéo `(+100, +60)`, `Math.abs(dxActual - 100) <= 12` và `Math.abs(dyActual - 60) <= 12` |
| **Undo đúng 1 click** | `Math.abs(rectAfterUndo.x - rectBefore.x) <= 2` và `width/height <= 2px` | Đúng 1 lần click `[data-lp-toolbar-btn="undo"]` khôi phục hoàn toàn |
| **Sạch lỗi runtime** | `consoleErrors.length === 0` và `pageErrors.length === 0` | 0 lỗi JS / 0 lỗi React / 0 lỗi layout overflow ngang |

---

### 1.2. Bảng quyết định (Decision Table — Điều phối chế độ di chuyển từ Toolbar dọc)

| Điều kiện | R1: Form Card (`element=form`) | R2: `Section LeadForm` trong Registration Row | R3: `Section LeadForm` độc lập | R4: `Section Countdown` (cả trong/ngoài Registration Row) | R5: Cụm đồng hồ (`element=countdown`) | R6: Ô số lẻ (`countdown:ngày`) | R7: Phần tử trong hàng/cột (`sectionPlacement`) | R8: Section/Phần tử đang bị Khóa (`locked=true`) |
|---|---|---|---|---|---|---|---|---|
| **Bấm nút Move ở Toolbar dọc** | Bật `freeDrag` (`offset`) trên `__element:form` | Bật `freeDrag` (`offset`) trên `__element:form` (giữ lưới 2 cột) | Bật `freeDrag` trên `blockId` (giữ đúng `dragW`, không phình) | Bật `freeDrag` (ưu tiên `offset` nếu ở `registration-row`, hoặc `absolute` nếu độc lập) | Bật `freeDrag` (`offset`) trên `__element:countdown` | Bật `freeDrag` (`offset`) trên `countdownCell:NGÀY` | Chạy `beginSectionRowMove` (có preview bám chuột + drop indicator) | Vô hiệu (`disabled`), không đổi tọa độ |
| **Gỡ `width: 100% !important`** | Không bị ảnh hưởng | Có (không phình 100%) | Có | Có | Không bị ảnh hưởng | Không bị ảnh hưởng | Không | Không áp dụng |
| **Ghi Undo History** | 1 bước duy nhất | 1 bước duy nhất | 1 bước duy nhất | 1 bước duy nhất | 1 bước duy nhất | 1 bước duy nhất | 1 bước duy nhất | 0 bước (giữ nguyên nhánh Redo) |

---

### 1.3. Phân hoạch tương đương & Giá trị biên (EP / BVA)

| Tham số | Lớp hợp lệ (Valid) | Giá trị biên (Boundary) | Lớp bất thường / Ngoại lệ (Negative) |
|---|---|---|---|
| **Mẫu trang / Layout** | `agency-portfolio-v2` (Registration Pair `Countdown + LeadForm`), Classic standalone, `LeadForm split`, `Hero floating-card` | `registration-row` tại `781px` (2 cột) vs `780px` (1 cột); `customCss` có `--lp-registration-float` + `zoom: 1.34` | Bản nháp cũ chứa tọa độ `freeLayout` hỏng (`x: -999`, `y: 9999`, `width: 5000`) |
| **Độ dịch chuột `(dx, dy)`** | `(+100, +60)`, `(-80, -40)`, kéo ngang chỉ trục X (`Shift` lock) | `dx = 3px` (dưới ngưỡng 4px arm drag → chỉ select, không kéo), `dx = 5px` (vừa qua ngưỡng → bắt đầu kéo) | Kéo vượt mép trái (`x < 0`), mép phải (`x + w > safeRight`), thả chuột ngoài cửa sổ trình duyệt, nhấn `Escape` giữa chừng |
| **Tỷ lệ Zoom Canvas** | `1.0` (100%), `0.72` (thu nhỏ desktop), `1.25` (phóng to) | `scale = 0.5` (zoom nhỏ nhất) kết hợp `zoom: 1.34` ở legacy block | Thay đổi zoom hoặc cuộn `[data-lp-canvas-scroll]` trong lúc đang giữ chuột kéo |
| **Viewport** | Desktop `1440×900`, Laptop `1280×800`, Tablet `768×1024`, Mobile `375×812` | Ranh giới `@container (max-width: 780px)` của `registration-row` | Cửa sổ hẹp `360px` |

---

### 1.4. Bảng chuyển trạng thái (State Transition Matrix)

| Trạng thái hiện tại | Sự kiện | Trạng thái đích | Hậu điều kiện bắt buộc |
|---|---|---|---|
| `Idle` | Click Form Card / Countdown | `Selected` | Hiện đúng 1 khung cam + 8 Resize Handles ôm sát phần tử + Vertical Toolbar kề sát |
| `Selected` | `PointerDown` nút Move (`[data-lp-vertical-tool="move"]`) | `Dragging` | `data-lp-free-dragging="1"`, kích thước giữ nguyên (`deltaW <= 4px`), không nhảy `left: 0` |
| `Dragging` | `PointerMove` `(dx, dy)` | `Dragging` | Rect thực tế bám sát `(dx, dy)` (`err <= 8px`), toolbar bám theo `lp-free-drag-frame` |
| `Dragging` | `PointerUp` (trong canvas) | `Committed` | Gỡ `data-lp-free-dragging`, giữ nguyên vị trí vừa thả (`dropDrift <= 4px`), tăng đúng 1 bước Undo |
| `Dragging` | Phím `Escape` hoặc `PointerCancel` / `window.blur` | `Selected` (Rollback) | Hoàn tác về đúng `rectBefore`, 0 thuộc tính inline rác, không ghi Undo mới |
| `Committed` | Click `[data-lp-toolbar-btn="undo"]` (1 lần) | `Selected` (Pre-drag) | Trở về đúng tọa độ/kích thước trước kéo, nút Redo sáng |
| `Selected` (Pre-drag) | Click `[data-lp-toolbar-btn="redo"]` (1 lần) | `Committed` | Khôi phục đúng tọa độ/kích thước đã kéo |

---

### 1.5. Dữ liệu Fixture & Chính sách cô lập / Cleanup

- **Fixture độc lập (`FX-LP-REG-PAIR`)**: Trang nháp giả lập mẫu `agency-portfolio-v2` chứa cặp `Countdown` (`id: "lp13_cd"`, có `--lp-registration-float`, `zoom: 1.34`, 4 ô `NGÀY/GIỜ/PHÚT/GIÂY`) + `LeadForm` (`id: "lp13_form"`, tiêu đề `"Trao đổi dự án"`, có `--lp-registration-width`), cộng thêm 1 `CountdownLaunch` (`id: "lp13_cd_launch"`) và 1 `LeadForm` độc lập (`id: "lp13_form_solo"`).
- **Cô lập dữ liệu**: Chạy trong Test Lab `landing-page-ui` với Playwright Chromium + API route mock cục bộ (`websiteWrites: false`), tuyệt đối không ghi đè DB website thật.
- **Cleanup bắt buộc (kể cả khi FAIL)**: Đóng toàn bộ BrowserContext & Browser, đóng HTTP server cục bộ, xóa container/thư mục build tạm trong `tmp/test-lab/<runId>/ui-build`, kiểm tra `containers === ""` và `portClosed === true` trước khi kết luận lượt chạy đạt.

---

## 2. Danh sách Suite & Test Cases chi tiết (26 Cases)

| Suite | Trọng tâm kiểm thử | Số Case | P0 | P1 | P2 |
|---|---|---:|---:|---:|---:|
| **LP13-S01** | Bước 1: Khung chọn & Resize Handles của Form liên hệ không bị phình to | 6 | 4 | 2 | 0 |
| **LP13-S02** | Bước 2: Kéo di chuyển mượt theo con trỏ, không nhảy lung tung | 6 | 4 | 2 | 0 |
| **LP13-S03** | Bước 3: Di chuyển Đồng hồ đếm ngược (`Section Countdown`, cụm đồng hồ & ô lẻ) | 6 | 4 | 1 | 1 |
| **LP13-S04** | Tương tác cặp `Countdown + LeadForm`, Resize & Responsive | 4 | 2 | 2 | 0 |
| **LP13-S05** | Undo / Redo 1 bước, Autosave & Reload | 4 | 2 | 2 | 0 |
| | **Tổng** | **26** | **16** | **9** | **1** |

---

### LP13-S01. Bước 1 — Khung chọn & Resize Handles của Form liên hệ không bị phình to

| Mã case | Tên case | Ưu tiên | Điều kiện trước & Input cụ thể | Các bước thực hiện | Kết quả mong đợi (Expected Oracle) | Trạng thái thực thi |
|---|---|---|---|---|---|---|
| **LP13-S01-TC001** | Bấm nút Move ở toolbar dọc trên `LeadForm` trong `registration-row` (cạnh `Countdown`) không làm phình khung Resize Handles | **P0** | Mở `FX-LP-REG-PAIR` ở `1440×900`. `lp13_cd` bên trái, `lp13_form` bên phải trong `[data-lp-registration-grid]`. Đo `rectBefore` của khung chọn Form. | 1. Click chọn `lp13_form` (hoặc `Section LeadForm`).<br>2. Đưa chuột lên `[data-lp-vertical-tool="move"]`.<br>3. Nhấn giữ `pointerdown` (chưa di chuột) và đo `rectOnDown` của khung viền cam & 8 tay cầm `[data-lp-resize-handle]`. | - `Math.abs(rectOnDown.width - rectBefore.width) <= 4` (không bung lên 1200–1440px).<br>- `Math.abs(rectOnDown.height - rectBefore.height) <= 4`.<br>- Mép trái khung Form không cắt ngang qua `lp13_cd`.<br>- Mép phải khung Form nằm trong vùng safe-area (`rectOnDown.right <= safeRight + 2`). | PASS (`f8f0b13464ee` · `LP-UI-08`) |
| **LP13-S01-TC002** | Chọn trực tiếp phần padding ngoài `Section LeadForm` trong `AgencyPortfolio` rồi bấm Move không bung rộng ra ngoài card | **P0** | Trang dùng `agency-portfolio-v2` có `section.form-section` (`padding: 56px 0 64px`). | 1. Click vùng tiêu đề/card `"Trao đổi dự án"` hoặc vùng `Section LeadForm`.<br>2. Nhấn giữ nút Move trên thanh toolbar dọc.<br>3. Đo `rectOnDown` so với khung `.agency-form-card` / `[data-lp-element-id="lp13_form::form"]`. | - Khung cam ôm sát khối Form hợp lệ (không phình tràn sang cột `Countdown` và không vượt mép phải canvas).<br>- Không xuất hiện 2 khung cam lồng nhau gây lệch tay cầm. | PASS (`f8f0b13464ee` · `LP-UI-08`) |
| **LP13-S01-TC003** | Bấm Move trên `LeadForm` độc lập (Classic standalone) giữ nguyên độ rộng hiện tại | **P0** | Trang có `lp13_form_solo` ở trạng thái `flow` (`max-w-lg` ~512px) hoặc đã resize rộng `660px`. | 1. Chọn `lp13_form_solo`, ghi `W_before`.<br>2. Nhấn giữ `[data-lp-vertical-tool="move"]`.<br>3. Đo `W_onDown` trước khi di chuột. | - `Math.abs(W_onDown - W_before) <= 4`.<br>- Không bị ép dạt `w-fit` về sát lề trái (~230px) và không bị bung 100% chiều rộng canvas. | PASS (`f8f0b13464ee` · `LP-UI-10`) |
| **LP13-S01-TC004** | Bấm Move trên `LeadForm` dạng `split` chỉ kéo thẻ Form bên phải, không phình ôm cả cột chữ bên trái | **P0** | Block `LeadForm` có `variant: "split"` (cột trái có `headline/subheadline`, cột phải có Form Card). | 1. Click vào thẻ Form cột phải (`element: "form"`).<br>2. Bấm giữ `[data-lp-vertical-tool="move"]`.<br>3. Đo khung chọn & 8 Resize Handles. | - Khung Resize Handles chỉ bao quanh thẻ Form bên phải (`__element:form`).<br>- Cột tiêu đề bên trái đứng yên, không bị kéo dính theo. | Chưa chạy |
| **LP13-S01-TC005** | Bấm Move trên `LeadForm` nhúng trong `Hero floating-card` giữ nguyên khung card | **P1** | Block `Hero` có `variant: "floating-card"` nhúng `LeadForm`. | 1. Click thẻ Form trong Hero.<br>2. Bấm giữ nút Move trên toolbar dọc. | - Kích thước khung không đổi (`deltaW <= 4px`), không kéo theo toàn bộ `Hero`. | Chưa chạy |
| **LP13-S01-TC006** | Thanh toolbar dọc bám sát mép phải/trái Form sau khi bấm Move, không nhảy đè lên chữ `"Đồng hồ đếm ngược"` | **P1** | `FX-LP-REG-PAIR` tại `1440×900`. | 1. Chọn `lp13_form`.<br>2. Kiểm tra tọa độ `[data-lp-element-vertical-toolbar="1"]` so với `rect(lp13_form)` và `rect(lp13_cd headline)`. | - Khoảng cách giữa toolbar dọc và cạnh Form `<= 24px` (đúng `GAP = 8px` trừ khi kẹp biên).<br>- Toolbar không đè lên văn bản tiêu đề `"Đồng hồ đếm ngược"`. | Chưa chạy |

---

### LP13-S02. Bước 2 — Kéo di chuyển phần tử mượt theo con trỏ, không nhảy lung tung

| Mã case | Tên case | Ưu tiên | Điều kiện trước & Input cụ thể | Các bước thực hiện | Kết quả mong đợi (Expected Oracle) | Trạng thái thực thi |
|---|---|---|---|---|---|---|
| **LP13-S02-TC001** | Kéo `LeadForm` trong `registration-row` theo quỹ đạo chữ L (`+80px` X rồi `+60px` Y) bám sát con trỏ từng frame | **P0** | `FX-LP-REG-PAIR` tại `1440×900`. | 1. Chọn `lp13_form`, nhấn giữ `[data-lp-vertical-tool="move"]`.<br>2. Di chuột 10 bước sang phải/trái `dx = -80px` (hoặc `+80px` tùy khoảng trống), đo `rect` mỗi 2 bước.<br>3. Tiếp tục kéo xuống `dy = +60px`, đo `rect` mỗi 2 bước.<br>4. Thả chuột (`pointerup`), chờ 200ms rồi đo `rectFinal`. | - Tại mọi bước trung gian: `errX <= 8px`, `errY <= 8px`, không có frame nào nhảy ngược `> 12px` hoặc giật về `left = 0`.<br>- Sau thả chuột: `dropDrift <= 4px`. | PASS (`f8f0b13464ee` · `LP-UI-08`) |
| **LP13-S02-TC002** | Kéo phần tử khi canvas đang thu nhỏ (`scale = 0.72`) và block có legacy `zoom: 1.34` không bị sai tỷ lệ dịch chuyển | **P0** | `FX-LP-REG-PAIR` có `zoom: 1.34` trong `customCss` của block legacy, kết hợp zoom layer `scale = 0.72`. | 1. Chọn `lp13_form` (hoặc `lp13_cd`).<br>2. Nhấn giữ Move và di chuột `dx = +100px`, `dy = +50px` theo tọa độ viewport.<br>3. Thả chuột. | - Tọa độ hiển thị trên màn hình di chuyển khớp con trỏ (`errX <= 8px`, `errY <= 8px`), không bị nhân 1.34× hay chạy nhanh/chậm hơn chuột.<br>- Không rung giật do vòng lặp `baseLeft/baseTop`. | Chưa chạy (case zoom `1.34` độc lập ngoài `registration-grid` chưa tự động hóa riêng) |
| **LP13-S02-TC003** | Kéo `LeadForm` liên tiếp 3 lần không bị trôi cộng dồn (padding drift) và không tụt kích thước đã resize | **P0** | `lp13_form_solo` đã resize rộng `620px`. | 1. Lần 1: kéo `(+60, +30)`, thả chuột.<br>2. Lần 2: kéo `(-40, +20)`, thả chuột.<br>3. Lần 3: kéo `(+20, -30)`, thả chuột.<br>4. Đo tọa độ và `width` sau mỗi lần. | - Mỗi lần `pointerdown` không làm phần tử nhảy lệch vị trí.<br>- Tổng dịch chuyển sau 3 lần khớp `(+40, +20)` sai số `<= 12px`.<br>- `width` giữ nguyên `620px ± 4px`. | PASS (`f8f0b13464ee` · `LP-UI-10`) |
| **LP13-S02-TC004** | Cuộn vùng `[data-lp-canvas-scroll]` trong lúc đang giữ chuột kéo phần tử không làm phần tử tách khỏi con trỏ | **P1** | Trang dài ≥ 1800px có scroll dọc. | 1. Bắt đầu kéo `lp13_form` hoặc `lp13_cd`.<br>2. Phát sự kiện wheel cuộn canvas xuống `200px` trong lúc vẫn giữ chuột.<br>3. Di chuyển chuột thêm `+20px` rồi thả. | - Phần tử bám theo con trỏ sau khi cuộn (`errY <= 12px`), không văng ngược lên đầu trang. | Chưa chạy |
| **LP13-S02-TC005** | Nhấn `Escape` giữa chừng hoặc mất `pointerup` (nhả chuột ngoài cửa sổ) kết thúc sạch, không dính chuột | **P0** | Đang kéo `lp13_form` đã đi được `(+120, +80)`. | 1. Case A: Đang giữ chuột thì nhấn `Escape`.<br>2. Case B: Kéo lại lần nữa, đưa chuột ra ngoài khung viewport rồi kích hoạt `window.blur` / `pointercancel`.<br>3. Di chuột tự do trở lại canvas. | - Case A & B: phần tử trở về đúng vị trí trước khi kéo (`delta <= 2px`).<br>- Không còn `data-lp-free-dragging="1"`.<br>- Di chuột sau đó không làm phần tử chạy theo con trỏ. | PASS một phần: Case A `Escape` (`f8f0b13464ee` · `LP-UI-08`); Case B `blur` chưa chạy |
| **LP13-S02-TC006** | Kéo giữ phím `Shift` khóa đúng 1 trục (ngang hoặc dọc) và kẹp biên không biến mất khỏi canvas | **P1** | Chọn `lp13_form` ở giữa vùng nhìn. | 1. Giữ `Shift`, kéo chéo `(+140, +35)` → thả.<br>2. Kéo tiếp mạnh vượt mép phải canvas `(+900, 0)` → thả. | - Lần 1: trục Y giữ nguyên (`|dyActual| <= 3px`), trục X tăng `~140px`.<br>- Lần 2: phần tử dừng gọn trong biên hợp lệ, không biến mất khỏi DOM/viewport. | Chưa chạy |

---

### LP13-S03. Bước 3 — Di chuyển Đồng hồ đếm ngược (`Section Countdown`, cụm đồng hồ & ô lẻ)

| Mã case | Tên case | Ưu tiên | Điều kiện trước & Input cụ thể | Các bước thực hiện | Kết quả mong đợi (Expected Oracle) | Trạng thái thực thi |
|---|---|---|---|---|---|---|
| **LP13-S03-TC001** | Bấm nút Move trên toolbar dọc khi chọn **`Section Countdown`** di chuyển được đồng hồ đếm ngược | **P0** | `FX-LP-REG-PAIR` tại `1440×900`, có `lp13_cd` (`data-lp-block-type="Countdown"`). | 1. Click vào vùng `Section Countdown` (ví dụ khoảng trống cạnh tiêu đề `"Đồng hồ đếm ngược"`).<br>2. Xác nhận `[data-lp-element-vertical-toolbar="1"]` xuất hiện với nút `[data-lp-vertical-tool="move"]`.<br>3. Nhấn giữ nút Move và kéo `(+60, +80)` (hoặc sang vị trí mục tiêu), rồi thả chuột. | - Nút Move có `data-lp-free-drag-handle="1"` (không bị khóa cứng bởi `isSectionReorder`).<br>- Trong lúc kéo có `data-lp-free-dragging="1"` (hoặc `data-lp-row-moving="1"`).<br>- Toàn bộ khối Countdown dịch chuyển thật theo con trỏ (`|dx - 60| <= 12`, `|dy - 80| <= 12`) và giữ nguyên sau `pointerup`. | PASS (`f8f0b13464ee` · `LP-UI-09`) |
| **LP13-S03-TC002** | Chọn và di chuyển **cả cụm 4 ô đồng hồ** (`14 NGÀY | 13 GIỜ | 15 PHÚT | 02 GIÂY`) bên trong section Countdown | **P0** | Trang có block `Countdown` (`lp13_cd`) hiển thị 4 ô đếm ngược. | 1. Click chọn cụm đồng hồ (`[data-lp-element-id="lp13_cd::countdown"]`).<br>2. Kéo nút Move trên toolbar dọc theo `(+50, +40)` rồi thả chuột. | - Cả 4 ô số di chuyển đồng bộ cùng nhau, giữ nguyên khoảng cách tương đối giữa 4 ô (`deltaGap <= 2px`).<br>- Đồng hồ vẫn tiếp tục đếm giây bình thường, không reset hoặc đứng hình. | PASS (`f8f0b13464ee` · `LP-UI-09`) |
| **LP13-S03-TC003** | Chọn và di chuyển **từng ô đơn lẻ** (`NGÀY` / `GIỜ` / `PHÚT` / `GIÂY`) từ nút Move trên toolbar dọc | **P0** | Trang có block `Countdown` (`lp13_cd`). | 1. Click ô `14 NGÀY` (`[data-lp-countdown-unit="NGÀY"]`).<br>2. Nhấn giữ `[data-lp-vertical-tool="move"]`, kéo `(+30, +25)`, thả chuột. | - Toolbar resolve đúng `freeId` (`lp13_cd::countdownCell:NGÀY`).<br>- Chỉ ô `NGÀY` dịch `(+30, +25)`, 3 ô `GIỜ/PHÚT/GIÂY` còn lại không đổi vị trí. | PASS (`f8f0b13464ee` · `LP-UI-09`) |
| **LP13-S03-TC004** | Di chuyển block `Countdown` dạng **Launch Style** (`LandingPageCountdownLaunch`) từ toolbar dọc | **P0** | Trang có block `Countdown` với `styleVariant` thuộc `LP_COUNTDOWN_PRESETS` (`lp13_cd_launch`). | 1. Chọn `Section Countdown` của `lp13_cd_launch`.<br>2. Nhấn giữ `[data-lp-vertical-tool="move"]`, kéo `(+40, +70)`, thả chuột. | - Di chuyển mượt như Countdown thường, không phình khung, không mất chữ/nút CTA đi kèm. | PASS (`f8f0b13464ee` · `LP-UI-09`) |
| **LP13-S03-TC005** | Di chuyển `Countdown` được chèn vào bên trong một section hàng/cột (`sectionPlacement`) bằng nút Move | **P1** | Block `Countdown` có `sectionPlacement` nằm trong cột 1 của một section 2 cột. | 1. Chọn `Countdown` trong cột 1.<br>2. Nhấn giữ nút Move trên toolbar dọc và kéo sang cột 2 hoặc hàng mới bên dưới. | - `beginSectionRowMove` được kích hoạt (không bị `if (isSectionReorder) return;` nuốt mất).<br>- Hiện drop indicator xanh nét đứt và khi thả thì chuyển sang cột/hàng mới sạch sẽ. | Chưa chạy |
| **LP13-S03-TC006** | `Section Countdown` bị khóa (`locked: true`) thì nút Move bị vô hiệu và không di chuyển | **P2** | Đặt `locked: true` cho `lp13_cd`. | 1. Chọn `lp13_cd`.<br>2. Thử bấm giữ kéo nút `[data-lp-vertical-tool="move"]`. | - Nút Move ở trạng thái `disabled`.<br>- Tọa độ `lp13_cd` giữ nguyên `0px` dịch chuyển; không có lỗi console. | Chưa chạy |

---

### LP13-S04. Tương tác cặp `Countdown + LeadForm` (Registration Pair), Resize & Responsive

| Mã case | Tên case | Ưu tiên | Điều kiện trước & Input cụ thể | Các bước thực hiện | Kết quả mong đợi (Expected Oracle) | Trạng thái thực thi |
|---|---|---|---|---|---|---|
| **LP13-S04-TC001** | Di chuyển `LeadForm` trong cặp `Countdown + LeadForm` không làm vỡ grid hoặc làm nhảy vị trí `Countdown` | **P0** | `FX-LP-REG-PAIR` tại `1440×900`. Đo `rectCdBefore` của `lp13_cd`. | 1. Kéo `lp13_form` dịch `(dx = -30, dy = +40)` rồi thả chuột.<br>2. Đo lại `rectCdAfter` của `lp13_cd` và kiểm tra `[data-lp-registration-grid]`. | - `[data-lp-registration-grid]` vẫn duy trì cấu trúc 2 cột (không bị rớt về CSS `float: 50%; zoom: 1.34`).<br>- `Math.abs(rectCdAfter.x - rectCdBefore.x) <= 4` và `Math.abs(rectCdAfter.y - rectCdBefore.y) <= 4`. | PASS (`f8f0b13464ee` · `LP-UI-08`) |
| **LP13-S04-TC002** | Di chuyển `Countdown` trong cặp `Countdown + LeadForm` không làm vỡ hoặc làm nhảy `LeadForm` | **P0** | `FX-LP-REG-PAIR` tại `1440×900`. Đo `rectFormBefore` của `lp13_form`. | 1. Kéo `lp13_cd` dịch `(dx = +25, dy = +35)` rồi thả chuột.<br>2. Đo lại `rectFormAfter` của `lp13_form`. | - `lp13_form` giữ nguyên vị trí và chiều rộng (`deltaX <= 4`, `deltaY <= 4`, `deltaW <= 4`). | PASS (`f8f0b13464ee` · `LP-UI-09`) |
| **LP13-S04-TC003** | Kéo lớn/nhỏ (Resize) cả `LeadForm` lẫn `Countdown` sau khi di chuyển không gây nhảy trục X | **P1** | Sau khi đã di chuyển `lp13_form` và `lp13_cd`. | 1. Kéo tay cầm `se` của `lp13_form` thêm `(+60, +40)` → thả.<br>2. Kéo tay cầm `w` của `lp13_cd` thu hẹp `(+40, 0)` → thả. | - Cạnh đối diện neo chắc (kéo `se` giữ nguyên `left/top`; kéo `w` giữ nguyên `right`).<br>- Không có bước nhảy ngang bất thường (`err <= 8px`). | Chưa chạy |
| **LP13-S04-TC004** | Chuyển khung thiết bị sang Tablet (`768px`) và Mobile (`375px`) sau khi di chuyển cặp `Countdown + LeadForm` | **P1** | Đã di chuyển `lp13_form` và `lp13_cd` trên Desktop `1440px`. | 1. Bấm chuyển viewport sang Tablet (`768px`) rồi Mobile (`375px`).<br>2. Đo tràn ngang (`scrollWidth - clientWidth`) và kiểm tra 2 khối hiển thị đủ.<br>3. Chuyển lại Desktop (`1440px`). | - Tại `768px` và `375px`: tràn ngang `= 0px`, 2 khối xếp dọc gọn gàng, mọi input/nút form bấm được.<br>- Quay về Desktop: vị trí đã kéo trên Desktop vẫn giữ nguyên không bị ghi đè. | PASS (`f8f0b13464ee` · `LP-UI-10`) |

---

### LP13-S05. Undo / Redo 1 bước, Autosave & Reload Persistence

| Mã case | Tên case | Ưu tiên | Điều kiện trước & Input cụ thể | Các bước thực hiện | Kết quả mong đợi (Expected Oracle) | Trạng thái thực thi |
|---|---|---|---|---|---|---|
| **LP13-S05-TC001** | Bấm mũi tên **Undo đúng 1 lần** sau khi di chuyển `LeadForm` trả về nguyên trạng | **P0** | `FX-LP-REG-PAIR`. Ghi `rectForm0` và `rectCd0`. | 1. Di chuyển `lp13_form` `(+50, +60)` → thả chuột, chờ 150ms (qua khung `rAF` của `fitSectionToContent`).<br>2. Click `[data-lp-toolbar-btn="undo"]` **đúng 1 lần**. | - `lp13_form` trở về đúng `rectForm0` (`delta <= 2px`) chỉ sau **1 click Undo**.<br>- Không bị kẹt bước phụ `minHeight` và không còn style inline rác. | PASS (`f8f0b13464ee` · `LP-UI-08`) |
| **LP13-S05-TC002** | Bấm mũi tên **Undo đúng 1 lần** sau khi di chuyển `Countdown`, sau đó bấm **Redo 1 lần** | **P0** | `FX-LP-REG-PAIR`. Ghi `rectCd0`. | 1. Di chuyển `lp13_cd` `(+40, +50)` → thả, ghi `rectCd1`.<br>2. Click Undo 1 lần → đo `rectAfterUndo`.<br>3. Click Redo 1 lần → đo `rectAfterRedo`. | - `rectAfterUndo` khớp `rectCd0` (`<= 2px`).<br>- `rectAfterRedo` khớp `rectCd1` (`<= 2px`). | PASS (`f8f0b13464ee` · `LP-UI-09`) |
| **LP13-S05-TC003** | Autosave lưu đúng tọa độ mới của `LeadForm` & `Countdown` và giữ nguyên sau khi Reload | **P1** | Đã di chuyển cả `lp13_form` và `lp13_cd`. | 1. Chờ autosave hoặc bấm nút Lưu (`[data-lp-toolbar-btn="save"]`).<br>2. Kiểm tra payload `draftSpec` gửi lên API.<br>3. Reload trang builder với `draftSpec` vừa lưu và đo lại `rect`. | - Payload chứa tọa độ hợp lệ (không `NaN`, không vượt biên).<br>- Sau reload, vị trí và kích thước của cả `LeadForm` và `Countdown` khớp trước reload (`<= 4px`). | Chưa chạy |
| **LP13-S05-TC004** | Chuỗi thao tác kết hợp (Chọn Form → Kéo → Resize → Chọn Countdown → Kéo → Undo ×3 → Redo ×2) sạch lỗi runtime | **P1** | `FX-LP-REG-PAIR` gắn listener bắt `console.error` và `pageerror`. | 1. Thực hiện lần lượt toàn bộ chuỗi thao tác trên.<br>2. Thu thập danh sách lỗi trình duyệt và kiểm tra trạng thái cuối. | - `consoleErrors = []`, `pageErrors = []`.<br>- Nút Undo/Redo không bị che bởi Inspector và phản hồi đúng trạng thái `disabled/enabled`. | Chưa chạy |

---

## 3. Lộ trình thực thi & Tích hợp Test Lab

1. **Giai đoạn 1 (Sửa mã nguồn theo `FIX-1..6`)**: Chỉnh `landing-page-registration-layout.css`, `landing-page-element-vertical-toolbar.tsx`, `landing-page-free-drag.tsx`, `landing-page-renderer.tsx`, `landing-page-countdown.tsx`.
2. **Giai đoạn 2 (Tự động hóa P0 trong Test Lab)**:
   - Bổ sung fixture `FX-LP-REG-PAIR` (gồm cặp `Countdown + LeadForm` trong `agency-portfolio-v2` / `registration-row`) vào `scripts/test-lab/landing-page-ui-build.cjs` và thêm các case `LP-UI-08`, `LP-UI-09`, `LP-UI-10` vào `scripts/test-lab/landing-page-ui-worker.cjs` (phủ toàn bộ P0 của `LP13-S01`, `LP13-S02`, `LP13-S03`, `LP13-S04`, `LP13-S05`).
   - Chạy kiểm chứng qua `node scripts/test-lab/run.cjs landing-page-ui` và `node scripts/test-lab/run.cjs landing-page-unit`, xác nhận **PASS + cleanup PASS** trên báo cáo web Test Lab (`http://127.0.0.1:4318`).
