# Content Ads Studio — hai cột và thanh thao tác cố định

Contract chốt trước sửa,28/12/2026. Kế thừa releaseP1 buildlpb-609c7c57-0ef1-4705-aee1-921862b58a35. Chỉ Web Studio/component/CSS và điều kiện ẩn tiêu đề lặp riêng sectionfacebook-check nếu cần. Không sửaAPI,OAuth,AppReview,cấu hình,DB hoặcUI tab khác. Không thêm nội dung DEMO hoặc dữ liệu mẫu vào trang thật.

1. Desktop: bài gốc bên trái luôn hiện; bên phải là Vấn đề/Bản sửa. Chuyển bước/tab chỉ đổi vùng phải hoặc focus, không mất text,tệp,consent. Tận dụng chiều cao khả dụng, scroll riêng hai panel khi nội dung dài; không tràn ngang. Mobile xếp một cột với đủ thao tác. Viewports1366x768,1440x900,1024x768,768x1024,390x844,320x568.
2. Fixed dock: chỉ xuất hiện khi Studio mounted, đúng lề/độ rộng workspace khi sidebar/viewport thay đổi; luôn nhìn thấy Kiểm tra,Lưu nháp,Sửa đã chọn hoặc Áp dụng/Quay lại theo trạng thái. Có padding tránh che nội dung và chatbot. Dropdown mở lên, đóng bằng Escape/click ngoài. Rời Studio phải gỡ dock/observer/listener; tab khác không nhận class/style mới.
3. Findings: giữ quote/offset/evidence/media/timestamp vàseverity thật; chọn riêng/chọn tất cả chỉ text có thể sửa. Chọn tất cả loại phần trùng phạm vi để không gửi edits chồng nhau; vẫn thấy mọi warning. Không tự áp dụng. Nút xem câu focus/scroll đúng trường, giữ cột kết quả và dữ liệu. Bản cũ/stale khóa sửa/chuyển nháp.
4. Proposal: bài gốc giữ bên trái; đề xuất/variants/diff bên phải. Không nhân đôi bài gốc xuống cuối trang. Hủy giữ gốc, Apply gọi check mới. Recheck lỗi có thông báo và hoàn tác; sửa tiếp sau Apply không được Undo ghi đè mới. Đổi nội dung/asset khi đề xuất mở phải khóa áp dụng. Giữ guards,Copy/save/restore/handoff,hook/CTA,offer/calendar và xác nhận thật.
5. Input/media: URLscope chỉ chữ/fullpost giữ nguyên, không nhận đã quét video từ link. Consent mặc địnhfalse, giá phiên âm thật hiển thị trước upload; người dùng mở Tùy chọn âm thanh để bật. Upload gửi đúng lựa chọn; đổi checkbox không upload/phiên âm lại. Remove/revokeURL/polling giữ nguyên. Không LLM/Meta/DB thật trong UI fixture.
6. Hồi quy/build/local: logic86case P1 cũ, Web typecheck và full Next lint/types/build; candidate UI PASS+cleanup mới cập nhật riêngWeb8080. API/57container còn lại/env/hash nguồn ngoài phạm vi giữ nguyên. Context đóng băng kế thừa bản đang chạy; không đưa sửa đổi ngoài tác vụ chưa phát hành vào image. Không restore DB/pushGitHub/domain ngoài local.

Gate tuần tự: layout → workflow → media/tools → logic/typecheck → build → candidate → deploy → local/đối chứng. Mỗi gate có setup, input/expected/actual từng bước,finally cleanup và baseline riêng tại TestLab4415. Chỉ qua gate tiếp khi chức năng và cleanupPASS. Không đổi oracle sau lỗi để épPASS; trạng thái chưa chạy/fixtures phải ghi rõ,không quy đổi618/688case.

## Test case mới

| ID | Input | Expected |
| --- | --- | --- |
| COL01 | Mở Studio tại sáu viewport | Hai cột cùng hiện ở desktop, mobile xếp cột; không tràn ngang; không render DEMO |
| COL02 | Scroll dài, đổi viewport/sidebar | Dock positionfixed, nằm trong viewport/workspace, không che cuối panel; không phải cuộn tìm nút |
| COL03 | Mở dropdown rồi Escape/click ngoài; rời tab | Menu đóng; dock/observer gỡ; header/tab đối chứng nguyên vẹn |
| FLOW01 |5finding, chọn riêng/chọn tất cả, overlappingquotes | Đủ finding; số chọn đúng; không gửi edits overlap; không gọiAI khi chỉ đổi tab |
| FLOW02 | Bấm xem quote sauemoji và trongheadline nâng cao | Focus+selectionUTF16 đúng, bên phải vẫn hiện, bài không thay |
| FLOW03 | Rewrite/3variants/cancel/apply | Gốc giữ nguyên đếnApply; đề xuất ở cột phải; cancel giữgốc; Apply check mới |
| FLOW04 | Sửa gốc trong lúc chờ/đang mở đề xuất | Không ghi đè, trạng thái stale/khóaApply và handoff |
| FLOW05 | Recheck503 rồi Undo; sau đó sửa thêm | Hoàn tác đúng trướcApply; không ghi đè chỉnh mới |
| MEDIA01 | URLFacebook video không media; textonly | Phạm vi rõ, không fake complete; đổiscope làm stale |
| MEDIA02 | Uploadvideo trước/sau chọnconsent | Giá/tuỳ chọn nhìn thấy trướcupload; đúngconsent, không tự xửlý lại |
| TOOLS01 | Copy/save/restore,hook/CTA,offer calendar | Còn truy cập được; đúng API/payload/gating; không tựpublish |
| LOCAL01 | Candidate/local +Brand,Opinion,CRM,publicFB/legal | UI/health/authguard/version đúng, API/env/source ngoài phạmvi giữ nguyên |

Chốt thêm TOOLS01 trước chạy: khiAI partial/unavailable, vẫn thấy thông báo nguyên nhân và mãinvalid_evidence. Các thao tác bất đồng bộ (restore,ResizeObserver,check) được chờ trạng thái UI hoàn thành rồi assertion, không thay expected để khớp một frame cũ.
