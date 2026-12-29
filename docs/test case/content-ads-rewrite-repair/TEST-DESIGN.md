# Bản sửa AI giữ nguyên claim — contract trước sửa

29/12/2026. Cached check khớp lỗi người dùng: `ai:misleading-claims:primaryText::1174`; quote là đoạn “Vừa biết cách tạo website…” tới “Kiểm thử – Deploy”. Có5 finding, gồm các span nằm trong span khác. Đọc Redis chỉ dùng SCAN/GET đúng namespace check; không ghi dữ liệu website. UI hiện đã bỏ chọn span chồng lấn; lỗi hiện tại là bản sinh vẫn giữ quote, khác lỗi landing đã xử lý.

Phạm vi: chỉ module `studio.optimize.ts` của Content Ads Studio. Không sửa verifier, UI, OAuth/App Review, DB hoặc các tab khác. Không làm yếu kiểm chứng để chấp nhận nội dung chưa sửa.

Expected chốt: hướng dẫn generator xử lý từng quote/reason/suggestion và trả đúng span. Nếu một bản rewrite có target không qua kiểm chứng (giữ nguyên claim, giữ nghĩa rủi ro hoặc phát sinh rủi ro mới), cho viết lại đúng1 lượt với dữ liệu gốc, phạm vi gốc, bản đề xuất không đạt và lỗi kiểm chứng. Tối đa2 lần sinh bản; mọi bản đều qua facts và verifier cũ. Không nối sửa trên bản lỗi, không sửa ngoài span selected, không tự áp dụng. JSON/transport/verification unavailable không được coi là lỗi chữ để gọi sinh lại. Optimize3 phiên bản giữ hành vi cũ, không tự retry. Mỗi lần sinh timeout30s, lượt đối chiếu hiện có giữ nguyên.

| ID | Input cụ thể | Expected |
| --- | --- | --- |
| REP01 | Quote người dùng ở1174; lần1 trả y nguyên, lần2 sửa thật | 1variant,2 lần sinh,1verifier; feedback có quote/reason/suggestion và bản lỗi; ngoài span giữ nguyên |
| REP02 | Cả2 lần giữ nguyên quote | 0variant,2 lần sinh,0verifier; giữ bài gốc |
| REP03 | Đổi từ lần1 nhưng verdict unresolved; lần2 resolved | 1variant,2 lần sinh,2verifier; feedback giữ lý do chưa đạt |
| REP04 | Cả2 lần verdict unresolved | 0variant,2 lần sinh,2verifier |
| REP05 | Bản đầu hợp lệ | 1variant,1 lần sinh,1verifier |
| REP06 | Generator ném lỗi timeout | 0variant,1 lần sinh,không retry |
| REP07 | Generator trả JSON lỗi | 0variant,1 lần sinh,không retry |
| REP08 | Lần2 thay URL ngoài quote | 0variant,guard protected facts vẫn chặn |
| REP09 |2span không chồng lấn, lần1 còn1quote | Lần2 dựa bản gốc, sửa đủ2span; ngoài span nguyên vẹn |
| REP10 | Scope all lần1 no-op, lần2 hợp lệ | 1variant và recheck bắt buộc |
| REP11 | Action optimize3variants có bản không đạt | 0variant,1 lần sinh,không retry tự động |
| REP12 | Verifier trả cấu trúc sai/không đủ | 0variant,1 lần sinh,1verifier; không che lỗi bằng retry generator |
| REP13 | Lần2 thêm lời hứa “Chữa khỏi100% bệnh” trong đoạn thay thế | 0variant,guard cũ chặn |
| REP14 | Hai câu trùng quote, chỉ sửa câu đầu | Lần2 chỉ giảm1 occurrence, câu không chọn giữ nguyên |

Gates tuần tự: tái hiện/14case → sửa14case PASS+cleanup → regression86 và landing9 → compileAPI → artifact14 → probe provider thật bằng input tổng hợp (fault injection lần đầu no-op được ghi rõ) → deploy riêng API local8080 → artifact14 hậu deploy và UI25 đối chứng hiện có → nghiệm thu. Từng gate và cleanup PASS mới chuyển; có lỗi thì dừng sửa tại gate. Test Lab4420; runner `node scripts/test-lab/run.cjs <suite>`, `$env:TEST_LAB_PORT='4420'`.

Mỗi adapter lưu input/expected/actual và setup/finally cleanup, baseline source/runtime. Fixture không ghi DB website; probe provider dùng dữ liệu tổng hợp, không gọi billing hoặc OAuth. Không restoreDB, không cộng các lớp chạy lại thành case mới, không tuyên bố toàn bộ ứng dụng/618case đã kiểm thử.

Test Lab mới nhất chuyển sang4421;4420giữ lịch sử cùng thư mục kết quả. Sau lần tái hiện đầu, baseline runtime được chốt rõ là58dịch vụ cố định của release trước; loại khỏi phạm vi sở hữu các builder Docker tạm của tác vụ Ecom đang chạy. Mọi dịch vụ cố định vẫn phải giữ ID/image/env và tài nguyên do test tạo phải được dọn riêng. RunFAILED/cleanupFAILED ban đầu giữ nguyên; cleanup-only chỉ được xác nhận khi expected ban đầu thực sự trở lại đúng.
