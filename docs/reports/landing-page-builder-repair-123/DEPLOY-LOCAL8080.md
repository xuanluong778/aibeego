# Deploy Builder lỗi1→2→3 lên local8080

**Đã deploy và kiểm chứng** lúc 2026-12-30T14:42:25.311Z. Website: [localhost8080](http://localhost:8080). Build: `lpb-f34fd4c4-a021-4d7e-bcf0-b638a9641dcc`.

Build từ snapshot nguồn của image Header Dock đã deploy, giữ nguyên các tính năng của bản đó và overlay đúng3file sửa Builder đã test. Không ghép thêm thay đổi workspace ngoài phạm vi. Chỉ thay container Web; API và57service còn lại giữ ID/image/envDigest, Web giữ envDigest/mounts/ports/network. Không ghi/restore DB website, không migration, không đổi App Review/OAuth. Marker BUILD_ID được cập nhật cho cache browser.

| Gate | Run / bằng chứng web | PASS | FAILED | Cleanup |
| --- | --- | ---: | ---: | --- |
|lp-fix123-build|[0e9a943c2b30](http://127.0.0.1:4442/api/runs/0e9a943c2b30/summary)|1|0|PASS|
|lp-fix123-candidate|[2512584ba289](http://127.0.0.1:4442/api/runs/2512584ba289/summary)|13|0|PASS|
|lp-fix123-deploy|[7a78aad1555a](http://127.0.0.1:4442/api/runs/7a78aad1555a/summary)|1|0|PASS|
|lp-fix123-local|[fdbdf4875b18](http://127.0.0.1:4442/api/runs/fdbdf4875b18/summary)|13|0|PASS|

Candidate13case và local808013case chạy trên image Next production thật: artifact/buildID, khóa cột/preset, gộp cột/Undo/Redo/save/reload, nguyên LP-UI-16 và8Flatsome. API/auth/autosave được mock riêng trong browser để không ghi website; không coi là Meta/OAuth/CRM thật hoặc toàn bộ717/315case đã chạy.

Lịch sử: build25c49104e9a1 bị dừng sớm sau compile trong lúc lint/typecheck, giữ FAILED+cleanupPASS. Build5e2fd2ee2407 bị lint Prettier chặn; cùng lúc Web được tác vụ Header Dock thay mới nên cleanup ban đầu FAILED. Đã xác minh57service và env Web không đổi, ghi riêng deploy đồng thời, reconcile cleanupPASS mà không rollback đè Header Dock. Sau đó format đúng3file, xác minh AST tương đương và7sourcecase chạy lại PASS, rồi build từ snapshot Header Dock. Không đổi oracle hoặc tắt lint để ép PASS. Image/context rollback được giữ cho review, các container candidate/browser đã dọn.

[Bằng chứng triển khai](DEPLOY-VERIFICATION.json) · [Input/expected/actual](DEPLOY-CASE-LEDGER.json) · [Test Lab](http://127.0.0.1:4442)
