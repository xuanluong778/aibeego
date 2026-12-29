# Content Ads Studio — ba P0, tuần tự năm bước

Contract chốt trước sửa: 28/12/2026. Nguồn: báo cáo `docs/reports/check-content-ads-audit/REPORT.md` và yêu cầu xử lý lần lượt 1–5. Chỉ ba P0; chưa tích hợp tải video Fanpage, chưa đổi rule/tab cũ, OAuth hoặc App Review.

1. **G0:** ghi nhận baseline source/runtime, chốt thiết kế và case. PASS của G0 chỉ xác nhận tài liệu và baseline, không phải tính năng.
2. **G1/P0-01:** metadata nguồn URL và phạm vi được giữ qua normalize/check/save/restore. Link Facebook chưa lấy media mặc định còn thiếu phạm vi. Người dùng được chọn rõ chỉ kiểm chữ; kết quả/handoff phải ghi phạm vi chữ, không đại diện video. Không tự tải video hoặc bật STT.
3. **G2/P0-02:** rule và findings AI về mặt hàng phân biệt đối tượng giao dịch với xử lý mùi/tuyên truyền. Dấu tiếng Việt và phạm vi câu/đoạn được giữ; “bạn” không là “bán”; câu giáo dục không miễn trừ câu bán hàng khác. Các policy khác vẫn được giữ.
4. **G3/P0-03:** chỉ cung cấp bản sửa khi các finding chữ trong phạm vi yêu cầu sửa được xử lý qua rule + đối chiếu câu gốc + kiểm nghĩa có bằng chứng. Chưa xác minh được phải trả warning, không nhận variant đạt. Không tự thêm chứng nhận/công dụng/ưu đãi. Giữ giá/SĐT/URL, ngoài span và chặn nội dung cấm. Khi áp dụng rồi recheck lỗi: trạng thái chưa kiểm tra thành công, có hoàn tác; không dùng kết quả cũ để handoff.
5. **G4:** hồi quy nguồn, typecheck, build API phần Studio và web production; candidate kiểm trước, cập nhật local8080, kiểm sau deploy. Chỉ API/web cần đổi, giữ phần API khác và các container không thuộc phạm vi. Có rollback image, không restore DB.

Chỉ chuyển gate khi assertion và cleanup đều PASS. Red test là bằng chứng lỗi, phải sửa tại gate đó; giữ run FAILED, không đổi expected để đạt. Mọi test qua Test Lab4411, dữ liệu/provider/auth fixture, không DB/LLM/Meta thật. Kết quả và cleanup riêng. Với UI production có fixture API, không nhận là UAT người thật hoặc xác nhận tỷ lệ Meta phê duyệt.

## Dữ liệu và kiểm chứng

Baseline đầu ở `tmp/content-ads-p0-20261228/baseline.json`: 1659 file source/config, 58 container tại thời điểm ghi nhận. Mỗi suite chụp baseline riêng sau thay đổi có chủ đích; cleanup phải đối chiếu source/runtime trước và sau suite, đóng browser/server/container thuộc run.

Không chỉnh importer dùng chung; metadata Studio được xác định từ URL vào Studio, gồm nguồn Facebook có media chưa rõ. Caption import không tự chứng minh media đã quét. Chọn “Chỉ kiểm tra phần chữ” là phạm vi có chủ đích, hiển thị cả trên kết quả và thông báo chuyển bản nháp.

Scope optimize chỉ headline/primaryText/cta như hiện có. Finding ảnh/video/description không được giả vờ sửa bằng caption. Nếu chọn toàn bài nhưng còn finding không sửa được tự động, nêu yêu cầu xử lý đúng phần đó.

Bổ sung trước sửa nhánh tương phản: CTX-06 kiểm thêm “Không bán thuốc lá nhưng bán súng.”; expected vẫn phải phát hiện giao dịch súng. Đây là đối chứng mới, không đổi expected của câu phủ định/đoạn bán hàng ban đầu.

Case/input/expected cụ thể ở `TEST-CASES.json`, do worker gọi source thật. Các TC chưa có adapter hoặc chưa thực thi phải giữ NOT_RUN trong kết quả. Bộ regression cũ có60 case, được báo riêng, không cộng thành30 case audit hay618/688 case toàn hệ thống.
