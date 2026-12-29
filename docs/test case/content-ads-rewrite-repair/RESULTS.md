# Sửa bản AI giữ nguyên claim — đã nghiệm thu local8080

## Chẩn đoán

Đọc cached check đúng ID `ai:misleading-claims:primaryText::1174`: quote nói về việc xây hệ thống Web End-to-End; có5finding, một số span lồng nhau. Lỗi hiện tại là generator trả đoạn giữ nguyên; verifier chặn đúng. Đây không phải lỗi landing trước đó. Cache không lưu nội dung bản AI bị từ chối, nên không tuyên bố đã đọc raw response cũ của provider.

Generator trước đây chỉ được yêu cầu viết lại rồi dừng ngay khi verifier phát hiện chưa xử lý. Đã bổ sung prompt giải quyết đúng quote/reason/suggestion và cho rewrite thử lại đúng1 lượt bằng input gốc + phạm vi gốc + bản không đạt + lỗi kiểm chứng. Bản thứ2 vẫn qua facts guard và semantic verifier cũ. Không retry generator khi JSON/transport/verification unavailable. Tối đa2 lần sinh; không vòng lặp vô hạn, không tự áp dụng vào bài.

Chỉ sửa `apps/api/src/content-marketing/content-ads-studio/studio.optimize.ts`. Không sửa UI/CSS/Web, verifier, OAuth/App Review, billing hoặc DB schema. Không cần rebuild Web; imageAPI chỉ overlay optimize.js và source map.

## Lịch sử gate

[Test Lab hiện tại](http://127.0.0.1:4421). Expected trước sửa: [TEST-DESIGN.md](TEST-DESIGN.md). Input/expected/actual và cleanup tách riêng trong từng run.

| Run | Gate | Test | Cleanup |
| --- | --- | --- | --- |
| `ee750a36b2ed` |14case trước sửa |9FAILED,5PASS | Ban đầuFAILED vì runtime Docker khác baseline; recovery-only xác nhận PASS |
| `cdf9b5772d27` |14case sau sửa |14/14PASS |PASS |
| `9a8e754605f7` |14case sau định dạng |14/14PASS |PASS |
| `482facc45cf5` |Hồi quy logic |86/86PASS |PASS |
| `a74a16c02a3f` |Hồi quy trang đích |9/9PASS |PASS |
| `902f6733c3aa` |Compile API |1/1PASS |PASS |
| `e6b8c1c96b9f` |Build API overlay |1/1PASS |PASS |
| `d1434df2b902` |14case compiledAPI |14/14PASS |PASS |
| `cb47d28b0b74` |Provider thật trước deploy |1/1PASS |PASS |
| `9172c3a7f664` |API hậu deploy |14/14PASS |PASS |
| `3d0b8bbd457f` |Provider thật hậu deploy |1/1PASS |PASS |
| `7fa9418bb127` |UI hậu deploy đầu |24/25PASS; LOCAL01 lỗi version fixture cũ |PASS |

Run trước sửa vẫn FAILED. Cleanup đầu đã xóa thư mục test, source giữ nguyên, nhưng đúng lúc tác vụ Ecom khác đang build Docker nên danh sách container tạm thay đổi. `recover.cjs` chỉ kiểm tra lại thư mục đã dọn, source và runtime bằng chính expected ban đầu; không chạy lại case, không xóa container lạ. Khi baseline58container trở lại đúng, lưu `cleanup.recovery.json` và recovery event/attempt; giữ nguyên `cleanup.json` FAILED ban đầu.

Baseline đầu tác vụ có thêm một container builder của tác vụ kia. Các lượt tiếp theo bảo vệ đủ58dịch vụ cố định từ release đã nghiệm thu; container build tạm bên ngoài không là tài nguyên của test. Tài nguyên test do adapter tạo vẫn có kiểm chứng dọn riêng. Không restore DB hoặc đổi oracle để ép PASS.

UI run `7fa9418bb127` vẫn FAILED. Adapter kế thừa còn đọc version từ task landing-route trước đó. Contract của đợt API-only là giữ Web đúng như snapshot ngay trước deploy, đã lưu ở `web-baseline.json` bằng cả BUILD_ID thực trong container và HTTP marker trước khi chạy test. Chỉ sửa đường dẫn metadata trong adapter mới, không đổi expected HTTP/CRM/Content/chiều cao, không lấy version actual ngay trong assertion làm expected. Chạy lại đủ25nhóm; không sửa kết quả cũ.

## Giới hạn

Fixture14case tái hiện no-op/semantic failure và các trường hợp chặn. Probe provider dùng input khóa học tổng hợp, cố ý cho phản hồi đầu no-op, sau đó generator và verifier gọi model thật đang cấu hình. Probe không ghi DB website hoặc gọi billing, không phải full HTTP/authenticated API E2E và không khẳng định đã chạy lại nguyên bài khách hàng. UI đối chứng dùng Next thật trên local với auth/API/provider/storage fixture. Không quy đổi thành toàn ứng dụng/618case hoặc bảo đảm mọi lần model đều trả bản đạt.

Các gate build/probe/deploy/hậu kiểm đã thực thi; kết quả và giới hạn được ghi ở phần nghiệm thu dưới đây.

## Nghiệm thu API local8080

Đã cập nhật riêngAPI trên [local8080](http://localhost:8080). Image `sha256:da20b52c83951bcc66b2dd526cf16ac90d6a1e58d806a9cbc5e44ba36868c07c`. Không rebuild/cập nhậtWeb trong đợt này. Module API được thay: optimize.js và source map; 1329fileAPI còn lại và semantic verifier giữ nguyên hash. 57dịch vụ cố định khác và envAPI giữ nguyên theo baseline tích hợp ngay trước deploy. Không test ghiDB/billing hoặc restoreDB.

| Gate | Run | Test | Cleanup |
| --- | --- | --- | --- |
| ads-repair-backend | 9a8e754605f7 | 14/14 PASS | PASS |
| ads-repair-logic | 482facc45cf5 | 86/86 PASS | PASS |
| ads-repair-landing | a74a16c02a3f | 9/9 PASS | PASS |
| ads-repair-compile | 902f6733c3aa | 1/1 PASS | PASS |
| ads-repair-build | e6b8c1c96b9f | 1/1 PASS | PASS |
| ads-repair-artifact | d1434df2b902 | 14/14 PASS | PASS |
| ads-repair-live | cb47d28b0b74 | 1/1 PASS | PASS |
| ads-repair-local-artifact | 9172c3a7f664 | 14/14 PASS | PASS |
| ads-repair-local-live | 3d0b8bbd457f | 1/1 PASS | PASS |
| ads-repair-local-ui | c3dabe75e0b5 | 25/25 PASS | PASS |

Provider trước/sau deploy đều chạy thực tế bằng input tổng hợp, cố ý cho phản hồi đầu no-op rồi gọi model thật để sửa và đối chiếu. Cả hai đạt1variant,2lượt sinh (1lượt mô phỏng),1verifier thật; ngoài span giữ nguyên và phải recheck. Đây không phải nhận định đã chạy lại toàn bộ bài khách hàng hoặc bảo đảm mọi lần model đều đạt.

Số đo1366×900: panel671px, ô nhập519px, phần nhìn thấy519px. [Ảnh panel](../../../tmp/test-lab/c3dabe75e0b5/height-desktop.png). [Bằng chứng nghiệm thu](IMPLEMENTATION-VERIFICATION.json).

## Công việc Web đồng thời đã được bảo toàn

Lần deploy đầu bị guard chặn trước khi thayAPI: có8fileWeb được tác vụ khác sửa và2imageWeb/home mới. Không sửa, hoàn tác hoặc đưa chúng vào imageAPI. Đã xác minhAPI/shared/config không đổi so với source đã đóng băng; tích hợp baseline mới để giữ nguyên cả hai imageWeb và env của chúng trước khi deploy riêngAPI. Chi tiết before/observed lưu trong `concurrent-web-work.json` và bằng chứng nghiệm thu. Không tuyên bố các fileWeb đó chưa từng được tác vụ khác chỉnh sửa.

## Cách dùng ngay

Không cần tải lại hoặc nhập lại bài để nhận phần sửa API này. Trên bài đang mở, bấm **Chọn vấn đề cần sửa**, chọn các vấn đề văn bản rồi bấm **Sửa… vấn đề bằng AI**. Nếu đã sửa nội dung sau lần kiểm tra trước, bấm **Kiểm tra lại** trước khi tạo bản sửa. Nếu bản đầu chưa xử lý câu bị cảnh báo, API tự viết lại thêm đúng một lượt và kiểm chứng lại. Chỉ duyệt/áp dụng khi có bản đề xuất hợp lệ; nếu cả hai lượt chưa đạt hoặc provider lỗi, bài gốc được giữ nguyên và vẫn hiển thị lý do. Cảnh báo trang đích tiếp tục xử lý qua Bổ sung trang đích, không biến thành lỗi sửa chữ.
