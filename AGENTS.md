# Quy ước kiểm thử của chủ dự án

- Khi chạy test, cung cấp báo cáo web tại Test Lab: đọc `scripts/test-lab/README.md`, dùng `node scripts/test-lab/run.cjs <suite>` cho những suite đã có adapter.
- Test mới cần ghi từng bước với input cụ thể, expected được xác định từ yêu cầu/contract trước khi chạy, actual thực tế và PASS/FAILED. Không chỉnh oracle hoặc dữ liệu để chỉ đạt PASS.
- Có setup/teardown và kiểm chứng baseline sau test, kể cả khi assertion lỗi. Test ghi dữ liệu sử dụng môi trường cô lập. Không restore đè DB website để dọn test.
- Chưa có adapter hoặc chưa thực thi phải ghi rõ chưa tự động hóa/chưa chạy. Không đánh dấu 618 case trong test design là đã chạy chỉ vì chạy validator tài liệu hay một bộ regression khác.
- Giữ riêng bằng chứng kết quả test và kết quả cleanup. Cleanup không xác nhận được thì không tuyên bố lượt chạy thành công.
