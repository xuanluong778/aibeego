# Báo cáo lập Test Design và Test Case giai đoạn 2

Ngày:21/12/2026. Mục tiêu: kiểm thử hoàn thiện **tất cả nhóm tính năng Landing Page Builder hiện có trong inventory**, không phát triển tính năng mới. Đã đọc các đường handler/contract/renderer chính và đối chiếu46 vị trí code; không tuyên bố đọc từng dòng của644 file được bảo vệ bằng hash.

## 1. Kết quả bàn giao

- **315 case /20 suite /945 bước kiểm tra**: 189 P0 và 126 P1.
- **36 tình huống xung đột** với timing, invariant và case mapping.
- Mỗi case có fixture/input cụ thể, expected trước run, điểm quan sát, lớp/môi trường, actual/evidence để trống, teardown finally và Test/Cleanup riêng.
- **Thực thi trong lượt này:0 test; PASS=0; FAILED=0; NOT_RUN=315; cleanup NOT_RUN=315.** Kiểm tra cấu trúc tài liệu không phải test tính năng.
- Chỉ tạo bộ tài liệu này. Không sửa source ứng dụng/shared/API/test harness, không tạo adapter runtime, không build/deploy/push.

## 2. Các nhóm quan trọng cần chạy trước

1. **Bảo toàn dữ liệu:** biên79/80, clone/move/delete subtree, Form/CTA reference và lưu mẫu nhiều cấp. S03/S10/S13/S17/S20.
2. **Lưu và xuất bản thật trên môi trường riêng:** autosave receipt, timeout/mất ACK, nhiều tab, local recovery, restore và publish đợi save. S11/S12/S14/S20.
3. **Xung đột thao tác:** native drag đúng cột, sidebar/block/item MIME, inline edit/IME vs drag, resize text vs Section, splitter vs free transform, lock/delete target trong khi picker hoặc response đang chờ. S04/S05/S10/S20.
4. **Khung hình và responsive:** cột nhiều cấp theo width cha, safe-frame1200, reset/cascade0/false/transparent, Header/Section fullwidth và CTA compact. S03/S08/S09.
5. **Độ mượt và độ bền:** pointer/frame/commit latency,200 mutation,20 lần vào/ra, ảnh decode chậm, network lỗi và cleanup listener/observer. S18.
6. **Người ít quen công nghệ:**8 task với5 người; kiểm nhãn/đích chèn, click/menu thay kéo khó, Undo, trạng thái lưu và phân biệt preview/public. S19.

## 3. Inventory và số case

| Suite | Nội dung | Case | Trạng thái |
| --- | --- | ---: | --- |
| S01 | Vào Builder, shell và điều hướng | 12 | NOT_RUN |
| S02 | Section, thư viện thêm và cây cấu trúc | 12 | NOT_RUN |
| S03 | Row/Column/Grid12 và cột con nhiều cấp | 18 | NOT_RUN |
| S04 | Kéo thả và phân giải đích | 20 | NOT_RUN |
| S05 | Chọn, sửa chữ và resize text | 17 | NOT_RUN |
| S06 | Ảnh, Media, Icon và khung đồ họa | 15 | NOT_RUN |
| S07 | Catalog 17 loại block hiện có | 17 | NOT_RUN |
| S08 | Thiết kế Section/Row/Column và hiệu ứng | 17 | NOT_RUN |
| S09 | Responsive, khung an toàn và parity | 14 | NOT_RUN |
| S10 | Nhóm, clipboard, lớp, ẩn và khóa | 19 | NOT_RUN |
| S11 | Undo/Redo và transaction | 12 | NOT_RUN |
| S12 | Autosave, concurrency và phục hồi nháp | 18 | NOT_RUN |
| S13 | Khối đã lưu, template, HTML và import/export | 18 | NOT_RUN |
| S14 | Xuất bản, version, preview và cache | 18 | NOT_RUN |
| S15 | Form, CRM, tracking và chatbot tại ranh giới Builder | 16 | NOT_RUN |
| S16 | AI, nội dung mẫu và Page Doctor hiện có | 12 | NOT_RUN |
| S17 | Validation, quyền và giới hạn dữ liệu | 14 | NOT_RUN |
| S18 | Độ mượt, hiệu năng và session ổn định | 14 | NOT_RUN |
| S19 | UX, khả năng truy cập và người ít quen công nghệ | 14 | NOT_RUN |
| S20 | Xung đột chéo tính năng và race | 18 | NOT_RUN |

S07 có17 case theo17 block type; các variant/preset là iteration phải có manifest riêng. Có case sweep catalog, không có nghĩa mọi preset đã được liệt kê runtime hoặc chạy. Shared Row có10 preset được thiết kế iteration riêng; legacy Section-library100 entry là một tập catalog riêng, không đồng nghĩa tổng mọi template là100.

## 4. Các nghi vấn code cần kiểm chứng

1. Nhánh Khối đã lưu hiện clone một block được chọn: cần chứng minh không lưu/chèn Section thiếu child nhưng vẫn báo thành công. Ưu tiên S13-TC001/002.
2. Helper lock trong group nhìn block/Section/element: cần kiểm guard cuối với Row/Column tổ tiên cho move/align/delete/paste. Ưu tiên S10-TC005 và S20-TC007.
3. Resolver drop nhiều fallback và DOM portal/observer dễ tranh quyền giữa free/flow/native khi scale/scroll hoặc lock/empty. S04 và matrix.
4. Callback picker/upload/AI có thể stale nếu selection/target đổi; phải thử cả late response sau delete/unmount. S02/S06/S16/S20.
5. Native Row41 và HTML import40 section là hai giới hạn khác; Column ID hiện60 ký tự, không dùng64 từ snapshot cũ. S03/S13/S17.

Đây là **rủi ro suy ra từ đọc code, chưa phải bug runtime đã xác nhận**. Chi tiết và nguồn tại [SOURCE-REVIEW](SOURCE-REVIEW.md). Không đổi trạng thái lịch sử của các báo cáo Phase1.

## 5. Hai oracle chưa được chốt

- **D01 — S20-TC016:** rowLayoutDisabled chặn cấu trúc; phạm vi gap/style còn khác biệt với contract audit cũ. Không sửa expected theo hành vi hiện tại để cho PASS.
- **D05 — S20-TC014:** Form DOM public cũ submit sau khi publish đổi/xóa Form; cần chốt chấp nhận/từ chối và CRM route theo version. Tenant và không-success-giả vẫn bắt buộc.

Hai case vẫn NOT_RUN, oracleStatus=OPEN_CONTRACT. Khi thực thi mà chưa chốt phải BLOCKED_ORACLE cho assertion chính, không bỏ khỏi bảng để đạt tỷ lệ PASS.

## 6. Tiêu chí mượt và dễ dùng

TEST-DESIGN định nghĩa ngưỡng đề xuất trước execution: pointer→visual p95≤50ms máy chuẩn/≤100ms CPU×4; frame p95≤32ms trang chuẩn/≤50msF80; commit p95≤200ms; không freeze liên tục>200ms; soak không crash/data mismatch và có baseline heap/listener nếu đo được.

Với người mới:≥4/5 hoàn thành từng task cơ bản không trợ giúp trực tiếp; dữ liệu không bị mất sau phục hồi; task tạo hai cột + Text median≤3phút; điểm dễ dùng median≥5/7. Đây là mục tiêu mới của thiết kế kiểm thử, **chưa phải kết quả đạt và chưa phải bằng chứng UI đã được tối ưu**. Giai đoạn này không chỉnh giao diện.

## 7. Tính sẵn sàng và Test Lab

Namespace LPB2 chưa có adapter đầy đủ. Các adapter hiện hữu được gắn candidate partial/unverified trong index, không cộng vào số case đã chạy. Một số adapter deployed pin release cũ nên phải review binding trước khi tái sử dụng.

Execution tương lai cần test web report tại Test Lab, input/expected/actual/status từng bước và cleanup riêng. Test ghi dữ liệu phải dùng DB/Redis/uploads/network/provider riêng theo runId. Không restore đè DB website. Kiểm tra tenant/form/AI chỉ ở ranh giới Builder, không tuyên bố kiểm toàn CRM/chatbot/AI module.

## 8. Biến động workspace và nguồn bản cuối

Snapshot đầu644 file được giữ nguyên. Trong lúc viết tài liệu,5 file thay đổi ngoài các thao tác ghi tài liệu của lượt này: `landing-page-builder.tsx`, `landing-page-add-components-panel.tsx`, `landing-page-canvas-ux.tsx`, shared `landing-page-canvas.ts`, `scripts/test-lab/README.md`. Không ghi đè, hoàn tác hoặc đưa các thay đổi đó vào patch tài liệu.

Đã đọc lại các đường liên quan và refresh source anchors; snapshot cuối/hash/kích thước và kết quả kiểm tra tài liệu được ghi trong SOURCE-SNAPSHOT-AFTER.json/DOCUMENT-REVIEW.json. Không tuyên bố toàn source trước/sau bất biến hoặc bản local đang chạy giống snapshot. Runtime evidence trước đây vẫn là lịch sử, không phải kết quả của315 case này.

## 9. Các file cần dùng

[README](README.md) · [Test Design](TEST-DESIGN.md) · [Test Cases](TEST-CASES.md) · [Dữ liệu](TEST-DATA.md) · [Xung đột](CONFLICT-MATRIX.md) · [Index CSV](CASE-INDEX.csv) · [Coverage](FEATURE-COVERAGE.csv) · [Bảng kết quả trống](EXECUTION-RESULTS.csv).

Bước tiếp theo khi được giao thực thi là chốt oracle/fixture/environment, bổ sung mapping/adapter còn thiếu rồi chạy theo gate ưu tiên. Phát hiện FAILED phải có actual/evidence và cleanup; sửa code là công việc riêng, chưa thực hiện trong lượt này.
