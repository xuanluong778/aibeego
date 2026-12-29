# Test Case — Landing Page AI CRO

Contract chính đã chốt ở [TEST-DESIGN.md](./TEST-DESIGN.md) trước sửa source. Các bảng này mô tả input/expected của adapter; **actual và PASS/FAILED nằm trong từng lượt Test Lab**, không được suy ra từ tài liệu này. Các tình huống biên bổ sung giữ nguyên tiêu chí bảo toàn dữ liệu, không hạ oracle.

## Setup/teardown chung

- Fixture `scripts/test-lab/lp-ai-cro/spa-fixture.json`: bản sao trang Sương Spa 14 block/21 hộp từ lượt audit chỉ đọc; không kết nối DB khi chạy chức năng.
- Brief mặc định: Sương Spa / Điêu khắc chân mày 5D / mô tả dịch vụ chân mày / người quan tâm dịch vụ / mục tiêu consult / không có ảnh đã chọn.
- Logic biên dịch source thật trong container network none, mount source read-only. Provider/Prisma khi cần là fixture; không gọi AI trả phí.
- UI dùng Chromium context riêng, API loopback fixture, chặn nguồn ngoài. Ghi ảnh/bằng chứng theo run ID.
- Cuối mỗi lượt, kể cả assertion lỗi: đóng browser/server tạm, xóa container có tên riêng của lượt chạy, kiểm source/runtime baseline; ghi cleanup riêng. Giữ artifacts làm bằng chứng, không restore DB website.
- Source/runtime baseline cho cleanup được chụp lúc bắt đầu từng lượt. Baseline phạm vi triển khai được chụp trước sửa, đường dẫn trong `tmp/lp-ai-cro-implementation-current.txt`.

## Các case mới

| ID | Input và thao tác | Expected |
|---|---|---|
| CRO-FORM01 | Tạo fallback cho 4 key name/phone/service/preferred_date; Apply vào copy | Nhãn lần lượt Họ và tên/Số điện thoại/Dịch vụ quan tâm/Thời gian mong muốn; id/name/type/required không đổi |
| CRO-FORM02 | Field custom_name_of_interest, nhãn Mã giới thiệu; khóa nhãn service rồi thử Apply | Giữ nhãn/placeholder tùy chỉnh; không hiểu nhầm thành tên người; không Apply vào khóa |
| CRO-FORM03 | service và preferred_date đều có nhãn Mong muốn riêng của bạn | Review chỉ đúng Form và slot bị trùng/sai nghĩa |
| CRO-CTA01 | Goal consult, các nút form/submit dẫn #lead-form | Cùng nhãn Gửi yêu cầu tư vấn; không đổi URL/schema |
| CRO-CTA02 | Goal booking; action phone/email/zalo/checkout; brief khóa học SEO | Booking chỉ Gửi nhu cầu đặt lịch; các action/khoá học giữ contract |
| CRO-CTA03 | Thử nhãn Giữ lịch tư vấn riêng với consult | Guard từ chối canonical sai kỳ vọng; success không xác nhận giữ chỗ; review nêu CTA cần sửa |
| CRO-DATE01 | endsAt 2040-01-01T00:00:00+07:00; lần đầu không purpose, lần sau có purpose+consent+schedule khớp | Lần đầu cần rà soát; lần sau không còn thiếu purpose |
| CRO-DATE02 | Lịch 2020, trống, 2040; consent false | Giữ lịch gốc, không tự gia hạn; false không thành true |
| CRO-DATE03 | clockMode offer, block ẩn; ngày 2040-02-30 | Offer/ẩn không bị bắt duyệt timer; ngày không tồn tại bị từ chối |
| CRO-OUT01 | Mẫu 21 hộp, Benefits và hai Features | Đủ 21, bộ ý khác nhau và mục đích riêng; Process nói đúng quy trình gửi yêu cầu |
| CRO-OUT02 | Provider fixture trả heading/ideas, ghi request | Mỗi request nhận conversionGoal consult và kế hoạch 15 nhóm gồm SEO; không gọi ngoài |
| CRO-OUT03 | Duyệt heading/ý Benefits; hai Section chứa cùng đoạn dài | ID/ý duyệt giữ nguyên; review báo đoạn lặp, không tự ghi trang |
| CRO-MEDIA01 | Các ảnh mẫu spa-01/02/03, không ảnh tự chọn | Đề xuất minh họa chân mày; alt ghi minh họa; không ghi snapshot gốc |
| CRO-MEDIA02 | Chọn ảnh Yoga và Chân mày; thêm trường hợp Hero image khóa | Ưu tiên ảnh có metadata đúng chủ đề; không ghi đè khóa |
| CRO-MEDIA03 | Ảnh yoga hoặc ảnh unknown được đề xuất tự động | Yoga bị báo lệch chủ đề; unknown cần duyệt, không được tự chứng nhận |
| CRO-FACT01 | Đổi brow → skin khi đang có giá/offer/review/lịch/ảnh của brow | Không mang dữ kiện cũ sang skin; dùng đúng mô tả mới |
| CRO-FACT02 | Quay về bản brow đã chỉnh và bản custom không có ID | Khôi phục đúng mô tả/giá/ảnh đã chỉnh theo dịch vụ; không dùng catalog của dịch vụ khác |
| CRO-FACT03 | Chủ Spa dùng catalog 900000/60 phút; thử 0/0 và mô tả 2400 ký tự | Có giá/thời lượng thật và FAQ dùng được; không tạo giảm giá/miễn phí; mô tả đầy không bị cắt hay ghi một phần |
| CRO-DATE-UI01 | Nhập purpose; chọn 15/01/2030, 20:00 VN; check xác nhận | Ban đầu chưa đủ dữ kiện checkbox khóa; lịch lưu 2030-01-15T13:00:00.000Z, consent dùng được |
| CRO-DATE-UI02 | Đợt tư vấn A → B, rồi reload | Đổi purpose hủy consent cũ; duyệt lại rồi reload giữ đúng purpose/lịch/consent |
| CRO-DATE-UI03 | Viewport390, nhập bằng bàn phím | Giữ chữ/caret, không tràn ngang hoặc lỗi JS |
| CRO-FACT-UI01 | Chọn brow; bấm Dùng giá và thời lượng này | Không tự dùng trước khi bấm; sau bấm giá 900.000, không sale, mô tả có60 phút |
| CRO-FACT-UI02 | brow → skin → brow; custom Massage riêng → skin → custom | Không mang giá/offer sang dịch vụ khác; quay lại giữ đúng bản đã chỉnh |
| CRO-FACT-UI03 | Catalog không giá/thời lượng; chỉ có45 phút với giá thủ công abc; skin trên mobile | Không tự tạo miễn phí; không crash/ghi đè abc khi chỉ thêm thời lượng; skin hiển thị500.000 và không tràn ngang |
| CRO-BUILDER01 | Builder source thật; mở Countdown; tạo/duyệt Outline với heading Nét mày bạn yêu thích cùng Sương Spa; Apply, Undo, Redo, autosave, reload | Canvas không in nhãn Timezone nhưng timer vẫn hiển thị; trước Apply không đổi copy; sau Apply autosave nhận đúng heading; Undo khôi phục Form; Redo/reload giữ đúng; key Form/lịch/public gốc không đổi, không có write/mạng ngoài fixture |
| P0-TYPE (suite CRO) | Compiler5.9.3, 16 file liên quan (bổ sung renderer cho yêu cầu ẩn nhãn Timezone), alias shared về source hiện tại; Prisma generate từ schema thật vào /output với engine none | Không lỗi type ở16 target, noEmit; không nhận PASS cho dependency nằm ngoài target/full monorepo |

## Hồi quy được kế thừa

Chạy nguyên adapter/expected: finalize-p0 6; finalize-outline4; p001-logic4; p002-logic5; evidence7; existing-api4; sidebar17. Các case này không thay thế UAT người mới, AI trả phí hay Meta/OAuth thật.

Tổng thiết kế cho lượt này: **26 case/nhóm mới có adapter +47 case/nhóm hồi quy =73**. Một nhóm typecheck16 file vẫn chỉ tính1 nhóm; một case có nhiều assertions vẫn chỉ tính1 case. Lượt chạy lặp không được cộng thành case phân biệt mới.
