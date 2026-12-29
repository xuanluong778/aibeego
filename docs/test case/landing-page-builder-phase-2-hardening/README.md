# Giai đoạn 2 — Kiểm thử hoàn thiện Landing Page Builder hiện có

> Đợt triển khai tiếp theo đang được ghi riêng tại [Nhật ký thực thi](execution-20261221/RUN-RESULTS.md) và [PROGRESS.json](execution-20261221/PROGRESS.json). Các số liệu NOT_RUN trong tài liệu thiết kế là baseline lịch sử, không quy đổi các probe mới thành đủ 315 case.


**Chỉ lập tài liệu; chưa sửa code, thêm tính năng, chạy test, build, deploy hoặc push.**

Tổng: **315 case /20 suite /945 bước**; 189 P0, 126 P1. Có36 tình huống trong ma trận xung đột. PASS=0, FAILED=0, NOT_RUN=315; cleanup NOT_RUN=315. Hai case có OPEN_CONTRACT cần chốt trước assertion chính.

## 1. Nên đọc theo thứ tự

1. [Báo cáo tổng hợp](REPORT.md): phạm vi, ưu tiên, rủi ro và giới hạn kết luận.
2. [Test Design](TEST-DESIGN.md): oracle, mô hình trạng thái, môi trường, performance/UX và gate nghiệm thu.
3. [Dữ liệu/setup](TEST-DATA.md): fixture và input cụ thể.
4. [Test Cases chi tiết](TEST-CASES.md): từng bước có expected, chỗ ghi actual/evidence và teardown.
5. [Ma trận xung đột](CONFLICT-MATRIX.md): timing và các cặp tính năng tác động chung.
6. [Đối chiếu source](SOURCE-REVIEW.md):46 điểm nối code và các nghi vấn cần tái hiện.

## 2. Bảng dùng khi thực thi sau này

- [CASE-INDEX.csv](CASE-INDEX.csv):315 ID, ưu tiên, fixture, lớp, oracle, candidate adapter và link case; lọc bằng Excel.
- [EXECUTION-RESULTS.csv](EXECUTION-RESULTS.csv): bảng trống actual/evidence, tách Test/Cleanup; khi chạy phải thêm từng iteration.
- [FEATURE-COVERAGE.csv](FEATURE-COVERAGE.csv):20 nhóm tính năng→source→case, chỉ DESIGNED_NOT_EXECUTED.
- [TEST-CASES.json](TEST-CASES.json): bản có cấu trúc cùng315 case và945 bước, actual=null; không phải adapter thực thi.
- [SOURCE-INDEX.json](SOURCE-INDEX.json), [snapshot đầu](SOURCE-SNAPSHOT.json), [snapshot cuối](SOURCE-SNAPSHOT-AFTER.json), [kiểm tra tài liệu](DOCUMENT-REVIEW.json).

## 3. Phạm vi

Kế thừa17 block type và các composition/control đang có. Bao gồm Section/Row/cột con, click/drag, inline text/resize, Media/Box/Icon, style/customCSS/rotate, responsive, group/clipboard/lock, history, autosave/recovery, thư viện/template/HTML, publish/version/cache, Form/CRM/tracking/chatbot và AI/Page Doctor tại ranh giới Builder.

Không đưa Tabs/Slider/Lottie/cloud library/Column style mới vào yêu cầu phát triển. UX/performance là tiêu chí đánh giá đề xuất, chưa đo. Không thay đổi hay gán lại PASS cho72 case Phase1 hoặc618/688 case thiết kế trước.

## 4. Trạng thái thực thi

Chưa có adapter đầy đủ cho namespace LPB2. Candidate adapter trong index chỉ partial/unverified, không có nghĩa case đã tự động hóa/chạy. Nếu thực thi sau này, dùng Test Lab theo [README dự án](../../../scripts/test-lab/README.md), môi trường ghi dữ liệu cô lập, expected chốt trước run và cleanup có baseline. Không restore DB website để dọn test.

Source trong workspace có5 file thay đổi ngoài thao tác tài liệu khi đang khảo sát; đã giữ snapshot đầu và ghi nhận bản cuối, không ghi đè các thay đổi đó. Xem REPORT và DOCUMENT-REVIEW để phân biệt việc chỉ viết tài liệu với trạng thái source biến động.
