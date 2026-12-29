# Bản sửa đề xuất và chiều cao Content Ads Studio

Contract trước sửa, 28/12/2026. Giới hạn trong TSX/CSS/client của Content Ads Studio; giữ backend kiểm chứng, OAuth, App Review, tab khác và DB website.

1. Nút không có request không được dùng cursor wait. Tab Bản sửa đề xuất mở được kể cả chưa có proposal; hiển thị lý do và thao tác tiếp theo. Không bật Apply khi chưa có bản sửa hợp lệ.
2. Trong lúc tạo, hiển thị trạng thái đang tạo. API trả variants rỗng hoặc HTTP lỗi phải kết thúc trạng thái bận, giữ bài gốc, hiện lý do trong cột phải và có cách chọn vấn đề/thử lại. Giữ kiểm chứng cam kết và bằng chứng, không ép hiển thị bản bị từ chối.
3. Request optimize có thời gian chờ tối đa 180 giây, abort fetch, clear timer và mở khóa thao tác khi lỗi. Không tự retry tính phí. Phản hồi muộn không được thành proposal hoặc ghi đè dữ liệu. Người dùng chủ động thử lại được.
4. Proposal hợp lệ mở được qua lại hai tab. Hủy giữ gốc; source đổi vẫn khóa Apply. Không request AI khi chỉ chuyển tab, không gửi trùng do double click.
5. Tăng chiều cao: ở desktop 1366×900 panel ít nhất 560px, textarea ít nhất 300px; gọn header/steps/status để dành chỗ. Khi cuộn trang, cập nhật chiều cao khả dụng; fixed dock không che panel/nút. Kiểm tra 1366×768, 1366×900, 1917×1080, 1024×768, 390×844, 320×568; không tràn ngang. Mobile vẫn cuộn và thao tác được.

| Case | Input | Expected |
| --- | --- | --- |
| REC01 | Mở tab khi chưa tạo bản sửa | Tab mở, cursor không wait, chỉ dẫn chọn vấn đề, không Apply |
| REC02 | API optimize variants=[] với cảnh báo kiểm chứng; sau đó HTTP503 rồi retry hợp lệ | Hết bận, hiện lý do, giữ gốc, retry có chủ ý và thành công |
| REC03 | Treo optimize; clock tiến 180001ms; phản hồi muộn | Abort/timeout, hết bận, không proposal muộn, thử lại được |
| REC04 | Double click, proposal hợp lệ, chuyển tab, sửa nguồn | Chỉ một request, chuyển tab không gọi AI; giữ stale guard |
| REC05 | Sáu viewport, cuộn trang và thông báo lỗi dài | Panel/editor đạt chiều cao yêu cầu ở 1366×900; không tràn/che dock, các nút còn trong viewport |

Thứ tự: tái hiện đỏ → UI mới PASS+cleanup → 11 nhóm UI hồi quy và 86 case logic → typecheck → full Next build → candidate 17 nhóm → chỉ deploy Web local → local 17 nhóm. Adapter dùng source/Next thật và browser API/auth/provider/storage fixture. Không ghi DB website, không gọi AI trả phí hoặc Meta. HTTP/public/version kiểm riêng thật. Cleanup lưu riêng, baseline phải khớp kể cả assertion lỗi. Giữ run FAILED, không đổi oracle để ép PASS và không quy đổi thành 618/688 case.
