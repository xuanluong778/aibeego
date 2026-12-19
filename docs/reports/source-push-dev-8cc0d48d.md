# Source đồng bộ lên dev

Đích: xuanluong778/aibeego, refs/heads/dev. Checkout riêng dựa trên origin/dev 8cc0d48d, ghép source hiện có từ workspace D:; không force push, không chỉnh index hoặc đổi nhánh của workspace gốc.

Phạm vi: cập nhật CRM/định danh và phân loại khách, chăm sóc sau mua và báo giá, Email Marketing, nguồn chuyển đổi, Content/Autopilot, kết nối và webhook, báo cáo, template ngành, UI và Landing Page, cùng adapter/tài liệu kiểm thử. Phản ánh việc bỏ các file build/legacy đã xóa trong workspace.

Giữ các bản sửa CI/CD, Prisma image packaging, plugin build, công cụ media/backup Worker và adapter kiểm thử trên dev. Không đưa .env, DB dump, upload public/private hoặc artifact/evidence mới vào commit. Kiểm tra mẫu credential có độ tin cậy cao trên các file thêm/sửa không phát hiện credential; các ứng viên literal còn lại là chuỗi giao diện dịch thuật.

## Kiểm chứng trước push

Test Lab tại http://127.0.0.1:4360, bằng chứng input/expected/actual tại tmp/test-lab/<runId> trong checkout này:
- k3s-deploy-contract: 771f3b8a6aed — 33 PASS, cleanup PASS. Offline contract; chưa kiểm K3s/HPA thật ở lượt này.
- unit-1-4: 1f0368b0e5c2 — 11 PASS, cleanup PASS.
- unit-5-9: 9ba6b24d2c9d — 17 PASS, cleanup PASS.
- execution-evidence: 83bb85fe2aa6 — 29 PASS, 1 FAILED, cleanup PASS. EXEC-evidence-18 đối chiếu byte toàn UI với baseline trước nhiệm vụ chuẩn hóa: uiUnchanged=false, schemaUnchanged=true. Giữ nguyên oracle/baseline và lịch sử FAILED; không gọi suite này PASS.

Các test này dùng fixture, không gửi dữ liệu nhà cung cấp hoặc ghi/restore DB website. Chưa chạy toàn bộ 618/688 case, full E2E hay xác minh bản deploy trên VPS. GitHub Actions sẽ kiểm tra/build khi nhánh dev cập nhật; push thành công và deploy thành công là hai kết quả riêng.
