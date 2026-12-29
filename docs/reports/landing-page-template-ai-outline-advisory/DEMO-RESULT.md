# Kết quả kiểm giao diện demo tương tác

Prototype: `aibeego-ai-template-studio.html` trong thư mục visualization của cuộc trò chuyện. Màu xanh đậm/cam; form điền sẵn, gợi ý AI mô phỏng, Outline chỉnh được, bố cục mẫu 2/3/4 hộp, Desktop/Mobile, viết lại từng phần, áp dụng/hoàn tác bản nháp demo.

**Run `e2de01c0d598`: 4/4 nhóm, 31 assertions PASS; cleanup PASS.**

Test Lab: http://127.0.0.1:4393. Chạy lại bằng:

```powershell
$env:TEST_LAB_PORT='4393'
node scripts/test-lab/run.cjs landing-page-ai-studio-demo
```

Contract trước chạy: `DEMO-ACCEPTANCE.md`. Report JSON:
`tmp/test-lab-ai-studio-demo/e2de01c0d598.json`. Ảnh, input/expected/actual,
request ledger và cleanup riêng tại `tmp/test-lab/e2de01c0d598/`.

## Phạm vi đã kiểm

1. Gợi ý mô tả/khách hàng chọn được; Outline 3 ý chỉnh được; tạo đúng3hộp, đúng chủ đề và thương hiệu.
2. Mẫu2/3/4hộp được điền đủ. Đổi cấu trúc khóa áp dụng tới khi tạo lại. Sửa chữ phản ánh vào preview; viết lại nhóm hộp giữ Hero/Form; đổi dịch vụ không sót chủ đề cũ. Chiều cao card cùng hàng chênh không quá2px.
3. Brand trống chặn tạo và focus đúng ô; hủy giữ dữ liệu. Desktop/Mobile đổi layout; Apply/Undo chỉ thay trạng thái demo; Form không gửi lead.
4. 1024/768/390/320 × light/dark không tràn ngang, màu thương hiệu cố định, đủ control; Enter kích hoạt Tạo. Không JS error.

## Cleanup và bảo vệ website

Browser/context và server preview tạm đã đóng, port tạm giải phóng; source/config và container runtime website trước/sau không đổi. Không dùng DB website, không gọi AI provider/Meta/API ứng dụng hoặc request ngoài demo. Test Lab4393 được giữ làm trang báo cáo, không phải server preview tạm.

Không nhận kết quả này là nghiệm thu hoặc triển khai tính năng AI production. Không deploy, push hoặc thay đổi Facebook App Review.

## Lịch sử giữ nguyên

- `189227b649c8`: FAILED, cleanup PASS. Kiểm chủ đề dùng `innerText` bị CSS uppercase biến dạng chữ hoa/thường. Sửa thao tác đọc thành `textContent`, giữ expected đúng dịch vụ; không nhận lượt lỗi là PASS.
- `1d80c00565ec`:3nhóm PASS, responsive FAILED, cleanup PASS. Root dùng content-box khiến border cộng thêm2px vào100% chiều rộng. Sửa box-sizing của root; không che overflow hoặc nới expected.
- `e2de01c0d598`:4nhóm/31assertions PASS, cleanup PASS sau sửa. Phần chỉnh chữ mặc định thu gọn, người dùng mở từng phần khi cần.
