# Nút Chạy tất cả test và log cho AI — 14/12/2026

Đã cập nhật Test Lab local tại http://127.0.0.1:4318. Tải lại trang bằng Ctrl+F5
để nhận giao diện mới. Thay đổi chỉ nằm trong Test Lab; không sửa backend/UI sản phẩm
hoặc triển khai VPS trong lượt này.

## Cách sử dụng

Bấm **▶ Chạy tất cả test**, kiểm tra danh sách/phạm vi và bấm **Bắt đầu chạy tự động**.
Mặc định chọn các adapter local hiện hành. Có checkbox để thêm môi trường ngoài/VPS
và bộ phiên bản cũ. Bộ API tổng được loại khi đã chọn các adapter API độc lập tương ứng.
UI hiển thị số bộ và số lượt kiểm tra; contract có thể lặp giữa source/compiled/deployed.

Hàng đợi chạy tuần tự, hiện tiến độ, bộ đang chạy, lỗi và các bộ chưa chạy. Test lỗi
vẫn tiếp tục khi cleanup PASS; cleanup chưa PASS sẽ chặn phần còn lại và lượt mới của
runner mới. Dừng sau bộ đang chạy giữ worker thực hiện finally. Đóng tab không dừng test.
Khởi động lại server ghi INTERRUPTED/UNKNOWN và không tự chạy lại hàng đợi.

## Log để AI sửa lỗi

Mỗi run lưu `tmp/test-lab/<runId>/runner/`:

- `events.jsonl`: toàn bộ sự kiện, input/expected/actual và kết quả từng bước.
- `stdout.log`, `stderr.log`: đầy đủ stream sau khi che thông tin xác thực theo mẫu;
  không cắt mốc 12.000 sự kiện hoặc chỉ lưu đuôi stderr như phiên bản cũ.
- `metadata.json`: lệnh chạy, cwd, Node/OS, commit, hash worker/runner/catalog.
- `ai-context.json`, `AI-FIX.md`: dữ liệu máy đọc và tóm tắt lỗi/lệnh tái hiện.
- Log recovery riêng, gồm exit code; recovery in PASS nhưng thoát lỗi vẫn FAILED.

Batch lưu tại `tmp/test-lab/batches/<batchId>.json` và thư mục cùng ID có JSON/Markdown
tổng hợp. Nút **Tải toàn bộ log cho AI** gom mọi run trong batch; **Xem log** mở từng run.
Export có cả log `.log` public do adapter lưu (như compiler log), tên/kích thước artifact,
đồng thời loại file private/env/credential/binary. Log không phải chỉ dẫn để tự thực thi.
Không tự gửi log đến AI bên ngoài, không tự sửa code hoặc thay expected.

Lượt lịch sử chỉ có thể xuất log đã từng lưu; không tái tạo stdout/stderr đã mất.
Runner không thể bổ sung chi tiết mà adapter không emit/ghi file hoặc đã tự xóa.
Hash metadata là của worker/runner/catalog/ghi log, không phải snapshot toàn bộ source
và DB ứng dụng. AI cần workspace/artifact tương ứng khi phân tích.

## Kiểm thử đã thực thi

[Test Lab](http://127.0.0.1:4318) giữ toàn bộ lượt chạy và lịch sử FAILED. Expected được
xác định trước, không sửa oracle để ép PASS. Bảng lấy lượt mới nhất của mỗi suite:

| Suite | Case | Cleanup/baseline | Run ID |
|---|---:|---|---|
| lab-batch-engine | 13/13 | PASS | `766f30ce652e` |
| lab-batch-ui | 6/6 | PASS | `e7f9aadd50d9` |
| unit-lab | 4/4 | PASS | `b736491a2ac6` |

13 contract engine kiểm scope, chạy tuần tự, tiếp tục sau lỗi, dừng khi cleanup lỗi,
nhấp trùng đồng thời, CSRF, stop, restart/JSONL recovery, log hơn 12.000 sự kiện,
redaction, adapter/compiler log, thiếu assertion, xuất AI và recovery exit lỗi.
6 Chromium contract kiểm preview phạm vi, tùy chọn, đóng trang, stop, tải log,
lịch sử/reload và responsive 390/1440px. 4 regression cũ kiểm instrumentation/redaction/HTTP.

Worker test và HTTP/filesystem riêng; không DB website/provider. Finally đóng HTTP,
browser và xóa đúng fixture, kiểm baseline riêng. Lượt đầu engine lỗi đường dẫn hash
Windows và lượt đầu UI thiếu bước mở danh sách thu gọn; giữ FAILED, sửa nguyên nhân
và chạy lại cùng contract. Không thay expected để bỏ qua lỗi.

**Chưa chạy toàn bộ các bộ sản phẩm trong hàng đợi bằng nút mới.** Đã kiểm chứng runner
và UI bằng fixture, cùng bộ regression Test Lab cũ. Việc thêm nút không có nghĩa 688 TC
thiết kế đã chạy. Các mã TC chưa mapping adapter 1–1 vẫn chưa tự động hóa/chưa chạy.

Ảnh thanh thao tác trên Test Lab local đang chạy (chỉ mở preview, không khởi chạy batch):

![Thanh Chạy tất cả trên local](evidence/test-lab-run-all-20261214/toolbar-local.png)

[Ảnh preview phạm vi local](evidence/test-lab-run-all-20261214/plan-local.png) ·
[Ảnh UI hàng đợi với fixture](evidence/test-lab-run-all-20261214/desktop.png) ·
[Ảnh mobile](evidence/test-lab-run-all-20261214/mobile.png)

Source chính: `scripts/test-lab/lab-server.cjs`, `catalog.cjs`, `evidence.cjs`,
`server.cjs`, `app.js`, `index.html`, `style.css`. Hướng dẫn: `scripts/test-lab/README.md`.
