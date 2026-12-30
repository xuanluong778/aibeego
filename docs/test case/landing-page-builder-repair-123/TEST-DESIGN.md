# Sửa Builder lỗi1→2→3 — contract trước triển khai

Phạm vi sản phẩm: `landing-page-section-rows.ts`, `landing-page-add-components-panel.tsx`, `landing-page-element-add-overlay.tsx`; chỉ mở rộng nếu test chỉ ra nguyên nhân khác trong cùng lỗi và ghi rõ. Không sửa OAuth/App Review, API/DB website hoặc các tab khác. Chưa deploy local8080 trong kế hoạch này; UI nghiệm thu candidate source qua Chromium + fixture cô lập.

Mỗi mục: source fix → test chức năng/đối chứng → cleanup/baseline PASS → ghi gate → mới sửa mục sau. Có FAILED thì giữ kết quả, xử lý ở cùng mục, không sửa expected để đạt PASS. Dữ liệu test nằm trong bộ nhớ/browser fixture; không restore DB website. Server Test Lab4440.

## Mục1 — Preset bảo vệ cột khóa

Contract bảo thủ, thống nhất với custom-spans hiện có: khi Row có bất kỳ cột trực tiếp bị khóa, không áp preset hoặc đổi chế độ/số cột của Row đó. Giữ API xem/chọn/mở khóa. Guard Shared có hiệu lực cả khi callback đến muộn; UI disable preset/custom Apply và giải thích lý do.

| ID | Input | Expected |
| --- | --- | --- |
| FIX1-S01 | Tái sử dụng nguyên AUD-S04:6/6,c0locked,preset large-left | Spec không đổi; history0;6/6 |
| FIX1-S02 | Khóa c0/c1 lần lượt; preset8/4,3cột,1cột và Equal; có confirmReduce | Tất cả từ chối trước mutation; dữ liệu/ID/metadata nguyên vẹn |
| FIX1-S03 | Row con có cột cha khóa; host/Row khóa | Từ chối atomic, thông báo khóa |
| FIX1-S04 | Cả2cột mở khóa; preset8/4 | Vẫn đổi8/4, giữ ID/content/form/flowOrder |
| FIX1-UI01 | Mở preset Row6/6,c0khóa | Card/custom Apply disabled; lý do dễ hiểu; không có draft mutation |
| FIX1-UI02 | Row6/6không khóa; chọn large-left; Undo/Redo |8/4→6/6→8/4; vẫn thao tác được |

## Mục2 — D03 merge thứ tự hiệu lực

Contract: khi giảm cột, nội dung cột đích cũ đứng trước, rồi lần lượt nội dung các cột bị gộp theo thứ tự hiệu lực (native + explicit Element + nested Row). Không mất nội dung/ID; reparent Row con; không đổi thứ tự cột còn lại. Khóa mục1 tiếp tục có hiệu lực.

| ID | Input | Expected |
| --- | --- | --- |
| FIX2-S01 | Nguyên AUD-S03: native subheadline cột2, explicitX cột3;3→2 | subheadline trướcX |
| FIX2-S02 |4→1; cột1native headline + A, cột2 order B trước native subheadline, cột3Rowcon+X, cột4Y | Chuỗi hiệu lực cột1,cột2,cột3,cột4 nối đúng thứ tự; ID/owner/Rowcon hợp lệ |
| FIX2-S03 |3→2 explicit-only không flowOrder, và native-only; không confirm | Chưa confirm thì không đổi; confirm thì append đúng; cột1 không đổi |
| FIX2-UI01 | Nguyên input AUD-UI02; custom6-6, xác nhận; Undo/Redo/save/reload fixture | subheadline,X; Undo trở lại3cột; Redo/reload vẫn2cột đúng nội dung |

## Mục3 — Dấu+ không che resize

Contract: phần tử được chọn có resize handles thì hit-area dấu+ không trùng handle. Hover phần tử chưa chọn vẫn có một dấu+ theo cạnh; vẫn mở picker và chèn được. Không nâng z-index ứng dụng hoặc tắt collision guard. Gesture resize ẩn overlay tạm thời rồi khôi phục khi kết thúc/hủy.

- Chạy nguyên LP-UI-16: headline/subheadline/card, E/W/S và Undo, font/cạnh neo giữ theo oracle gốc, live/commit trong tolerance4px.
- Chạy8nhóm Flatsome hiện hành FLT01..08: Text mẫu188px, sidebar nhập, dấu+ một cạnh, card/Section và tìm/chèn Element.
- Nếu LP-UI-16 phát hiện lỗi khác sau khi đã tới được handle, dừng tại mục3 để phân tích; không nới tolerance hay đổi dữ liệu gốc.

Sau3mục: compile Shared, TypeScript noEmit, hồi quy directional8/layout7/native4/catalog4; ghi rõ layer fixture, chưa xác nhận provider/CRM/OAuth thật hoặc toàn bộ717/315case thiết kế. Báo cáo assertion và cleanup riêng, source ngoài whitelist + runtime58service phải giữ nguyên.

## Biến động môi trường ngoài patch

Trong mục1/2 phát hiện các chỉnh sửa đồng thời ở layout/dock/use-auth và Content Studio. Không do adapter/patch này tạo ra, không ghi đè/restore. Danh sách/hash quan sát giữ riêng tại `tmp/lp-builder-repair-123/concurrent-changes.json`. Không tuyên bố các file đó unchanged hoặc đã được kiểm thử bởi các gate Builder.

Run367e4d609ea8 có3assertion PASS nhưng cleanup FAILED vì nguồn ngoài Builder đổi giữa test. Giữ nguyên kết quả này. Recovery chỉ xác minh không có tài nguyên memory/DB tồn dư,58service không đổi và toàn bộ drift đã được đối chiếu thuộc danh sách ngoài patch; không đổi oracle chức năng hoặc đánh dấu lại run thành PASS. Sau recovery phải chạy lại gate mục2 trước khi sang3.

## Deploy local8080 được người dùng yêu cầu

Test Lab deploy4442; không dùng4441 đang phục vụ tác vụ Header Dock. Build từ context của image Flatsome đang chạy, xác minh3file base đúng hash trước sửa, overlay đúng3file có hash sau sửa đã nghiệm thu. Source khác trong context phải giống snapshot base. Không deploy API, worker, DB hoặc các sửa đồng thời khác.

Thứ tự: build1case → candidate Next thật13case → deploy Web-only1case → local8080 Next thật13case. Mỗi lượt chỉ đi tiếp sau test/cleanupPASS. Candidate/local13 gồm1artifact/buildID,2case cột khóa/preset,1merge/Undo/Redo/save/reload, nguyên LP-UI-16 và8Flatsome; giữ nguyên expected. UI dùng auth/API/autosave fixture không ghi DB website. Candidate container riêng, cleanup browser/container sau mỗi suite.

Deploy phải giữ nguyên envDigest, mounts/ports/network của Web;57service còn lại giống baseline. Health login/API health/ready200 và markerBUILD_ID phải đúng image. Có image rollback; lỗi health/invariant thì rollback Web, không restore DB. Sau deploy kiểm thực tế13case; có lỗi thì dừng xử lý/rollback, không đánh dấu hoàn tất.
