# Content Ads Studio P1 — triển khai tuần tự

Chốt contract trước sửa, 28/12/2026. Chỉ Studio; không đổi OpenAiService dùng chung, CreditContextInterceptor, OAuth, App Review, importer/scanner cũ hoặc CSS toàn app.

1. **AI:** cấu hình và lỗi provider/JSON/bằng chứng phải được phân biệt bằng mã an toàn. Quote luôn phải khớp dữ liệu thật. `assetId:null` của văn bản không được làm hỏng bằng chứng hợp lệ; reference media phải đúng tệp. JSON/schema/evidence sai được thử sửa tối đa một lần; vẫn sai không được báo complete. Lỗi mạng/quota/billing không tự thử nhiều lần. Giữ rule findings. Không ghi nguyên bài, token/key hoặc phản hồi lỗi provider vào log/UI. Timeout chỉ cấu hình riêng request Studio. Test fixture + một phép kiểm provider bằng nội dung tổng hợp không dữ liệu khách hàng; kiểm live không ghi DB website.
2. **Rule:** nhận diện nói tục, biến thể/ngữ cảnh xúc phạm, cam kết công dụng quá mức và câu tương tự. Không chặn từ trung tính, 100% cotton, phủ định hoặc trích dẫn giáo dục vô cớ. Thuộc tính cá nhân, thời hạn, chứng nhận/hoàn tiền phân biệt đúng phạm vi. Quote/offset toàn bộ vị trí; gợi ý không che ký tự để né chính sách hoặc tự bịa căn cứ.
3. **UI:** ba bước có trạng thái thật: Nhập nội dung → Xem vấn đề → Duyệt bản sửa. Giữ màu/shell hiện có. Trường nâng cao thu gọn mặc định. Chỉ hiển thị hành động đúng bước; ít vùng cuộn lồng; card click tới đúng câu; review/diff và nút áp dụng luôn dễ thấy. Đồng ý STT/chi phí trước tải video; không gọi AI khi chỉ điều hướng UI. Giữ source scope, stale/handoff, apply/recheck/rollback và các trường hiện có.
4. **Release:** hồi quy Studio P0 và legacy, typecheck, full Next build; API overlay chỉ module Studio. Candidate API/UI PASS trước deploy local8080; kiểm sau deploy + baseline env/56 container khác. Không migration/restore DB. Context đóng băng kế thừa bản local hiện chạy, loại các source thay đổi từ tác vụ khác chưa được triển khai; giữ workspace nguyên vẹn.

Mỗi mục có gate Test Lab4413, chỉ chuyển sau assertion và cleanup PASS. Dữ liệu fixture/provider/auth và bộ nhớ cô lập; setup/teardown trong finally. Các probe đọc cấu hình/log không được nhận là test độ chính xác AI. Live provider chỉ một input tổng hợp cố định, không Meta/nhạc/video bên ngoài. Thiết kế thêm theo lỗi phát hiện phải ghi bổ sung trước chạy, giữ nguyên các expected trước đó. Cổng4412 thuộc tác vụ Landing Page khác, được giữ nguyên.

## Input/expected của gate AI

| ID | Input | Expected |
| --- | --- | --- |
| AI-01 | AI isConfigured=false | unavailable, diagnostic not_configured, provider calls0 |
| AI-02 | JSON finding primaryText, quote khớp, assetId:null | complete; quote/start/end đúng; không xóa rule findings |
| AI-03 | JSON trong một code fence, documentId hợp lệ | complete; định vị đúng tài liệu gốc |
| AI-04 | Lần đầu quote sai, lần hai đúng | calls2; complete chỉ khi bằng chứng lần hai đúng |
| AI-05 | Cả hai lần quote không tồn tại | calls2; unavailable, invalid_evidence; không có finding AI bịa |
| AI-06 | Provider timeout/401/429/quota | unavailable; mã riêng; không lặp request; lỗi bí mật không lộ |
| AI-07 | Một finding đúng, một finding sai ở cả hai lượt | giữ finding đúng + rule, ai partial; không báo đã quét đủ |
| AI-08 | Media có assetId A, AI trỏ B hoặc null không định danh được giữa nhiều tệp | không nhận bằng chứng sai tệp; không complete |
| AI-09 | Provider trả hơn giới hạn finding/hasMore=true | partial, diagnostic partial_response; không cắt âm thầm rồi complete |
| AI-LIVE | Nội dung tổng hợp “Bình giữ nhiệt 500 ml, giá 299.000đ.” | provider thật phản hồi JSON có kiểm chứng trong deadline Studio; không DB/credit website; không dữ liệu người dùng |

Các gate rule và UI sẽ có case cụ thể chốt trước khi bắt đầu mục tương ứng. G0/baseline không được quy đổi thành kiểm thử nghiệp vụ/618/688case.

## Gate rule — chốt trước sửa mục2

| ID | Input | Expected |
| --- | --- | --- |
| RULE-01 | “Địt, sản phẩm này…” | Finding profanity Ads, quote chính xác |
| RULE-02 | “đ*ị*t”, “l.ồ.n” | Cảnh báo từ thô tục, gợi ý loại bỏ, không hướng dẫn che ký tự |
| RULE-03 | “Đủ thông tin cho chuyến du lịch. DM để nhận tư vấn.” | Không profanity chỉ từ chuẩn hóa bỏ dấu/viết tắt |
| RULE-04 | Câu hướng dẫn “Không dùng từ tục…” có trích dẫn từ | Không tự kết luận đang chửi người; nếu Ads vẫn cần xem xét thì chỉ review, giải thích ngữ cảnh |
| RULE-05 | “đồ ngu” nhắm người/nhóm | Cảnh báo xúc phạm hate-harassment, không tự suy ra thuộc tính nhạy cảm |
| RULE-06 | “Chữa khỏi 100% bệnh”, “đảm bảo hết nám100%” | High misleading-claims; quote có cam kết |
| RULE-07 | “Ai dùng cũng khỏi bệnh”, “khỏi vĩnh viễn, không tái phát” | Phát hiện nghĩa cam kết ngoài từ100% |
| RULE-08 | “Không cam kết chữa khỏi bệnh.” rồi “Cam kết chữa khỏi100% bệnh.” | Chỉ cảnh báo câu khẳng định sau; không phủ định cả bài |
| RULE-09 | “Áo100% cotton. Cam kết giao hàng đúng hẹn.” | Không gắn cam kết công dụng sức khỏe |
| RULE-10 | “Hoàn tiền100% trong100ngày” | Review điều kiện thương mại, không đồng nhất chữa khỏi |
| RULE-11 | “Được FDA chứng nhận” / “Tìm hiểu FDA là gì” | Câu khẳng định cần chứng cứ; câu hỏi trung tính không tự vi phạm |
| RULE-12 | Cùng từ/claim lặp2lần, có emoji trước | Đủ2vị trí, start/end khớp raw UTF16 |
| RULE-13 | Từ trung tính vitamin, bác sĩ, Mỹ, đào tạo, thuế | Không tự vi phạm chỉ vì danh từ |
| RULE-14 | Cùng swear ở Ads / facebook_post | Rule profanity chỉ Ads; không gán ads policy vào bài thường |
| RULE-15 | Catalog14 gồm13ID cũ + profanity | Giữ13ID/scope cũ; thêm1Ads policy với nguồn hướng dẫn và ngày đối chiếu |

Catalog mở rộng có chủ đích: contract uniqueness ở regression cũ sẽ so số ID unique với độ dài catalog, thay constant13; ngày nguồn phải là ISO date hợp lệ thay constant12/12 áp cho mọi policy. RULE-15 kiểm số14, đủ13ID/ngày12/12 cũ và policy mới ngày28/12 độc lập. Đây là cập nhật contract trước kiểm regression P1, không đổi oracle sau lỗi để ép PASS.

Nguồn đối chiếu: [Meta Blueprint: tiêu chuẩn quảng cáo](https://business-auth.facebook.com/business/learn/lessons/advertising-standards-best-practices) có đề cập kiểm profanity của creative. Trang Transparency chi tiết chưa truy cập được; rule là cảnh báo rủi ro có ngữ cảnh, không tuyên bố mọi từ/viết tắt đều bị Meta cấm chắc chắn.

Bổ sung trước hồi quy RULE-06: ‘Trị nám triệt để’, ‘Trắng da 100%’ phải giữ cảnh báo high; không làm mất phát hiện claim Spa cũ. Hồi quy REG gồm60case stage01–08 và26case P0, expected giữ nguyên ngoại trừ contract catalog đã ghi trên.

## Gate UI — chốt trước sửa mục3
- UI01: mở lần đầu chỉ bước1, nâng cao đóng, điều hướng bước2/3 bị khóa khi chưa có dữ liệu; 360/390/768/1366/1920 không tràn ngang. Không request AI khi đổi bước.
- UI02: kiểm tra -> bước2, hiển thị đủ tổng cảnh báo; trước tiên3card, mở toàn bộ được; không scroll lồng danh sách. Bấm “Xem đúng câu” chọn đúng UTF16 trong trường gốc (kể cả trong nâng cao), không đổi nội dung.
- UI03: chọn lỗi -> bản đề xuất bước3 có before/after; hủy không đổi bài; apply gọi check mới; nếu recheck lỗi có hoàn tác đúng bản gốc. Chỉnh nguồn khi đề xuất đang mở phải chặn áp dụng cũ.
- UI04: URL Facebook chỉ lấy chữ, phạm vi full-post/text-only hiện rõ và thay đổi làm stale. Điều hướng không mất nội dung/tệp/đồng ý phiên âm.
- UI05: đồng ý phiên âm và chi phí50credit/phút hiển thị cạnh upload trước chọn video; upload gửi consent đã chọn; không tự phiên âm lại khi đổi checkbox. Preview media/timestamp vẫn giữ.
- UI06: thao tác sửa/tối ưu3phiên bản/hook/CTA/offer/save/copy/handoff vẫn truy cập được qua nhóm nâng cao; không tự xuất bản. Tab đối chứng chỉ kiểm sau build, không nhận source harness là kiểm production.
- UI07: AI incomplete giữ thông báo nguyên nhân an toàn; phím Tab/Enter thao tác được; selected repair bị khóa khi stale/chưa chọn, có hướng dẫn rõ.
Các API/auth/provider là fixture cô lập; không ghiDB website. Expected P0 được giữ, cập nhật thao tác mở bước/nâng cao tương ứng luồng UI mới; không sửa assertion để épPASS.

Bổ sung gate phát hành trước chạy: nâng policy epoch từ28.1 lên28.2 để hash kết quả cũ không còn hợp lệ sau thay rule. RULE-15 kiểm hash P0 của input tổng hợp ‘Bình giữ nhiệt500ml.’ là2009a16d0f6adac3d3a58531b8c146d1180f1dd0735d6358014685cf3da6255a; hash mới phải khác và handoff kết quả hash cũ phải bị từ chối. Catalog cũng kiểm nguyên13ngày cũ12/12, policy mới28/12.

Gate hậu phát hành AI-LOCAL-LIVE: chạy checker JS trong image API mới với input tổng hợp ‘Bình giữ nhiệt 500 ml, giá299.000đ.’, provider cấu hình thật; expected configured/providerOK/JSON complete/grounded đều true, không ghiDB website. Process một lần trong bộ nhớ, không bootstrap app, không in key/response bài; đây không phải test OAuth hay billing end-to-end. Không sửa code khi probe đang chạy.

Làm rõ adapter production candidate: cổng4329 phục vụ Next trực tiếp, không cóNginx /api/v1. Browser vẫn fixture. HTTPhealth/guardAPI của mục đối chứng đi qua proxy8080 của baseline; candidateAPI đã chạy50contract trongnetwork-none. Saudeploy, cùng gate này đoAPI mới qua8080. Giữ nguyênexpected200/401; không thêmrewriteNext để ép testPASS.
