# Landing consistency — phân biệt sửa bài và kiểm tra trang đích

29/12/2026, contract trước sửa. Đọc đúng cached finding người dùng báo: quote là dòng Website ở offset1719, coverage landing=not_provided, lý do cần đối chiếu website/fanpage. Không ghi/sửa dữ liệu Redis website. Chỉ bổ sung định tuyến xử lý trong Content Ads Studio; giữ kiểm chứng claim, protected facts/URL, auth/tenant/stale và App Review/OAuth.

Expected: cảnh báo cần website không được giả thành lỗi có thể sửa bằng thay chữ/URL. Giữ cảnh báo, thêm remediation landing; không đưa vào checkbox/chọn tất cả sửa chữ. Backend cũng tái phân loại finding cũ chưa có metadata, không tin metadata hoặc bỏ qua lỗi được chọn âm thầm. Nếu chỉ chọn lỗi trang đích, không gọi AI và trả hướng dẫn bổ sung trang đích rõ ràng. Chọn hỗn hợp chứa lỗi không sửa chữ: yêu cầu chọn lại, không báo đã sửa hết.

Sửa các lỗi chữ còn lại vẫn hoạt động, giữ URL, cần recheck; scope toàn bài có cả lỗi chữ và lỗi trang đích chỉ sửa chữ và giữ cảnh báo xử lý trang đích. Khi chỉ còn lỗi trang đích, hướng người dùng đến trường URL thay cho nút Sửa0. Nút bổ sung chỉ điền/focus URL, không đổi bài hoặc tự gọi AI/fetch; người dùng bấm Kiểm tra nội dung để tải/đối chiếu theo luồng cũ. Trường hợp trang đích đã có dữ liệu và quote là claim/giá trong bài vẫn sửa chữ được. Không tắt verifier để ép PASS.

| Case | Input | Expected |
| --- | --- | --- |
| LAND01 | Quote Website URL ở1719, không có landing data | Metadata landing, warning và evidence/ID giữ nguyên |
| LAND02 | Cached finding thiếu metadata được chọn sửa | 0 variants,0 AI calls,hướng dẫn trang đích; không báo raw unchanged ID |
| LAND03 | Chọn cả claim và URL manual | Không âm thầm bỏ manual,0 AI calls,hướng dẫn chọn lại |
| LAND04 | Chọn claim, còn URL manual không chọn | Sửa claim, giữ URL, cảnh báo manual còn tồn tại,recheck bắt buộc |
| LAND05 | Scope all với claim và landing manual | Chỉ kiểm chứng text target, giữ cảnh báo trang đích và protected URL |
| LAND06 | Landing complete, quote giá trong bài, giá đúng đã cung cấp | Không gắn manual; sửa giá hợp lệ vẫn được kiểm chứng |
| LAND07 | Client/cache gắn sai metadata cho URL | Backend vẫn phân loại từ input/policy/evidence, không tin metadata |
| LAND08 | Giữ nguyên claim hoặc xóa URL để lách | Vẫn bị verifier/facts guard chặn |
| LAND09 | Service có cached check, prepare trả landing complete | Dùng prepared input cho optimize, chỉ prepare1 lần, claim giá vẫn sửa hợp lệ |
| LUI01 | Chỉ có warning Website manual | Không checkbox sửa chữ; nút bổ sung URL mở đúng field, giữ bài, không gọi optimize |
| LUI02 | Claim và Website manual | Chọn tất cả chỉ chọn claim, payload optimize không chứa manualID, proposal vẫn nhắc trang đích |
| LUI03 | Bổ sung URL rồi check | URL đúng trong payload, check mới; giữ các trạng thái/loading/stale/height cũ |

Gates: tái hiện →9unit mới →86logic cũ →UI3 mới+21UI hồi quy →compile API/Web →API overlay artifact →fullWebbuild →candidate25+APIartifact →deploy local API/Web →local25+artifact. Chỉ chuyển khi test và cleanup PASS. UI/provider dùng fixture; API artifact gọi module thật trong container network-none, không ghi DB website/AI trả phí. Baseline source/runtime và cleanup riêng; giữ runFAILED, không restoreDB hoặc quy đổi thành618/688case.

LAND06 cần input sau bước prepare của server: normalize luôn hạ landingState từ client về unavailable. Test setup đặt complete ở pha server mô phỏng; giữ quy tắc không tin client. LAND09 chốt trước sửa service để tái hiện việc bỏ prepared input.
