# Quà tặng quản trị — bản local 14/12/2026

Phạm vi: API, worker, web local; không truy cập/phát hành VPS hoặc WordPress.
Source nghiệp vụ nằm ở shared/admin-gifts, database/gift-entitlements + gift-credit,
API/platform-admin/admin-gifts và web/components/admin/admin-gifts-dialog.

## Đóng gói

Runtime local có nhiều bản sửa trước đó; workspace còn các thay đổi chưa phát hành.
`prepare.cjs` ghép đúng các method/boundary liên quan vào bản compiled đã chụp trong
`tmp/admin-gifts/runtime`. Không thay toàn bộ Billing, Chatbot, Auto Post hoặc package
index. `patch.cjs` kiểm SHA-256 của baseline và từng artifact, xác nhận các file compiled
khác giữ nguyên. Web dùng lại React, QueryClient, API client của app, chỉ thay popup cũ;
CSS mới có scope data-admin-gifts và chunk mới có hash riêng. Static cũ được giữ nguyên.

`build.py` tạo ba image `aibeego-{api,worker,web}:admin-gifts-20261214-local` từ tag
backup có ID được kiểm chứng. Các artifact JS/CSS cùng inventory nằm trong thư mục
này; `release-manifest.json` ghi hash source/artifact. Chuẩn bị lại phải chạy trong
image build với /workspace readonly và thư mục này mount /release.

## Cập nhật local / quay lui

`python deploy/admin-gifts-20261214/rollout.py --prepare-only` kiểm cấu hình.
`python deploy/admin-gifts-20261214/rollout.py` xác nhận container ID baseline chưa đổi,
áp đúng migration 20261213120000_admin_gifts trong transaction và đăng ký checksum,
sau đó cập nhật đồng bộ ba service. Môi trường, mounts và port giữ nguyên. Postgres,
Redis, nginx không bị recreate; nginx có thể reload để nhận IP upstream mới.

`--update` cho phép cập nhật tiếp đúng bản local được ghi trong rollout.json, chỉ khi
image/env/mounts/ports của runtime vẫn khớp. Runtime khác bản ghi sẽ dừng để rebase.

Snapshot runtime và Compose override chứa cấu hình riêng, chỉ nằm trong thư mục
tmp bị Git ignore. Không đưa chúng vào báo cáo hoặc commit. Script dừng nếu runtime
đã thay đổi sau snapshot: cần chụp/rebase từ bản mới, không ghi đè công việc khác.

Nếu health lỗi, tự rollback image; schema additive và dữ liệu quà giữ lại, không restore
DB. Quay lui thủ công: `python deploy/admin-gifts-20261214/rollout.py --rollback`.
Không sử dụng script này cho production; chỉ có URL loopback local trong script.

## Kiểm thử

Chạy qua Test Lab theo README. `admin-gifts-artifact` kiểm HTTP thật trên image API;
`admin-gifts-ui-artifact` kiểm Next compiled; `admin-gifts-ui-deployed` kiểm local
đã cập nhật. Mọi quà và thanh toán trong test đều cô lập/fixture, không cấp quà thật.
