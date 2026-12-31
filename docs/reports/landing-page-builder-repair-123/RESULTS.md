# Kết quả sửa Builder lỗi1→2→3

**Cập nhật triển khai:** Đã đưa ba bản sửa lên [local 8080](http://localhost:8080), build `lpb-f34fd4c4-a021-4d7e-bcf0-b638a9641dcc`.
Candidate 13/13 và sau deploy 13/13 PASS, cleanup đều PASS; build và gate deploy cũng PASS.
Giữ bản Header Dock đã deploy, API và 57 dịch vụ còn lại. Xem [báo cáo triển khai và giới hạn kiểm thử](DEPLOY-LOCAL8080.md), [Test Lab 4442](http://127.0.0.1:4442).

Phần dưới lưu kết quả sửa nguồn tại thời điểm 2026-12-30T09:41:11.799Z, trước khi triển khai.
Cả3gate chức năng và cleanup PASS, theo đúng thứ tự trước khi sửa mục tiếp; tại thời điểm đó chưa deploy local8080.

| Mục | Thay đổi | Nghiệm thu |
| --- | --- | --- |
|1|Shared chặn preset khi có cột khóa; sidebar disable card/custom và giải thích|6/6 giữ nguyên; unlocked8/4 và Undo/Redo PASS|
|2|Nối thứ tự render hiệu lực native/Element/Rowcon trước khi gộp|3→2,4→1; ID/nội dung/parent; Undo/Redo/save/reload PASS|
|3|Tách hit-area dấu+ khỏi resize; ưu tiên handle và ẩn overlay khi resize|LP-UI-16 gốc PASS và8nhóm Flatsome PASS; không đổi oracle|

Nghiệm thu mới nhất: **44 nhóm/case PASS** trong12suite; tất cả cleanup PASS. Đây không phải717/315case thiết kế.

| Suite mới nhất | Run / báo cáo web | PASS | FAILED | Cleanup |
| --- | --- | ---: | ---: | --- |
|lp-fix1-source|[68a1337c3fce](http://127.0.0.1:4440/api/runs/68a1337c3fce/summary)|4|0|PASS|
|lp-fix1-ui|[96db233a83dd](http://127.0.0.1:4440/api/runs/96db233a83dd/summary)|2|0|PASS|
|lp-fix2-source|[2d03356c1755](http://127.0.0.1:4440/api/runs/2d03356c1755/summary)|3|0|PASS|
|lp-fix2-ui|[db15fe0aa4f1](http://127.0.0.1:4440/api/runs/db15fe0aa4f1/summary)|1|0|PASS|
|lp-fix3-ui|[42e5aee455ab](http://127.0.0.1:4440/api/runs/42e5aee455ab/summary)|1|0|PASS|
|lp-flatsome-typecheck|[a13d4b741ea3](http://127.0.0.1:4440/api/runs/a13d4b741ea3/summary)|1|0|PASS|
|lp-rows-compile|[e6197b739b4a](http://127.0.0.1:4440/api/runs/e6197b739b4a/summary)|1|0|PASS|
|lp-rows-directional|[dc6cc7690a94](http://127.0.0.1:4440/api/runs/dc6cc7690a94/summary)|8|0|PASS|
|lp-repair-flatsome-ui|[0e0c1c5b10f7](http://127.0.0.1:4440/api/runs/0e0c1c5b10f7/summary)|8|0|PASS|
|lp-repair-layout-ui|[8122a246e848](http://127.0.0.1:4440/api/runs/8122a246e848/summary)|7|0|PASS|
|lp-repair-native-ui|[5f1cc773aa91](http://127.0.0.1:4440/api/runs/5f1cc773aa91/summary)|4|0|PASS|
|lp-rows-catalog|[5dfe1982bc38](http://127.0.0.1:4440/api/runs/5dfe1982bc38/summary)|4|0|PASS|

## Lịch sử không che lỗi

- Run367e4d609ea8:3assertion chức năng PASS, cleanup ban đầu FAILED do source ngoài patch đổi đồng thời. Đã đối chiếu/ghi riêng drift, recovery cleanup PASS; giữ statusFAILED. Gate2 chỉ đi tiếp sau run43499f2873ac PASS+cleanupPASS và UI PASS. Không restore DB.
- Run528e03ea8452:FLT07 FAILED vì bản sửa đầu làm mất dấu+ ở mép Text đang chọn. Đã sửa trong mục3, giữ nguyên oracle; resize và Flatsome chạy lại PASS.

## Phạm vi và giới hạn

- Bản sửa chỉ đụng3file sản phẩm dưới đây. Chỉ thêm adapter/docs/evidence cho kiểm thử. Không sửa API/OAuth/App Review/config/env/DB hoặc mã tab khác trong patch này.
  - [landing-page-section-rows.ts](<D:/Backup VPS/Backup new/aibeego/packages/shared/src/landing-page-section-rows.ts>)
  - [landing-page-add-components-panel.tsx](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-add-components-panel.tsx>)
  - [landing-page-element-add-overlay.tsx](<D:/Backup VPS/Backup new/aibeego/apps/web/src/components/landing-pages/landing-page-element-add-overlay.tsx>)
- Có23file ngoài patch thay đổi đồng thời (gồm layout/dock, Content Studio và Builder integration). Chúng được giữ nguyên, ghi hash riêng trongVERIFICATION.json; không tuyên bố chúng unchanged hoặc đã được test bởi lượt này.
-58service cố định giữ nguyên so với đầu tác vụ. Không deploy/build production, không ghi/restore DB website; chỉ giữ Test Lab4440 để xem báo cáo.
- UI dùng candidate source+Chromium và fixture API/auth/autosave; chưa nghiệm thu bản Nextproduction chứa các sửa này trên8080, provider thật, CRM thật, thiết bị thật hay toàn bộ717/315case thiết kế. Không sửa lỗi4..7 ngoài phạm vi yêu cầu.

[Test Design](../../test%20case/landing-page-builder-repair-123/TEST-DESIGN.md) · [Bằng chứng và toàn bộ lịch sử](VERIFICATION.json) · [Input/expected/actual từng case](CASE-LEDGER.json) · [Đối chiếu3file sửa](OWNED-CHANGES.diff) · [Test Lab](http://127.0.0.1:4440)
