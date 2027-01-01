# Image upload CI repair — contract trước thực thi

Baseline: `578ff4eef76cd164fca7c91f9969d4762e2e3c68`, kế thừa run CI `52935712843`, run Test Lab `7177d5bd555e` FAILED, cleanup PASS. Cả IMG-3-1/3/4 báo `computeUsedStorageBytes is not defined` trong fixture AST, chưa phải bằng chứng lỗi upload production.

Phạm vi: dependency của fixture `plan-storage.ts`; giữ nguyên source app, quota, expected của stage-3, workflow, OAuth và renderer v2. Không bỏ qua assertion, không thay dữ liệu để ép PASS.

## Thứ tự và điều kiện chuyển bước

1. Tái hiện IMG-3-1 cô lập, lưu FAILED + cleanup riêng. Bổ sung helper thực từ source, không stub trả zero. Chạy IMG-3-1 tới PASS + cleanup PASS.
2. IMG-3-3: PASS + cleanup PASS mới tiếp tục.
3. IMG-3-4: PASS + cleanup PASS mới tiếp tục.
4. Kiểm tra fixture không che mất lỗi quota/COMMIT, sau đó toàn bộ stage-3, stage-2, stage-4 và chuỗi checks CI hiện có, đúng thứ tự workflow. Không vượt qua suite FAILED.

## Test Case kế thừa — expected giữ nguyên

| ID | Input | Expected trước chạy |
|---|---|---|
| IMG-3-1 | PNG 2400×1200, org-fixture/page-fixture, artwork | Response 5 key cũ; byte file = sizeBytes = ledger; MIME/extension và đường dẫn tenant đúng |
| IMG-3-3 | background.mp4, bytes `fixture-video-no-transcode` | MIME video/mp4, byte giữ nguyên, tên gốc background.mp4 |
| IMG-3-4 | sample.png 2400×1200, org-fixture | Response 5 key cũ; PNG/JPEG đọc được, size đúng; một ledger |
| IMG-3-2/5/6 | Cross-org; input vượt uploadMb; lỗi COMMIT | 403 trước ghi; PLAN_LIMIT_REACHED không ghi; lỗi COMMIT xóa file và rollback ledger |

## Kiểm tra bổ sung cho fixture (expected cố định)

| ID | Input | Expected trước chạy |
|---|---|---|
| IMG-FIX-1 | storageMb=0; upload 4 byte, uploadMb=10 | PLAN_LIMIT_REACHED trước ghi; zero ledger/file. Dùng helper quota thực |
| IMG-FIX-2 | commitFail=true; upload 4 byte | Callback đã ghi file và ledger, lỗi chính xác `fixture commit failure`, sau rollback zero ledger/file |

## Cô lập và cleanup

Linux Node20, pnpm frozen lock, Sharp native thật. Dependency install trong container riêng, không mount `.env`, Docker socket hoặc uploads/DB website. Test network none sau install; fixture DB trong bộ nhớ, file dưới thư mục tạm. Source production bind read-only hoặc copy riêng; không bootstrap app/seed/migrate. Kiểm baseline source/env và container website trước/sau; xóa container test, xác nhận không tồn tài nguyên theo nhãn. Expected/actual từng case và cleanup xuất Test Lab; FAILED cũ giữ nguyên.

Full checks CI ở môi trường Linux cô lập không tương đương GitHub run SUCCESS cho tới khi chạy đúng commit trên GitHub. Build/publish/deploy ứng dụng không nằm trong sửa fixture này.
