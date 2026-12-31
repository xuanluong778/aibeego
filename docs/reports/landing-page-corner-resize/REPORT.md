# Builder: bốn góc resize, chiều cao tự động và giãn hàng

Đã cập nhật [local 8080](http://localhost:8080) lúc 2026-12-30T16:53:06.348Z. Build: `lpb-6793b6a4-9095-4a8c-8794-630ae4ea07f1`.

1. Text/Element chỉ còn bốn tay nắm góc; dấu + về giữa cạnh, vẫn mở/chèn theo đúng hướng. Với cạnh quá ngắn, nút dịch ra ngoài theo kích thước thực sau zoom để không che góc.
2. Kéo ngang góc tự tăng chiều cao theo tỷ lệ. Text scale typography; chiều cao lưu là mức tối thiểu, chữ dài tự nở. Card không cắt nội dung khi resize.
3. Các Element flow trong cột cách 16px; hai Row liên tiếp cách 24px. Giữ gap grid đã cấu hình, kể cả 0. Mobile không tràn ngang.

| Lab | Suite | Run / báo cáo web | PASS | FAILED | Cleanup |
| --- | --- | --- | ---: | ---: | --- |
| 4443 | lp-corner-spacing | [2ad333cbdc7e](http://127.0.0.1:4443/api/runs/2ad333cbdc7e/summary) | 3 | 0 | PASS |
| 4443 | lp-corner-growth | [4f80cde8171d](http://127.0.0.1:4443/api/runs/4f80cde8171d/summary) | 3 | 0 | PASS |
| 4443 | lp-corner-handles | [05abe2ddefad](http://127.0.0.1:4443/api/runs/05abe2ddefad/summary) | 3 | 0 | PASS |
| 4443 | lp-flatsome-typecheck | [eb5aa8c7de5b](http://127.0.0.1:4443/api/runs/eb5aa8c7de5b/summary) | 1 | 0 | PASS |
| 4443 | lp-corner-regression | [847d98c34afd](http://127.0.0.1:4443/api/runs/847d98c34afd/summary) | 11 | 0 | PASS |
| 4444 | lp-corner-local | [60adedf6fb4f](http://127.0.0.1:4444/api/runs/60adedf6fb4f/summary) | 21 | 0 | PASS |
| 4444 | lp-corner-deploy | [524feb743d62](http://127.0.0.1:4444/api/runs/524feb743d62/summary) | 1 | 0 | PASS |
| 4444 | lp-corner-candidate | [feb33ebc11bf](http://127.0.0.1:4444/api/runs/feb33ebc11bf/summary) | 21 | 0 | PASS |
| 4444 | lp-corner-build | [83b5ef71c2ee](http://127.0.0.1:4444/api/runs/83b5ef71c2ee/summary) | 1 | 0 | PASS |

Mỗi gate chỉ đi tiếp khi chức năng và cleanup PASS. Candidate và local chạy trên image Next production thật, với dữ liệu API/auth/autosave cô lập trong browser. Không ghi hoặc restore DB, không gọi Meta/OAuth/CRM thật và không tuyên bố toàn bộ ứng dụng/test design cũ đã được kiểm thử.

Giữ bản Builder đã deploy trước đó (bao gồm Header Dock và ba sửa preset/merge/resize). Overlay đúng năm file Landing Page vào snapshot nguồn đã duyệt; không ghép thay đổi khác trong workspace. Chỉ thay Web; API và 57 dịch vụ còn lại giữ nguyên. Web giữ environment, mount, port và network. Có image rollback riêng. Container/browser test đã được dọn, image/context được giữ làm bằng chứng.

Lịch sử giữ nguyên: cb4147b310bd FAILED + cleanup PASS do CR05 dùng trường Tiêu đề nhưng kỳ vọng vượt contract persist 200 ký tự. Đã giữ nguyên input, đối chiếu contract và ghi điều chỉnh harness trong Test Design; không mở rộng giới hạn sản phẩm ngoài phạm vi. cc529151e152 FAILED + cleanup PASS phát hiện ngưỡng cạnh ngắn đẩy nút + ra ngoài dù còn đủ chỗ sau zoom; đã sửa theo kích thước tay nắm thực và chạy lại. Không đổi dung sai hình học để ép PASS.

Lượt local 87f2bb11fc96 đạt 21/21 chức năng nhưng cleanup ban đầu FAILED vì file overlay trong workspace bị trả về đúng bản trước khi sửa. Đã lưu bản quan sát, đối chiếu hash, áp lại riêng patch của tác vụ lên đúng baseline gốc, xác minh cleanup độc lập rồi chạy lại local; giữ nguyên status FAILED của lượt cũ. Hai file ngoài patch (`dark-theme-utilities.css`, `landing-page-section-rows.ts`) có thay đổi đồng thời được giữ nguyên và không đưa vào image triển khai. Không dùng kết quả source trước đó để chứng nhận hai thay đổi này. Hash/bằng chứng trong concurrentChanges.

Legacy LP-UI-16 yêu cầu 8 tay nắm E/W/N/S đã được yêu cầu mới thay thế. File/oracle cũ được giữ nguyên; CR01..CR09 kiểm chứng hợp đồng mới. Các case FAILED khác (nếu có) giữ đầy đủ trong VERIFICATION.json và Test Lab.

[Test Design](../../test%20case/landing-page-corner-resize/TEST-DESIGN.md) · [Bằng chứng](VERIFICATION.json) · [Input/expected/actual](CASE-LEDGER.json) · [Test Lab nguồn](http://127.0.0.1:4443) · [Test Lab triển khai](http://127.0.0.1:4444)
