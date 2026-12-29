# Kết quả thu gọn phần dư & tăng chiều cao khung Xem đề xuất Sidebar AI Landing Page

- **Ngày hoàn tất:** 28/12/2026
- **Hợp đồng kiểm thử chốt trước sửa:** [TEST-DESIGN.md](./TEST-DESIGN.md)
- **Test Lab chuyên biệt:** `http://127.0.0.1:4412` (`node scripts/test-lab/lp-ai-sidebar-height-server.cjs`)
- **Bản local đã triển khai:** `http://localhost:8080` (`aibeego-web:lp-ai-sidebar-height-20261228-local`, Build ID `lpb-36e0cf51-fd3a-414d-a901-e575f2f5ddf7`)

## 1. Tóm tắt thay đổi giao diện (chỉ giới hạn 2 file Landing Page AI)

Chỉ sửa đúng 2 file:
- `apps/web/src/components/landing-pages/landing-page-template-content-dialog.tsx`
- `apps/web/src/components/landing-pages/landing-page-template-content.css`

Các hạng mục thu gọn & mở rộng vùng đọc ở bước **2 · Xem đề xuất** (`data-view="review"`):
1. **Thu gọn hoàn toàn khối giới thiệu dư trên Header bước 2:** Ẩn nhãn `NỘI DUNG CHO MẪU`, tiêu đề lớn `Để AI viết, bạn chỉ cần duyệt.` và 2 dòng mô tả khi sang bước `Xem đề xuất` (vẫn giữ nguyên đầy đủ ở bước `1 · Thông tin`). Đưa ngữ cảnh `Thương hiệu · Dịch vụ` lên chung một hàng với thanh chuyển bước, giảm chiều cao header từ **`186.6px` xuống `39px`** (`33px` trên mobile).
2. **Mở rộng khung Dialog & thu gọn thanh Top Bar:** Giảm khoảng hở ngoài Dialog từ `inset: 2vh 1.5vw` xuống `6px 10px` và thu gọn Top Bar từ `60px` xuống `44px` (`36px` trên mobile).
3. **Thu gọn các khối trạng thái đầu danh sách đề xuất:**
   - Thẻ trạng thái `.lp-template-ai-ready` chuyển thành một dòng `<details>` gọn (`32.2px` thay vì `95.5px`), bấm `Chi tiết` vẫn xem đủ thống kê số hộp và vị trí hợp lệ.
   - Gộp dòng `Thương hiệu · Dịch vụ` trùng lặp trong vùng cuộn lên thanh bước, thu gọn khoảng đệm của thẻ `Nội dung cần rà soát`, `Nội dung giữ nguyên` (`20.8px`) và các nhóm hộp/ô nhập.
4. **Thu gọn thanh Footer cố định `[data-apply-footer]`:**
   - Giảm chiều cao các nút, gộp `Phạm vi` và ghi chú `Áp dụng vào bản nháp. Không tự xuất bản.` trên cùng một hàng đáy.
   - Chiều cao footer giảm xuống **`105.6px`** ở trạng thái thường/đã duyệt và **`162.5px`** khi hiện đồng thời cảnh báo + nút `Duyệt thay thế toàn trang & ẩn demo thiếu dữ kiện`.

### So sánh số đo thực tế tại `1366×768` (màn hình laptop phổ biến)

| Thành phần | Trước khi sửa (`16bc36038246`) | Sau khi sửa — Chưa duyệt toàn trang (`850d28d77b26`) | Sau khi sửa — Thường / Đã duyệt (`850d28d77b26`) |
|---|---:|---:|---:|
| Chiều cao Dialog | `737.3px` | `756.0px` | `756.0px` |
| Header Sidebar phải | `186.6px` | **`39.0px`** | **`39.0px`** |
| Thẻ trạng thái đề xuất | `95.5px` | **`32.2px`** | **`32.2px`** |
| Footer cố định `[data-apply-footer]` | `177.3px` – `245px` | **`162.5px`** | **`105.6px`** |
| **Khung cuộn đề xuất `[data-panel-scroll]`** | `~235px` – `311.4px` (`30–40.5%`) | **`507.5px` (`66.1%` viewport)** | **`564.4px` (`73.5%` viewport)** |
| Số trường hiển thị trọn vẹn cùng lúc | `0` – `1` trường | **`3` – `4` trường** | **`3` – `4` trường** |

Trên các độ phân giải khác (trạng thái thường / đã duyệt trên Next.js production `localhost:8080`):
- `1917×1080`: `[data-panel-scroll]` cao **`876.4px`** (`81.1%` viewport).
- `1440×900`: `[data-panel-scroll]` cao **`696.4px`** (`77.4%` viewport).
- `1280×720`: `[data-panel-scroll]` cao **`516.4px`** (`71.7%` viewport; `459.5px` / `63.8%` khi chưa duyệt toàn trang).
- `768×1024`: `[data-panel-scroll]` cao **`778.4px`** (`76.0%` viewport).
- `390×844`: `[data-panel-scroll]` cao **`612.4px`** (`72.6%` viewport; `577.8px` / `68.5%` khi chưa duyệt toàn trang).
- `320×568`: `[data-panel-scroll]` cao **`320.4px`** (`56.4%` viewport; `301.8px` / `53.1%` khi chưa duyệt toàn trang).

## 2. Kết quả kiểm thử tại Test Lab (tách riêng chức năng & cleanup)

| Suite | Test Lab | Lượt chạy cuối | Case/Nhóm | Assertions | Kết quả | Cleanup |
|---|---|---|---:|---:|---|---|
| `lp-ai-sidebar-height-source` | `:4412` | `62513be49b6a` | 5/5 | 21 | **PASS** | **PASS** |
| `lp-ai-sidebar-height-local` | `:4412` | `850d28d77b26` | 3/3 | 11 | **PASS** | **PASS** |
| `lp-ai-sidebar-typecheck` | `:4401` | `506ef5b80605` | 1/1 | 1 | **PASS** | **PASS** |
| `lp-ai-sidebar-complete-ui` | `:4401` | `e61b53eaf379` | 17/17 | 51 | **PASS** | **PASS** |
| `lp-ai-p001-ui` | `:4401` | `5938693510a3` | 3/3 | 11 | **PASS** | **PASS** |
| `lp-ai-p002-ui` | `:4401` | `72380af4cc50` | 3/3 | 8 | **PASS** | **PASS** |
| `lp-ai-existing-ui` | `:4401` | `8d1e4dcfb9a4` | 1/1 | 7 | **PASS** | **PASS** |
| `lp-ai-preview-viewport-source` | `:4403` | `bd75895ee4a6` | 4/4 | 14 | **PASS** | **PASS** |
| `lp-ai-preview-viewport-local` | `:4403` | `6c8c610a59df` | 4/4 | 14 | **PASS** | **PASS** |

## 3. Lịch sử FAILED được giữ nguyên để truy vết

- `16bc36038246` (`cleanup: PASS`): Lượt đo baseline **trước khi sửa** — `LPSH-01` FAILED đúng kỳ vọng vì header bước `Xem đề xuất` cao `186.6px` và vùng cuộn chỉ đạt `311.4px` (`40.5%`).
- `e907057899b2` (`cleanup: PASS`): Lượt đầu sau sửa — `LPSH-01`, `LPSH-02` PASS trên 8 viewport, `LPSH-03` FAILED riêng ở `320×568` trạng thái chưa duyệt toàn trang; đã thu gọn thêm padding mobile `<= 560px` mà không hạ ngưỡng oracle.
- `bce4a1b9d8a9` (`cleanup: PASS`): `LPSH-01..04` PASS; `LPSH-05` dừng do dùng `git diff` chung trên working tree có sẵn thay đổi cũ; đã đổi sang đối chiếu SHA-256 theo baseline trước sửa `16bc36038246` (`9c5b8e4c96e2` PASS 5/5 + `cleanup: PASS`).
- `8934877d4400`: Bị tác vụ song song khác trong workspace cập nhật file ngoài vùng Landing Page đúng lúc đang chạy; đã xác nhận dọn tài nguyên qua endpoint `POST /api/runs/8934877d4400/cleanup` (`blockedRuns: 0`) và chạy lại `62513be49b6a` PASS 5/5 + `cleanup: PASS`.
- `d598bd44c1f1` (`cleanup: PASS`): Thiếu biến môi trường `BG_PLAYWRIGHT_MODULE` trước khi nạp `audit-dark-theme-ui.cjs` ở chế độ `local`; đã bổ sung đường dẫn package Playwright cô lập.

## 4. Triển khai, cô lập & Rollback

- Context build kế thừa trực tiếp bản `web` đang chạy trên local (`content-ads-p0-20261228`) và chỉ overlay đúng 2 file Landing Page AI; giữ nguyên các chỉnh sửa chưa phát hành của tác vụ khác trên workspace.
- Chỉ cập nhật container `marketingspa-web` (`sha256:96cc...` / `aibeego-web:lp-ai-sidebar-height-20261228-local`) và `apps/web/public/landing-page-builder-version.json` (`lpb-36e0cf51-fd3a-414d-a901-e575f2f5ddf7`), reload `marketingspa-nginx`. Toàn bộ 57 container khác (API, Worker, Postgres, Redis...), biến môi trường và cơ sở dữ liệu giữ nguyên (`tmp/lp-ai-sidebar-height-20261228-v2/verification.json`).
- **Rollback (chỉ web, không chạm DB):**
  `node scripts/test-lab/lp-ai-sidebar-height/local-release.cjs rollback`
- **Giới hạn minh bạch:** Các bộ test trên sử dụng Chromium thật và Next.js production thật với fixture auth/API/autosave cô lập (không ghi/restore DB website, không gọi LLM trả phí hay Meta thật); không quy đổi thành 618/688 case thiết kế tổng của Builder và chưa thay thế UAT người dùng thật.
