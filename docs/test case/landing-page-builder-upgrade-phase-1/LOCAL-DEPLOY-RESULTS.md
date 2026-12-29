# Cập nhật website local và kiểm tra sau cập nhật — Phase 1 P0/P1

Ngày: 20/12/2026. **Đã áp dụng hai image vừa build vào Web và API đang phục vụ [localhost:8080](http://localhost:8080). Kiểm tra sau cập nhật: 8 nhóm / 20 assertion PASS; cleanup PASS.**

## 1. Phiên bản đang chạy

| Thành phần | Kết quả |
|---|---|
| Web image | `aibeego-web:phase1-p0-p1-20261220-144756-local` |
| Web runtime image ID | `sha256:7e222e0febe6a1d77d7a698eebefdd59d0bd81c56132898d34952b04c71f8655` |
| API image | `aibeego-api:phase1-p0-p1-20261220-144756-local` |
| API runtime image ID | `sha256:71fc875e4a876b67aeb781a637f6ac34422bf77378c54320a5e038b4af6d57ec` |
| Next/Public Builder Build ID | `lpb-ab1ef300-c408-4d56-ab46-b01d41318f50` |
| Web container | `5b4074e8bbfe30c211de266b1060b51cf4f8752e189c84a8665d171cc89a290f` |
| API container | `3fda49f36208dace63961414a3efdcd2a1f3fd67a0f2bb07f2064ba393bda62b` |

Đã kiểm image digest khớp artifact có smoke test PASS trước khi cập nhật. Retag local `aibeego-web:latest` và `aibeego-api:latest`, recreate lần lượt API rồi Web bằng Compose `--no-deps --no-build`. Public version được đồng bộ do website có bind mount thư mục public; kiểm/reload nginx sau cập nhật.

Preflight so cấu hình Compose với runtime cũ: toàn bộ biến môi trường khớp. Sau cập nhật xác nhận hash môi trường, ports, mount set và network aliases giữ nguyên cho Web/API. Không rebuild image hoặc chạy migration trong lượt này.

## 2. Bằng chứng kiểm tra sau cập nhật

[Test Lab deployed — cổng 4369](http://127.0.0.1:4369). Suite `landing-page-phase1-deployed`, chạy bằng `node scripts/test-lab/run.cjs landing-page-phase1-deployed` với `TEST_LAB_PORT=4369`.

Run: [4a9409d5fd59.json](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab-phase1-deployed/4a9409d5fd59.json>). **8 nhóm, 20 assertion PASS; cleanup PASS.** Input, expected đặt trước, actual và kết quả từng bước được ghi trong Test Lab.

| Nhóm | Kết quả được kiểm thực tế |
|---|---|
| LPB1-DEPLOY-01 | Web/API chạy đúng digest; `/login`, `/api/v1/health`, `/api/v1/ready` HTTP200; `/api/v1/auth/me` không xác thực HTTP401; public Build ID đúng; shared package trong API đang chạy reject explicit Row không tồn tại |
| LPB1-AUD-UI01 | Cột phải đang khóa: splitter không làm thay đổi 6/6 |
| LPB1-AUD-UI02 | Equal 3 cột xóa cột giữa: còn 2 Column / 2 track |
| LPB1-AUD-UI03 | Tablet gap0, Mobile không override: computed gap đều 0px |
| LPB1-AUD-UI05 | Thêm Text khi đủ80 block: không mất ID cũ, không thêm ID mới |
| LPB1-DEPLOY-02 | Inspector hiển thị padding kế thừa; sửa Mobile không đổi Desktop; xóa Mobile override quay về Tablet12 |
| LPB1-DEPLOY-03 | Duplicate Row trong Builder production: autosave fixture có Form/CTA bản sao, anchor và URL trỏ đúng Form sao, ID bản gốc được giữ |
| LPB1-DEPLOY-04 | Mở Move menu rồi khóa Row nguồn: bấm target cũ vẫn bị chặn. Mở khóa rồi Move thành công, giữ ID phần tử |

Các case browser dùng **bundle Next.js production thật đang phục vụ tại localhost:8080**. Auth/API/autosave được intercept trong context mới với fixture bộ nhớ. Thao tác tạo/sửa không gửi vào landing page thật. API/live readiness và image kiểm read-only. Không restore DB website để cleanup.

Probe cũ giữ nguyên expected và input. Chỉ thay đường điều hướng harness sang route Builder thật `/landing-pages/builder/qa-resize-page`; không chèn test DOM hoặc thay handler sản phẩm. Case về phạm vi feature flag chưa chốt được tách khỏi suite sáu lỗi đã giao, không chuyển FAIL lịch sử thành PASS.

Ảnh thực tế: [splitter khóa](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/4a9409d5fd59/audit-locked-splitter.png>), [xóa cột Equal](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/4a9409d5fd59/audit-equal-delete.png>), [padding kế thừa](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/4a9409d5fd59/p1-inherited-padding-inspector.png>), [Duplicate Row](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/4a9409d5fd59/production-duplicate-row.png>), [Move và khóa nguồn](<D:/Backup VPS/Backup new/aibeego/tmp/test-lab/4a9409d5fd59/production-move-lock.png>).

## 3. Cleanup và baseline tách riêng

- Context/browser của lượt kiểm tra được đóng: browserClosed=true, errors rỗng.
- Trong suốt test, container ID/image/mounts của website giữ nguyên so baseline **sau cập nhật**. Không dừng Web/API đang phục vụ để cleanup.
- So baseline **trước cập nhật**: nginx, postgres, redis, worker giữ nguyên container ID/image. Nginx chỉ reload cấu hình.
- Report server4369 được giữ để người dùng xem báo cáo, không phải tài nguyên fixture sót.
- [Final verification](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-deploy-20261220/final-verification.json>), [deployment metadata](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-deploy-20261220/deployment.json>), [baseline trước cập nhật](<D:/Backup VPS/Backup new/aibeego/tmp/landing-phase1-local-deploy-20261220/baseline.json>).

## 4. Bản quay lui được giữ

Đã giữ image cũ bằng hai tag:

- `aibeego-web:before-phase1-p0-p1-20261220-144756-local`
- `aibeego-api:before-phase1-p0-p1-20261220-144756-local`

Script rollback: `node tmp/landing-phase1-local-deploy-20261220/deploy.cjs --rollback`. Script khôi phục tag local, public version và recreate hai service, không restore DB. Không thực thi rollback vì cập nhật và kiểm tra đều thành công; không coi việc giữ script/tag là đã diễn tập rollback.

## 5. Phạm vi kết luận

Trang đăng nhập và cơ chế bảo vệ API đã được kiểm HTTP; chưa đăng nhập tài khoản thật. Builder được kiểm bằng fixture auth/API để cô lập dữ liệu. Chưa kiểm toàn bộ72case, full performance D08, gửi lead/CRM thật hoặc mọi luồng API persistence. Những phần feature flag/native card/keyboard còn theo [báo cáo P1](P1-FIX-RESULTS.md).

Đây là cập nhật website local. Không push GitHub hoặc triển khai VPS/domain public trong lượt này.
