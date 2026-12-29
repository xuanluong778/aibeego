# Kết quả triển khai Landing Page AI CRO

**Cập nhật local8080:** bản kết hợp hiện có CRO,4/4 case production và cleanup PASS (`3cb7c569987a`). Xem [LOCAL-RESULTS.md](./LOCAL-RESULTS.md). Phần dưới là kết quả source trước deploy, không coi73 nhóm đã chạy lại trên production. Lỗi lint phát hiện khi build đã được sửa tên pure utility/Prettier;6 lượt facts chạy lại PASS và full API/web candidate build PASS, không tắt lint.

Trạng thái: **PASS trong phạm vi source và môi trường cô lập** — 73/73 case/nhóm, cleanup từng lượt PASS. Gồm72 nhóm chức năng và1 nhóm typecheck16 file; không phải toàn bộ Builder hoặc nghiệm thu AI/provider thật.

Test Lab: http://127.0.0.1:4404. Contract: [Test Design](./TEST-DESIGN.md), [Test Case](./TEST-CASES.md). Kết quả từng bước/input/expected/actual và cleanup riêng được lưu tại Test Lab; JSON tổng hợp hiện hành: [CURRENT-RESULTS.json](./CURRENT-RESULTS.json).

Đã triển khai source cho sáu hạng mục: Form semantics; CTA theo hành động; mục đích Countdown; phân vai Outline toàn trang và review đoạn lặp; metadata ảnh theo dịch vụ và review ảnh chưa xác định; tái sử dụng dữ kiện catalog với nháp riêng theo dịch vụ.

## Kết quả nghiệm thu và phạm vi bảo vệ

- [Bảng17 suite/73 case và cleanup riêng](./ACCEPTED-RUNS.md), tổng162 assertions. 26 case/nhóm mới +47 hồi quy; không cộng lượt chạy lại thành case mới. Các lượt nghiệm thu cuối đều chạy sau baseline mới khi chủ dự án dừng tác vụ sửa đồng thời.
- Builder thật (auth/provider/save fixture): Apply → autosave ACK → Undo → Redo → reload PASS hai lượt liên tiếp `2eca0f1eb430`, `a954ca561874`; [ảnh sau reload](../../../tmp/test-lab/a954ca561874/builder-cro-reload.png). Mỗi lượt phải hoàn tất và cleanup PASS trước gate tiếp theo; hàng đợi đã dừng ở các lỗi như lịch sử dưới đây.
- Typecheck16/noEmit PASS `88d66666ebdc`; sidebar17 PASS `b62cdc244b2e`. Calendar và dữ kiện UI đã chạy lại trên browser đúng package153.0.8010.12 (`fb7600954e87`, `dab3b2e5a7f3`). Không còn cần lượt nghiệm thu nào trong73 nhóm đã lập.
- [Bằng chứng source/runtime/page](../../reports/landing-page-ai-cro-content-audit/IMPLEMENTATION-VERIFICATION.json): đúng10 file sản phẩm trong Landing Page AI (7 file hiện có +3 helper mới); giữ nguyên11 file Content Marketing từ tác vụ khác, không có file source/config ngoài danh sách thay đổi so với baseline. Source từ baseline tiếp tục đến cuối bất biến.
- Runtime58/58 container giữ nguyên ID/image/env digest/running. Auth/Facebook/OAuth/webhook và cấu hình website không bị task này sửa; đây là đối chiếu source/runtime, **không phải** test Facebook App Review/Meta thật.
- Trang gốc `c82acea0-a113-46a7-a42e-f46b96625ce7` được kiểm READ ONLY và giữ nguyên draft/published/template/updatedAt, digest `0b0a0672065b3bd8bd4745f9d92384f919c5df17c01420c896b555188f042d5b`. Không ghi/restore DB website.

## Lịch sử lỗi được giữ nguyên

1. `d7c12b14dad3`: FORM01 FAILED trước sửa, đúng lỗi service/preferred_date trùng nhãn; cleanup PASS. Sau sửa `d11ba44064de` PASS3/3.
2. `350ba07087ef`: UI dữ kiện FAILED do giá900000 chưa định dạng900.000; cleanup PASS. Sửa code hiển thị, giữ expected; các lượt sau PASS.
3. `202bd5d1dedd`: typecheck15 FAILED vì Prisma client trong image cũ thiếu `lpSpaExperienceEnabled` đã có trong schema dự án; cleanup PASS. Sửa setup: generate client từ schema hiện tại vào /output, engine none, network none, không kết nối/migrate DB. `3cab885b165c` PASS; expected0 lỗi/15 file/noEmit được giữ.
4. `e2c77d0112d0`: MEDIA03 FAILED do một ảnh phát sinh hai cảnh báo cùng loại; cleanup PASS. Sửa deduplicate theo kind/block/slot; giữ expected một cảnh báo, lượt `61b5669ab8a7` PASS.
5. `a9d44cb88ea6`: Builder fixture dùng sai endpoint Outline nên timeout; cleanup PASS. Sửa adapter dùng đúng route `/ai-template-content/outline` của controller, không sửa expected sản phẩm.
6. `b78efcb37ba1`: Builder fixture gọi sai thứ tự tham số tổng hợp coverage nên trả lỗi; cleanup PASS. Sửa adapter theo signature source, giữ oracle Apply/Undo/Redo/autosave/reload.
7. `a742987a9f2e`: Apply/autosave/Undo PASS nhưng Chromium crash khi reload; case FAILED, cleanup PASS. Không ghi nhận chức năng này PASS từ các assertion đã chạy. Lượt `20610ad546a2` chạy lại với DOMContentLoaded và đợi headline thực sự hiển thị sau reload thì PASS; không tuyên bố đã sửa lỗi native browser.
8. `75c94ed92118`: typecheck chức năng PASS, cleanup đầu tiên FAILED vì source bị tác vụ Content Marketing sửa đồng thời. Cleanup gốc FAILED được giữ nguyên; recovery lần1 FAILED vì chưa ghi đủ source drift. Sau khi chủ dự án xác nhận dừng tác vụ kia, ghi nhận đủ11 file Content Marketing (giữ nguyên) và renderer được sửa sau lượt test; recovery tài nguyên PASS với so khớp hash chính xác, runtime giữ nguyên, container test đã xóa. Status lượt75 **vẫn FAILED**, không dùng làm nghiệm thu. [Cleanup gốc](../../../tmp/test-lab/75c94ed92118/cleanup-original-failed.json), [recovery lần1](../../../tmp/test-lab/75c94ed92118/cleanup-resource-recovery-attempt1.json), [resource recovery](../../../tmp/test-lab/75c94ed92118/cleanup-resource-recovery.json).
9. `be42760113e6`: Chromium tiếp tục crash tại reload; case FAILED, cleanup PASS, hàng đợi dừng trước regression. Assertion mới xác nhận không còn dòng Timezone và timer vẫn hiển thị đã PASS; Apply/autosave/Undo PASS nhưng không suy thành toàn case PASS. DOM trước reload938 elements/heap khoảng47MB, không có lỗi JS hoặc request ngoài fixture. Bổ sung log Chromium/CDP để chẩn đoán, không tự retry trong case hoặc bỏ bước reload.
10. `ef8b67e675eb`: chẩn đoán ghi CDP renderer crash code `-2147483645` (`0x80000003`), cleanup PASS. Sửa fixture trả404 cho asset thiếu thay vì HTML/font không hợp lệ, đồng thời chờ client ACK trước thao tác kế tiếp; không hạ oracle.
11. `a36e8dff697d`: dù assertion client đã ACK PASS, Chromium vẫn crash tại reload; cleanup PASS. Vì vậy không kết luận chỉ do đồng bộ autosave. Đối chiếu package metadata: Playwright1.63.0 yêu cầu revision1243/Chromium153, scaffold lại ép revision1217/Chromium147. Sửa adapter CRO dùng browser headless mặc định đúng package; không sửa app để né crash. `2eca0f1eb430` và `a954ca561874` chạy toàn kịch bản PASS+cleanup PASS hai lượt liên tiếp trên153.0.8010.12; chỉ sau đó mới chuyển tiếp. Lượt lặp không cộng thêm case phân biệt.

Bộ cài browser tự GC các cache cũ; đã khôi phục Chromium1217/headless1217/Firefox1511/WebKit2272 từ CDN chính thức. [Bằng chứng khôi phục](../../../tmp/lp-ai-cro-browser-recovery/restoration-verification.json). Đã dọn bốn zip cài đặt (484.006.652 byte), giữ cache đã khôi phục và bằng chứng: [installer cleanup](../../../tmp/lp-ai-cro-browser-recovery/installer-cleanup.json). Chrome người dùng không đổi; không coi việc khôi phục cache là test UI Firefox/WebKit đã chạy.

Typecheck cuối `88d66666ebdc`:16 target, không lỗi target, noEmit, cleanup PASS. Có một diagnostic dependency ngoài target (`sharp` trong image build cũ), không nhận full monorepo typecheck PASS. Source sau khi tiếp tục được chụp baseline mới; mọi lượt nghiệm thu cuối phải PASS chức năng và cleanup theo baseline này.

Lượt batch đầu được dừng trước gate tiếp theo để bổ sung kiểm tra phục hồi nháp dịch vụ tự nhập không có ID. Không tính lượt điều phối bị dừng là chức năng FAILED; kết quả/cleanup từng worker vẫn giữ riêng.

## Giới hạn

- Test chức năng dùng source thật, nhưng provider/auth/save/Prisma là fixture cô lập; không nhận PASS cho LLM trả phí hoặc chuyển đổi quảng cáo thực tế.
- Kiểm tra ảnh hiện dùng metadata/tên/chủ đề và các ảnh mẫu đã nhận diện, không phải hệ thống thị giác đã kiểm chứng mọi ảnh. Ảnh không rõ vẫn cần người dùng duyệt; không tự chứng nhận ảnh kết quả khách hàng.
- Nháp theo dịch vụ được giữ khi chuyển qua lại trong cùng phiên dialog. Không tự sửa danh mục gốc hoặc trang đã xuất bản.
- Tại thời điểm nghiệm thu73 nhóm source, chưa cập nhật local8080 hoặc push/deploy. Kết quả triển khai tiếp theo được ghi riêng tại LOCAL-RESULTS.md; không sửa Auth/Facebook App Review hoặc cấu hình domain.
- Không quy đổi kết quả thành toàn bộ618/688 case Builder; UAT người mới/Meta thật/A-B test chưa chạy.

Khi kết thúc đợt source ban đầu, local8080 vẫn dùng build cũ. Đợt deploy sau đó đã được nghiệm thu riêng tại [LOCAL-RESULTS.md](./LOCAL-RESULTS.md), không suy ra từ73 nhóm source. LLM thật/UAT/conversion thực tế vẫn chưa được nhận PASS.
