# Kết quả demo v2 — trường tạo Outline riêng

Đã bổ sung vào bản demo `aibeego-ai-template-outline.html`:

- Mục **Dàn ý nội dung (Outline)** hiển thị sẵn, ô nhập ý mong muốn không bắt buộc và nút **Tạo Outline bằng AI**.
- Tạo riêng dàn ý, không tự viết toàn bộ copy; một tiêu đề theo dịch vụ/thương hiệu và đúng số ý theo2/3/4hộp.
- Sửa tiêu đề/ý, **Dùng Outline này**, sau đó **Tạo nội dung theo Outline**. Người mới vẫn có đường tạo đề xuất một lần.
- Chặn ý trống/trùng/thừa, làm dàn ý cũ hết hiệu lực khi đầu vào/bố cục thay đổi, hủy request cũ và giữ đầu vào.

**Run `2dd598353c96`:5/5 nhóm,42assertions PASS; cleanup PASS.**

Contract trước chạy: `OUTLINE-DEMO-ACCEPTANCE.md`. Test Lab:
http://127.0.0.1:4393. Lệnh:

```powershell
$env:TEST_LAB_PORT='4393'
node scripts/test-lab/run.cjs landing-page-ai-outline-demo
```

Report: `tmp/test-lab-ai-studio-demo/2dd598353c96.json`. Ảnh và bằng chứng
từng input/expected/actual, request ledger và cleanup riêng tại
`tmp/test-lab/2dd598353c96/`.

`AI-OUTLINE05` kiểm trường hiện sẵn, tạo dàn ý cho Mộc Spa/chăm sóc da,
sửa/duyệt ý rồi tạo đúng nội dung, đổi3→4hộp, thiếu/thừa/trùng ý, hủy và đổi
dịch vụ khi đang tạo. Bốn nhóm còn lại hồi quy gợi ý/box/biên tập/Apply/Undo/
validation/Desktop/Mobile/320–1024/light–dark/bàn phím.

Cleanup xác nhận đóng browser/context/server preview tạm và giải phóng port;
source/config và container runtime website không đổi; không DB hoặc request
ngoài demo. Test Lab là trang báo cáo được giữ riêng.

Đây là prototype tương tác dùng dữ liệu mô phỏng, không phải triển khai hoặc
kiểm thử AI thật. V1 và lịch sử test trước đó được giữ nguyên; không deploy,
push hoặc sửa Facebook App Review.
