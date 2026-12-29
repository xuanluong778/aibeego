# Triển khai local P0 và kết quả kiểm tra thực tế — 26/12/2026

> Cập nhật sau sửa evidence: [EVIDENCE-RESULTS.md](./EVIDENCE-RESULTS.md) ghi nhận 4/4 case local PASS trên bản API mới. Nội dung bên dưới giữ nguyên kết quả FAILED lịch sử của run b6f5c24c4c6b.

**Đã build production và cập nhật riêng web tại http://localhost:8080. Kiểm tra AI thật FAILED; chưa nghiệm thu toàn bộ luồng. Đã dừng tại LOCAL-02 theo contract. Cleanup PASS, trang gốc không đổi.**

## 1. Bản đã triển khai

- Image: `aibeego-web:lp-ai-p0-20261226-052135-local`.
- Image ID: `sha256:fedc6e779fd671132c536e0054cf54c3eaee9a7b830726e897fb4bd1b9113484`.
- Build ID: `lpb-247585f5-6c60-42ce-9926-2d296b114620`.
- Build: shared TypeScript + Next.js production 15.5.29 hoàn tất, tạo 85 trang tĩnh; có warning lint không chặn build. Không bỏ qua type check/lint để làm build thành công.
- Bundle đã có `data-content-scope` và `data-review-issue`, xác nhận chứa hai sửa P0.
- Chỉ recreate `marketingspa-web`; env digest/mounts/ports giữ nguyên; API/worker/nginx/PostgreSQL/Redis và các container còn lại giữ baseline.
- Image rollback giữ tại `aibeego-web:before-lp-ai-p0-20261226-052135`.

Lệnh áp dụng lại đúng bản local này (đã triển khai, không cần chạy lại):

```powershell
docker compose -f docker-compose.yml -f docker-compose.local-db.yml -f deploy/local-lp-ai-p0.yml up -d --no-deps --no-build web
```

Rollback khi cần dùng `tmp/lp-ai-p0-local-release/compose.rollback.json` ở vị trí override cuối, cùng `--no-deps --no-build web`. Không restore DB và không xóa container trang chủ Spa đang chạy riêng.

## 2. Kết quả tại Test Lab

Test Lab: http://127.0.0.1:4396. Suite `lp-ai-p0-local`, run **`b6f5c24c4c6b`**. Contract chốt trước chạy: [LOCAL-ACCEPTANCE.md](./LOCAL-ACCEPTANCE.md).

| Case | Kết quả | Actual |
|---|---|---|
| LOCAL-01 — runtime/health | PASS | `/login`, `/landing-pages`, `/api/v1/health`, `/api/v1/ready` đều 200; đúng image/build; env web và container ngoài web giữ nguyên. |
| LOCAL-02 — AI thật | **FAILED** | 4/4 provider calls thành công (DeepSeek, deepseek-chat), nhưng **0 proposal nguồn ai**. Có 84 lỗi `AI_EVIDENCE_INVALID`; response dùng fallback toàn bộ. H1 fallback đúng ngành không đủ để tính AI thật PASS. |
| LOCAL-03 — UI Apply/save/reload/Undo/Redo | **NOT_RUN** | Dừng sau LOCAL-02 FAILED, chưa mở Builder copy trong browser. |
| LOCAL-04 — mobile/Review UI | **NOT_RUN** | Chưa tới lượt. Không coi source/hash hoặc test fixture cũ thay cho kiểm tra deployed UI. |
| Cleanup | **PASS** | Không có browser còn mở/copy trong bộ nhớ; source/runtime sau triển khai không đổi trong run; hash draft/published trang gốc giữ nguyên; không forward request ghi. |

Không chuyển FAILED thành PASS chỉ vì provider HTTP200 hoặc fallback có chữ dùng được. 15 case P0 + 5 hồi quy PASS ở [RESULTS.md](./RESULTS.md) là kết quả lớp source/UI fixture trước triển khai, không thay thế hai case deployed UI đang NOT_RUN ở đây.

## 3. Lỗi phát hiện và hướng xử lý

Đã đối chiếu hàm validator **đang chạy trong API** với source `packages/shared/src/landing-page-template-content-plan.ts`: mỗi chuỗi evidence phải là trích đoạn có trong dữ liệu được phép của slot (`source.includes(quote)`). Response bị gắn `AI_EVIDENCE_INVALID` khi điều kiện đó không đạt. Nhánh repair hiện tập trung thiếu slot, độ dài, tiêu đề chung và unsupported assertion, chưa xử lý `AI_EVIDENCE_INVALID`.

Lỗi xuất hiện ở luồng sinh/kiểm chứng bằng chứng của AI; **không phải lỗi radio/duyệt thay thế P0**. API được giữ nguyên image trước triển khai, không có sửa validator trong đợt này. Chưa lưu raw response provider nên chưa chốt được từng evidence sai ở chữ hoa/thường, diễn đạt lại, slot role hay quote cụ thể. Không suy ra mọi lượt tạo của mọi người dùng đều thất bại.

Thứ tự xử lý tiếp theo:

1. Bổ sung fixture và capture evidence đã lọc để tái hiện, giữ nguyên expected kiểm chứng dữ kiện.
2. Ràng buộc AI trả evidence đúng dữ kiện/ID đã cấp và repair có giới hạn khi evidence không hợp lệ; **không tắt kiểm chứng hoặc chấp nhận mọi quote**.
3. Chạy LOCAL-02 lại; chỉ sau chức năng + cleanup PASS mới chạy LOCAL-03/04 còn lại.

Chưa sửa lỗi sinh/validator này vì yêu cầu hiện tại là triển khai hai sửa P0 và kiểm tra; không mở rộng sang các mục P1/P2. Chưa nâng cấp Outline toàn trang.

## 4. Phạm vi kiểm tra và dữ liệu

- Đọc trang Sương Spa ID `2a68892a-e811-4647-a29c-600827b46cc8` bằng `BEGIN READ ONLY`/`ROLLBACK`; copy nằm trong bộ nhớ, bỏ CRM thật và thêm khóa một box để chuẩn bị kiểm tra.
- Gọi LandingPageAiService/OpenAiService đã compile trong child process của API, dùng provider thật theo cấu hình sẵn có. Chỉ credit ledger là fixture bộ nhớ; không sửa tài khoản/credit website, không kiểm thử billing/auth HTTP thật.
- Không ghi DB website, không publish trang gốc, không gửi Form/CRM hoặc gọi Meta/OAuth thật. Không đổi cấu hình domain `marketingautoaz.com`, Auth, Sidebar, scopes/callback/Pages hoặc policies.
- Web mới vẫn được giữ chạy: health PASS, lỗi AI được phát hiện ở API giữ nguyên. Rollback riêng web không sửa được lỗi kiểm chứng AI đó.

Evidence: `tmp/test-lab/b6f5c24c4c6b/baseline.json`, `real-ai-response.json`, `cleanup.json`; log build và metadata release trong `tmp/lp-ai-p0-local-release/`. [Đối chiếu sau triển khai](./LOCAL-VERIFICATION.json).
