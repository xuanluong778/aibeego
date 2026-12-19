# LP13: Flow sửa lỗi di chuyển & khung chọn Form liên hệ (`LeadForm`) và Đồng hồ đếm ngược (`Countdown`) trong Builder

- **Nhóm:** D. Landing Page Builder (Visual Editor)
- **Mức ưu tiên:** P0 (lỗi tương tác cốt lõi gây vỡ bố cục và khóa thao tác người dùng)
- **Route giao diện:** `/landing-pages/builder/[id]`
- **Liên kết Test Design & Test Cases:** [LP13-builder-di-chuyen-leadform-countdown-test-suites.md](../suites/LP13-builder-di-chuyen-leadform-countdown-test-suites.md)
- **Flow liên quan:** [LP03](LP03-builder-chinh-sua-phan-tu.md), [LP04](LP04-builder-section-hang-cot.md), [LP05](LP05-luu-autosave-xuat-ban.md), [TD-024](../../../review-code/Test-Design/flows/TD-024-chinh-sua-visual-builder-free-drag-frame-row-move-color-picker.md)
- **Ngày phân tích đối chiếu mã nguồn:** 17/12/2026

---

## 1. Phân tích nguyên nhân gốc theo mã nguồn (Root Cause Analysis)

Đối chiếu ảnh thực tế (cụm **Đồng hồ đếm ngược** bên trái + **Form liên hệ "Trao đổi dự án"** bên phải trên nền mẫu `agency-portfolio-v2` / cặp `data-lp-registration-row`) với mã nguồn hiện tại của Builder:

### Lỗi Bước 1 — Bấm nút Di chuyển trên toolbar của Form liên hệ làm khung Resize Handles phình to bất thường

1. **Xung đột `!important` khi chuyển `[data-lp-block-id]` sang `position: absolute` bên trong `[data-lp-registration-grid]`**
   - Vị trí mã nguồn:
     - [landing-page-registration-layout.css](../../../apps/web/src/components/landing-pages/landing-page-registration-layout.css#L20-L28)
     - [landing-page-free-drag.tsx](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1682-L1695) và [L1897-L1904](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1897-L1904)
     - [landing-page-element-vertical-toolbar.tsx](../../../apps/web/src/components/landing-pages/landing-page-element-vertical-toolbar.tsx#L579-L587)
   - Cơ chế gây lỗi:
     - Khi đang chọn ở cấp `Section LeadForm` (`element: 'section'`, badge cam `Section LeadForm`), `isLeadFormSection = true` kích hoạt kéo tự do (`mode: 'absolute'`) trên phần tử ngoài `[data-lp-block-id]`.
     - Trong `startSession`, `el.style.position = 'absolute'` và `el.style.width = "${dragW}px"` được gán lên `[data-lp-block-id]`.
     - Tuy nhiên, rule CSS:
       ```css
       [data-lp-registration-grid] > [data-lp-block-slot] > [data-lp-block-id] {
         width: 100% !important;
         max-width: 100% !important;
       }
       ```
       dùng `!important` nên **ghi đè inline `el.style.width`**. Vì `[data-lp-block-id]` vừa trở thành `position: absolute`, `width: 100% !important` không còn tính theo cột grid 50% (~580px) nữa mà phình theo `containing block` ngoài cùng (`[data-lp-canvas-root]` ~1200–1440px).
     - Kết quả: Khung cam `Section LeadForm` + 8 nút tròn `FreeTransformChrome` bung phình gần gấp đôi, đè ngang lên `Countdown` bên trái và tràn vượt đường biên safe-area bên phải.
2. **Tách cặp `isRegistrationPair` đột ngột khi đổi `positionMode: 'free'`**
   - Vị trí mã nguồn: [landing-page-registration-layout.ts](../../../apps/web/src/components/landing-pages/landing-page-registration-layout.ts#L4-L16) (`block.positionMode !== 'free'`).
   - Khi một trong hai khối (`Countdown` hoặc `LeadForm`) chuyển sang `positionMode: 'free'`, `isRegistrationPair` trả `false`, làm mất wrapper `[data-lp-registration-row]`. Các rule CSS legacy (`--lp-registration-float`, `width: 50%`, `zoom: 1.34`) trong `customCss` của bản nháp cũ lập tức tái kích hoạt, làm khung cả 2 khối biến dạng.
3. **Bấm ở cấp `Section LeadForm` thay vì `ElementChrome` của Form Card (`AgencyPortfolioBlock`)**
   - Vị trí mã nguồn: [landing-page-agency-portfolio-blocks.tsx](../../../apps/web/src/components/landing-pages/landing-page-agency-portfolio-blocks.tsx#L606-L623) và [landing-page-agency-portfolio.css](../../../apps/web/src/components/landing-pages/landing-page-agency-portfolio.css#L729-L745).
   - `section.form-section` có `padding: 56px 0 64px` + `.container` + `.form-wrap (max-width: 680px)`. Khi khung chọn bám vào `SelectableShell` thay vì khung card `[data-lp-free-id="${blockId}::__element:form"]`, đường viền Resize Handles bao luôn cả khoảng trống thừa quanh section.

---

### Lỗi Bước 2 — Kéo di chuyển phần tử bị nhảy lung tung không theo con trỏ

1. **Kẹp `maxX0 = Math.max(0, surfaceCss.width - dragW)` về `0` khi khung bị phình**
   - Vị trí mã nguồn: [landing-page-free-drag.tsx](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1891-L1894).
   - Khi `dragW` bị `width: 100% !important` hoặc `box.width` đầy trang ép gần bằng `surfaceCss.width`, `maxX0` giảm về `0` → `originX` bị kéo giật về `0` (sát mép trái), làm phần tử nhảy phăng sang trái đè lên `Countdown` ngay khi bắt đầu kéo.
2. **Lệch `containing block` giữa `surfaceEl` và `offsetParent` thực tế**
   - Vị trí mã nguồn: [landing-page-registration-layout.css](../../../apps/web/src/components/landing-pages/landing-page-registration-layout.css#L2-L8) (`container-type: inline-size`) và [landing-page-free-drag.tsx](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1682-L1712).
   - Khi `surfaceEl` được resolve lên `[data-lp-canvas-root]` nhưng phần tử `absolute` thực tế lại tham chiếu một `offsetParent` khác (ví dụ container có `transform`/`container-type`), `left/top` viết theo tọa độ `canvas-root` sẽ bị cộng lệch thêm tọa độ của `offsetParent`.
3. **Vòng lặp hồi tiếp `baseLeft / baseTop` + không đọc CSS `zoom` trong `readCanvasPointerScale`**
   - Vị trí mã nguồn: [landing-page-free-drag.tsx](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L861-L890) và [L1483-L1527](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1483-L1527).
   - `readCanvasPointerScale` chỉ tính `transform: matrix(...)`, **không** đọc CSS `zoom` (mẫu đăng ký cũ có `zoom: 1.34`). Khi `applyMove` đọc lại `rNow = readRect(...)` mỗi frame cùng lúc `applyParentSectionLiveFit(visual)` thay đổi chiều cao/reflow section cha, `sess.baseLeft` / `sess.baseTop` bị tính lệch liên hoàn → phần tử nhảy giật không kiểm soát theo chuột.
4. **Nhảy bật sau khi thả chuột (`resolveDropOverlap` & `reflowFreeSectionsAfterChange`)**
   - Vị trí mã nguồn: [landing-page-free-drag.tsx](../../../apps/web/src/components/landing-pages/landing-page-free-drag.tsx#L1205-L1207), [landing-page-builder.tsx](../../../apps/web/src/components/landing-pages/landing-page-builder.tsx#L5717-L5724).
   - Khi nhả chuột trong vùng có `[data-lp-non-overlap="1"]` hoặc chuyển trạng thái `registration-row`, hệ thống tự đẩy lệch tọa độ ngay sau `pointerup`, tạo cảm giác thả một nơi nhưng phần tử văng sang nơi khác.

---

### Lỗi Bước 3 — Đồng hồ đếm ngược (`Countdown`) không di chuyển được khi bấm nút Di chuyển của `Section Countdown` ở toolbar

1. **Toolbar dọc chặn hoàn toàn `beginElementDrag` với `Section Countdown`**
   - Vị trí mã nguồn: [landing-page-element-vertical-toolbar.tsx](../../../apps/web/src/components/landing-pages/landing-page-element-vertical-toolbar.tsx#L579-L610) và [L720-L746](../../../apps/web/src/components/landing-pages/landing-page-element-vertical-toolbar.tsx#L720-L746).
   - Hiện tại chỉ có ngoại lệ duy nhất cho `LeadForm`:
     ```ts
     const isLeadFormSection =
       displayTarget.element === 'section' &&
       Boolean(document.querySelector(`[data-lp-block-id="..."][data-lp-block-type="LeadForm"]`));
     const isSectionReorder = isSectionLevelElement(displayTarget.element) && !isLeadFormSection;
     ```
   - Khi người dùng chọn `Section Countdown` (`data-lp-block-type="Countdown"`, `element: 'section'`), `isLeadFormSection` là `false` → **`isSectionReorder = true`**.
   - Khi bấm giữ nút Di chuyển (`[data-lp-vertical-tool="move"]`), `onPointerDown` gặp `if (isSectionReorder) return;` nên **KHÔNG gọi `beginElementDrag`**, đồng thời bỏ qua cả nhánh fallback `beginSectionRowMove` (dòng 691).
   - Nút Move chỉ còn cơ chế HTML5 `draggable` (`LP_BLOCK_MIME`), vốn **chỉ đổi thứ tự dọc giữa 2 section khác nhau** khi thả trúng `onDrop` của một `SelectableShell` khác — hoàn toàn **không di chuyển tự do được** trên canvas, không di chuyển được trong `registration-row`, và nếu thả ra vùng trống hoặc kéo ngang thì đứng yên 100%.
2. **Cụm đồng hồ `LandingPageCountdownLive` không có `ElementChrome` chung & lệch khóa `freeId` của từng ô số**
   - Vị trí mã nguồn: [landing-page-renderer.tsx](../../../apps/web/src/components/landing-pages/landing-page-renderer.tsx#L4435-L4440), [landing-page-countdown.tsx](../../../apps/web/src/components/landing-pages/landing-page-countdown.tsx#L50-L92), [landing-page-element-vertical-toolbar.tsx](../../../apps/web/src/components/landing-pages/landing-page-element-vertical-toolbar.tsx#L620-L636).
   - Cụm 4 ô (`14 NGÀY | 13 GIỜ | 15 PHÚT | 02 GIÂY`) không được bọc trong một `ElementChrome` chung (`element="countdown-clock"` hoặc `data-lp-free-id="${blockId}::__element:countdown"`), nên người dùng không thể kéo cả cụm đồng hồ như 1 phần tử độc lập bên trong section.
   - Với từng ô lẻ (`CountdownCellChrome`), `data-lp-free-id` dùng `${blockId}::countdownCell:${label}` (chữ HOA: `NGÀY`), trong khi `displayTarget` lại là `{ element: 'countdown:ngày', field: undefined }` (chữ thường, prefix `countdown:`), làm `freeIdCandidates` ở toolbar dọc trượt toàn bộ danh sách ưu tiên đầu.

---

## 2. Flow chuẩn mục tiêu để sửa triệt để cả 3 lỗi

### 2.1. Sơ đồ quyết định & điều phối kéo thả (Unified Drag Dispatch Flow)

```mermaid
flowchart TD
    A["Người dùng chọn đối tượng trên Canvas"] --> B{"Loại target được chọn?"}

    B -->|"LeadForm Card (element=form)"| C["Khung chọn bám chặt ElementChrome (__element:form)"]
    B -->|"Section LeadForm (element=section)"| D{"LeadForm đang nằm trong Registration Row?"}
    B -->|"Section Countdown (element=section)"| E{"Chế độ di chuyển trên Toolbar?"}
    B -->|"Cụm Đồng hồ (element=countdown)"| F["Khung chọn bám ElementChrome (__element:countdown)"]
    B -->|"Ô số lẻ (countdown:ngày/giờ/phút/giây)"| G["Resolve đúng freeId: blockId::countdownCell:LABEL"]

    D -->|"Có (cạnh Countdown)"| C
    D -->|"Không (độc lập)"| H["Khóa width theo painted rect thực tế; bỏ !important override"]

    E -->|"Kéo từ Vertical Toolbar Move"| I{"Section đang ở free / registration-row / Countdown?"}
    I -->|"Có"| J["Bật Pointer Free-Drag chuẩn (offset trong row hoặc absolute trên canvas-root)"]
    I -->|"Section flow toàn chiều rộng khác"| K["Reorder section có preview bám chuột hoặc chuyển Free-Drag rõ ràng"]

    C --> L["Start Drag Session (Unified Coordinate Engine)"]
    F --> L
    G --> L
    H --> L
    J --> L

    L --> M["Đọc rect & scale tổng hợp (CSS transform * CSS zoom)"]
    M --> N["Khóa width/height bằng đúng kích thước hiển thị (delta <= 2px)"]
    N --> O["PointerMove: dx, dy quy đổi theo surfaceEl == offsetParent thực tế"]
    O --> P["Clamp mượt theo vùng hợp lệ, KHÔNG nhảy về 0, KHÔNG reflow hồi tiếp"]
    P --> Q{"Kết thúc thao tác?"}
    Q -->|"PointerUp"| R["Commit 1 bước History duy nhất + merge fitSectionToContent"]
    Q -->|"Escape / PointerCancel / Blur"| S["Rollback về originalStyle & tọa độ cũ (0 rác DOM)"]
```

### 2.2. Sơ đồ tuần tự (Sequence Flow) cho thao tác Di chuyển & Undo chuẩn

```mermaid
sequenceDiagram
    participant U as Người dùng
    participant TB as Vertical Toolbar
    participant FD as Free-Drag Engine
    participant DOM as Canvas / Registration Grid
    participant B as LandingPageBuilder (State & History)

    U->>DOM: 1. Click chọn LeadForm hoặc Countdown
    DOM-->>TB: 2. Anchor bám đúng khung phần tử (không lấy padding thừa)
    U->>TB: 3. PointerDown nút Di chuyển (Move)
    TB->>FD: 4. Resolve đúng freeId ưu tiên (__element:form / __element:countdown / blockId)
    FD->>DOM: 5. Đo rect hiện tại + scale hiệu dụng (transform × zoom)
    Note over FD,DOM: Giữ nguyên width/height đo được; disable rule width:100%!important khi đang kéo
    loop Mỗi khung hình PointerMove
        U->>FD: 6. Di chuyển chuột (clientX, clientY)
        FD->>FD: 7. Tính (dx, dy) trên đúng offsetParent, áp snap + clamp không giật
        FD->>DOM: 8. Cập nhật translate3d / left-top trực tiếp (không gây vòng lặp reflow)
        FD-->>TB: 9. Phát sự kiện lp-free-drag-frame để toolbar bám sát
    end
    U->>FD: 10. PointerUp (Thả chuột)
    FD->>B: 11. onCommit(freeLayout) -> pushHistory 1 bước duy nhất
    B->>DOM: 12. Đồng bộ spec + fitSectionToContent(mergeLastHistory=true)
    Note over DOM: Giữ nguyên vị trí vừa thả (sai số <= 2px), không tách vỡ cặp Countdown + LeadForm
    U->>B: 13. Bấm mũi tên Undo (1 lần)
    B->>FD: 14. markHistoryRestored() + dọn style inline thừa
    B->>DOM: 15. Khôi phục chính xác vị trí & kích thước ban đầu
```

---

## 3. Đặc tả kỹ thuật các điểm cần sửa trong code (Fix Specification)

| Hạng mục | File mục tiêu | Thay đổi bắt buộc | Mục tiêu kiểm chứng |
|---|---|---|---|
| **FIX-1 (Bước 1)** | `landing-page-registration-layout.css` | Đổi selector `[data-lp-registration-grid] > [data-lp-block-slot] > [data-lp-block-id]` thành `:not([data-lp-free-dragging="1"]):not([data-lp-position-mode="free"])` và đảm bảo không ghi đè `width` bằng `!important` lên phần tử đang kéo/đã resize. | Bấm Move không phình khung Resize Handles (`|W_drag - W_before| <= 4px`). |
| **FIX-2 (Bước 1)** | `landing-page-element-vertical-toolbar.tsx` + `landing-page-agency-portfolio-blocks.tsx` | Với `LeadForm` nằm trong `registration-row` hoặc `AgencyPortfolio`, ưu tiên `freeId = ${blockId}::__element:form` (chế độ `offset`) khi bấm Move từ cả `form` lẫn `Section LeadForm`, giữ nguyên lưới 2 cột cha không bị sập. | Không vỡ cặp 2 cột `Countdown + LeadForm`, khung cam ôm sát card form. |
| **FIX-3 (Bước 2)** | `landing-page-free-drag.tsx` | (a) Trong `readCanvasPointerScale`, nhân thêm hệ số CSS `zoom` tích lũy của tổ tiên.<br>(b) Với `absolute` mode, đồng bộ `surfaceEl` với `el.offsetParent` thực tế (hoặc nâng `containing block` về `[data-lp-canvas-root]`) trước khi tính `originX/originY`.<br>(c) Khi `mode === 'offset'`, đóng băng `baseLeft/baseTop` ổn định trong suốt gesture (chỉ bù phần cuộn scrollport, không tự cộng lệch do reflow `applyParentSectionLiveFit`).<br>(d) Không tự đẩy bật quá `8px` sau `pointerup` nếu người dùng cố ý thả ở vùng hợp lệ. | Kéo chuột đi `(+dx, +dy)` thì phần tử đi theo đúng `(+dx, +dy)` với sai số `<= 8px`, thả chuột đứng yên tại chỗ. |
| **FIX-4 (Bước 3)** | `landing-page-element-vertical-toolbar.tsx` | (a) Cho phép `Section Countdown` (`data-lp-block-type="Countdown"`) kích hoạt free-drag tương tự `LeadForm` khi bấm nút Move trên toolbar dọc (`isMovableWidgetSection`: `LeadForm` hoặc `Countdown`), không rơi vào nhánh chặn `isSectionReorder` chết.<br>(b) Trong `Countdown` có `sectionPlacement` trong hàng/cột, đảm bảo `beginSectionRowMove` luôn chạy được thay vì bị `if (isSectionReorder) return;` chặn trước.<br>(c) Bổ sung chuẩn hóa `freeIdCandidates` cho ô đếm ngược: ánh xạ `countdown:<unit>` → `${blockId}::countdownCell:<UNIT>` (không phân biệt hoa/thường qua DOM query `[data-lp-element-id]`). | Bấm nút Move trên `Section Countdown`, cụm đồng hồ hoặc ô số lẻ đều kéo di chuyển được ngay bằng chuột. |
| **FIX-5 (Bước 3)** | `landing-page-renderer.tsx` + `landing-page-countdown.tsx` | Bọc `<LandingPageCountdownLive>` (cả bản thường lẫn `CountdownLaunch`) trong `<ElementChrome blockId={cd.id} element="countdown" kind="box" handlers={canvas}>` (khi ở chế độ builder/public có layout) để người dùng có thể chọn & di chuyển/resize cả cụm 4 ô đồng hồ độc lập bên trong section, đồng thời giữ chọn riêng từng ô `NGÀY/GIỜ/PHÚT/GIÂY`. | Di chuyển được cả cụm đồng hồ đếm ngược mà không cần kéo cả section nền. |
| **FIX-6 (Undo & Persistence)** | `landing-page-builder.tsx` | Giữ cơ chế `fitSectionToContent(..., { mergeLastHistory: true })` và không làm rớt `isRegistrationPair` khi chỉ dịch `elementFreeLayouts` (`__element:form` / `__element:countdown`). | 1 lần bấm Undo hoàn tác đúng 1 bước kéo/resize; Reload giữ đúng vị trí. |

---

## 4. Điều kiện nghiệm thu (Definition of Done)

- Toàn bộ các case **P0** trong [LP13-builder-di-chuyen-leadform-countdown-test-suites.md](../suites/LP13-builder-di-chuyen-leadform-countdown-test-suites.md) được tự động hóa trên Playwright Chromium (cô lập bằng Test Lab `landing-page-ui`, `websiteWrites: false`) và đạt **PASS 100%** kèm xác nhận **cleanup: PASS**.
- Không hồi quy các case hiện có `LP-UI-01..07` và `landing-page-unit`.
