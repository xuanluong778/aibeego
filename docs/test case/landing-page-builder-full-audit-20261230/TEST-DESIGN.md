# Audit Builder 30/12/2026 — contract trước thực thi

Chỉ kiểm tra và lập báo cáo. Không sửa code sản phẩm, không build/deploy/publish, không ghi/restore DB website và không gọi AI/Meta trả phí. Được tạo adapter kiểm tra và tài liệu riêng cho lượt audit. Baseline nguồn/runtime tại `tmp/lp-builder-audit-20261230/baseline.json`.

Nguồn oracle: yêu cầu người dùng; Test Design Phase1/Phase2; canonical Row/Column; bản cập nhật Flatsome hiện hành. Giới hạn hiện hành250block, Equal1..12 và Grid12 tổng12; dấu+ hiện theo cạnh hover. Những test cũ còn80block hoặc đòi hiện4dấu+ đồng thời được giữ nguyên và phân loại khác contract, không tính là lỗi sản phẩm.

Mỗi suite chỉ chạy sau khi cleanup suite trước PASS. Vì đây là audit, suite độc lập có thể tiếp tục sau FAILED+cleanupPASS; không sửa lỗi sản phẩm trong lượt này. Assertion FAILED và cleanup là hai kết quả riêng. Test tạo dữ liệu dùng memory/browser/API fixture hoặc PostgreSQL tmpfs/network riêng.

## Test bổ sung xung đột source

| ID | Input cụ thể | Expected từ contract |
| --- | --- | --- |
| AUD-S01 | Row có flowOrder A,B; kéo B trước A | Renderer và dữ liệu cùng thứ tự B,A |
| AUD-S02 | flowOrder headline,A; chèn new trước A | headline,new,A |
| AUD-S03 | Cột2 chứa native subheadline; cột3 chứa ElementX có order; giảm3→2, xác nhận | Nội dung cột2 đứng trước X; không mất nội dung |
| AUD-S04 | Cột0 khóa, span6/6; apply preset8/4 qua command Builder | Không đổi spec, không tạo history; cột khóa giữ6 |
| AUD-S05 | meta.rowLayoutDisabled=true; sự kiện pointerup Row move A→sauB đến muộn | Không đổi spec/history theo D01 |
| AUD-S06 | Mở Row cạnh A; đổi sang picker Row của SectionB rồi Apply | Chỉ B thêm1Row; A không đổi |
| AUD-S07 | 250block; gọi13đường chèn hiện có | Mỗi đường từ chối atomic; không tạo block mới, không đổi spec/history |

Các phép này chạy hàm Shared thật hoặc command Builder trích AST; không thay bằng mô phỏng logic. Chỉ là bằng chứng source, cần phân biệt với mouse drag/UI thật. Các suite UI/HTTP hiện có được tái sử dụng và giữ oracle gốc; phần lỗi do harness/contract cũ ghi riêng.

## Phạm vi và giới hạn

## Bổ sung UI local và import trước khi chạy

| ID | Input cụ thể | Expected từ contract |
| --- | --- | --- |
| AUD-UI01 | Production8080; flowOrder A,B; kéo bằng chuột thật từ Move của B lên trước A | Có sự kiện drag thật; autosave và Canvas cùng B,A |
| AUD-UI02 | Hero có native headline cột1, native subheadline cột2, ElementX cột3; Apply custom 6-6 và xác nhận giảm cột | Cột2 render subheadline trước X |
| AUD-UI03 | Cột0 khóa6, cột1 span6; bấm preset large-left nếu nút cho bấm | Span vẫn6,6 |
| AUD-UI04 | Hero split-left native; tắt animation; ghi hình học inline; ẩn rồi hiện Row qua menu | Hình học khôi phục giống baseline |
| LP-UI-16 production | Chạy nguyên case resize hiện có trên bundle local; headline kéo E -100px, card -24px, W/S và Undo theo case gốc | Live/commit thay đổi trong tolerance4px; font không đổi; Undo khôi phục |
| AUD-PACK01 | ZIP native hợp lệ gồm manifest.json/template.json; 80block làm control, rồi81 và250block; parse bằng API module đang deploy, memory-only | Cả3pack được nhận theo giới hạn hiện hành250; control80phải hợp lệ |

UI chạy auth/API/autosave fixture; không ghi DB website. Nếu thao tác không đến được mục tiêu do locator cũ thì ghi harness gap, không suy ra lỗi sản phẩm. Case cũ không bị sửa expected sau khi chạy. Các case mới không thay thế những bước chưa đến được của suite cũ.

Ghi nhận adapter AUD-UI01 lượt đầu chọn inline headline nên toolbar chạy free move, không phát Row move. Lượt kiểm chứng sau chọn whole Element bằng cây Section trước khi kéo; input/order và expected B,A giữ nguyên. Lượt đầu vẫn giữ FAILED, không đổi thành PASS. Resize được phép chạy lại với cùng oracle để bổ sung log pointer hit-stack và liveWidth/CSS, vì nguyên nhân còn chưa xác định; không sửa DOM/CSS sản phẩm trong chẩn đoán.

Chẩn đoán bổ sung: screenshot kéo whole Element cho thấy dấu+ portal nằm đúng tâm mép trên đích. Adapter dùng điểm x35% cùng mép trước của A để xác minh drop trên nội dung, không vô tình thả lên nút+ x50%; expected vẫn B,A. Diagnostic resize dùng init script để giữ listener qua navigation của harness; hai lượt diagnostic cũ không thu được pointer log vì listener gắn trước navigation, không được coi là bằng chứng nguyên nhân.

## Phạm vi và giới hạn (tiếp)

Ma trận đánh giá gồm template/Blank/import/export; Section/Row/Column/Element; insert bằng click/popover/sidebar/drop; kéo flow/free/nested; resize/snap/zoom; khóa/ẩn/featureflag; text/media/HTML; Undo/Redo/group/clipboard; responsive; autosave/recovery/conflict/publish/version; form/CRM/tenant và cleanup. Không coi kiểm tra tài liệu là đã chạy618/688/315case. Thiết bị thật, nghiên cứu5người dùng yếu công nghệ, đầy đủ performance/soak, provider/CRM/OAuth thật chỉ được đánh dấu PASS khi thực thi riêng; nếu chưa chạy phải ghi NOT_RUN.
