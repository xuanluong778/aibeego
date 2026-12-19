# Push dev — source lint và checklist hiện hành

Đích: origin/dev của xuanluong778/aibeego. Source ghép trên d4c65305, giữ CI/CD, Docker/K3s, proxy hardening và 132 entry Test Lab cũ; thêm các adapter audit mà không sửa oracle lịch sử. Giữ source checklist mới nhất từ workspace D: (Textarea tự co giãn), chỉ chuẩn hóa LF. Source intent tiếng Việt dùng phiên bản local đã kiểm kê. Marker build local không đưa vào commit; CI build tự sinh lại.

## Kiểm tra và sửa thiếu tài liệu nguồn

Test Lab candidate: http://127.0.0.1:4361.
- publish-lint-dev, e10757ec27c2: 15 PASS / 1 FAILED, cleanup PASS. Prisma validate/generate/formatter, build Shared/Database, 5 full typecheck và 3 full lint đều PASS. Flow check phát hiện thiếu deploy/publishing-websites-20261212/README.md được FLOW-079 tham chiếu.
- Shell đã tiếp tục commit/push 8f1b7481 sau lỗi kiểm tra trên. Đây là lỗi bước chặn trước push, không phải báo cáo toàn bộ gate đã PASS. Đã hủy hai lượt Actions 50436197922 / 50436197883 trước khi deploy để hoàn tất bản bổ sung.
- Bổ sung nguyên bộ 8 file source nhỏ của release publishing-websites-20261212 từ workspace; không chép runtime/env/DB data. Giữ link và contract cũ, không sửa expected để bỏ lỗi thiếu file.
- publish-lint-docs, 3fa4c41480c2: 3/3 PASS, cleanup PASS. Flow inventory, Design 717 ID và 24 unit planner đạt.
- Source ứng dụng không thay đổi giữa lượt full check và lượt sửa tài liệu. Không cần lặp typecheck/lint cho thay đổi chỉ ở tài liệu/source deployment lịch sử; toàn bộ bằng chứng FAILED được giữ nguyên.

Không gọi scripts deploy lịch sử này. Chúng được lưu để khớp tài liệu/nguồn tham chiếu, không thay CI/CD K3s hiện hành.

## Phạm vi

Full lint API/Worker/Web có 0 error; warnings giữ đúng severity và đầy đủ trong JSON kèm theo. Các suite local audit cần snapshot/toolchain đã mô tả trong README; chúng không phải chứng nhận CI portable hay thực thi 717 case nghiệp vụ. Regression source của đợt lint trước được ghi riêng ở docs/reports/lint-remediation.

Không đưa .env, DB dump, dữ liệu upload vào bản push. Kiểm tra local dùng fixture DB URL 127.0.0.1:9, không migration/seed/restore/ghi DB website. Cleanup tách riêng với assertion. Không force push.

Commit bổ sung chỉ được push khi bước kiểm chứng và commit đều exit 0; trạng thái deploy cuối cùng cần xem lượt Actions của commit mới.
