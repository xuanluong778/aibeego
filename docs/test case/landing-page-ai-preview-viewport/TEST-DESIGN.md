# AI preview vừa viewport — contract trước sửa

1. VP01: tại1917/1440/1280/1024px, Desktop preview phải hiển thị toàn bộ chiều rộng trang trong khung; scrollWidth không lớn hơn clientWidth quá1px; cạnh phải/trái page không bị cắt. Không chỉ che thanh cuộn bằng overflow hidden.
2. VP02: tại960/768/390/320px, cả chế độ Desktop và Mobile phải co vừa khung sau đổi tab. Trang dài vẫn cuộn dọc được. Không đổi kích thước lưu trong spec.
3. VP03: chọn Section vẫn cuộn tới đúng phần, không sinh tràn ngang. Resize không làm sai cách focus.
4. VP04: đóng cửa sổ AI giữ nguyên kích thước Builder ngoài modal, cấu trúc/nội dung trang và public; không có JS error hoặc write request ra website. Các control/Outline vẫn hoạt động qua regression sidebar17/outline2.

Setup: bản sao Sương Spa từ transaction READ ONLY/ROLLBACK, auth/autosave fixture, Chromium context riêng, chặn write/network ngoài fixture. Source UI thật hoặc Next production local thật. Không gọi LLM/Meta/CRM thật.

Finally: đóng browser/context/server/container theo runID; so baseline source/runtime; SELECT lại hash trang gốc. Cleanup và functional kết quả riêng. Chỉ cập nhật web local sau source test PASS; API/worker/DB/Auth/Facebook/env/domain ngoài local giữ nguyên.
