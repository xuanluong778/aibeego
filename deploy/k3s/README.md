# dev → GitHub Actions → GHCR → K3s dev

Theo đính chính ngày 14/12/2026: push **nhánh `dev`** sẽ cập nhật **VPS dev hiện tại (116.118.45.72)**. VPS production sẽ được cung cấp và cấu hình riêng sau; bộ phát hành dev từ chối namespace production. Build ở GitHub Actions, không build trên VPS hoặc máy local. Cloudinary được chọn cho toàn bộ ảnh, gồm ảnh nội bộ, với kiểm quyền tải.

**Trạng thái: bộ cấu hình trong workspace, chưa kích hoạt trên GitHub/VPS.** Đây không phải bằng chứng dev đã chạy K3s. Chưa có tài khoản/credential Cloudinary và chưa chuyển dữ liệu ảnh. Xem [thiết kế media](CLOUDINARY-PLAN.md).

## Kiến trúc và lựa chọn build

| Nơi build | Ưu điểm | Điều kiện/hạn chế |
| --- | --- | --- |
| VPS pull source và build | Cấu hình ban đầu ít thành phần | Dùng CPU/RAM/ổ đĩa cùng website; giữ source và công cụ build trên VPS |
| Local self-hosted runner | Tận dụng máy local | Máy phải bật, runner và Docker Linux phải hoạt động; không chỉ copy một binary Windows |
| **GitHub-hosted runner → GHCR (đã chọn)** | Build Linux độc lập VPS, lưu image digest để phát hành/quay lui | GitHub Actions/GHCR hoạt động, VPS có quyền tải image |

```mermaid
flowchart LR
  A[Local: git push origin dev] --> B[GitHub Actions: Test Lab + build]
  B --> C[GHCR: Web / API / Worker / migration]
  C --> D[K3s trên VPS: tải image theo digest]
  E[Nginx hiện tại: TLS và domain] --> F[Traefik NodePort 32080]
  F --> G[Web Service → Web Pods + HPA]
  F --> H[API Service → API Pods + HPA]
  H --> I[PostgreSQL và Redis hiện tại]
  J[Worker: 1 Pod] --> I
```

K3s mặc định chạy container bằng **containerd**, dùng Docker/OCI images build từ Dockerfile. `docker ps` không liệt kê các Pod này; xem bằng `kubectl get pods` hoặc `k3s crictl`. Docker Engine tiếp tục chạy PostgreSQL/Redis và các website đang có. Pipeline mới chỉ gửi script/manifest phát hành và các image đã build; không cần checkout toàn bộ source ứng dụng trên VPS cho mỗi release.

## Những gì đã chuẩn bị

- Workflow `.github/workflows/deploy-dev-k3s.yml`: trigger `push` đúng `dev`; manual chạy từ nhánh khác sẽ không phát hành. Serialize toàn pipeline để build cũ không vượt release mới.
- Test Lab deployment contracts và hai bộ offline regression `unit-1-4`, `unit-5-9` phải qua trước build. Mỗi image phải build thành công trước deploy. Đây chưa phải toàn bộ regression nghiệp vụ.
- Web/API Deployment có requests/limits, rolling update `maxUnavailable=0`, startup/liveness/readiness probe; HPA `autoscaling/v2` theo CPU.
- Ví dụ cấu hình: FE/API mỗi loại 2–3 Pod, CPU target 65% **của CPU request**. Đây là giá trị đề xuất để đo tải, chưa phải sizing đã nghiệm thu trên VPS.
- Worker 1 Pod, `Recreate`, giữ singleton guard hiện tại. Readiness kiểm khóa Redis thuộc đúng hostname của Pod và heartbeat còn mới; không nhận heartbeat của Worker khác là readiness của mình. Có phục hồi khi tiến trình thoát; chưa có liveness phát hiện Worker bị treo. Không gắn HPA cho Worker.
- API có sticky cookie tại Traefik cho Socket.IO polling, cùng Redis adapter. Phải xác minh cookie, forwarding và WebSocket qua Nginx thật khi cutover.
- Web K3s đặt `AIBEEGO_MULTI_REPLICA=1`: public landing-page fetch dùng `no-store`, tránh ISR/tag invalidation riêng lẻ ở từng Pod. Cần đo tải DB/API; cache chia sẻ Redis là bước tối ưu sau. Chưa có kiểm chứng Next.js trên nhiều Pod thật.
- PostgreSQL/Redis giữ nguyên dữ liệu hiện tại; không có StatefulSet/restore DB tự động trong bộ này.
- Upload cũ và private media dùng hai local PV `Retain` và PVC trên node đã chỉ định. Không xóa thư mục/volume cũ khi rollout hoặc rollback. `20Gi` trong manifest chỉ là dung lượng khai báo; không tự cấp thêm ổ đĩa hoặc giới hạn thư mục local.
- Release preflight → backup PostgreSQL → kiểm mục lục archive → một migration Job → rollout → HPA metrics active → public smoke. Migrate dùng `MIGRATION_DATABASE_URL` trực tiếp, không qua transaction pooler.
- Khi rollout hoặc public smoke lỗi, script khôi phục tài nguyên ứng dụng đã chụp; vẫn báo FAILED. Migration/data DB được giữ nguyên. Migration phải tương thích cả code cũ lẫn code mới theo expand/contract.
- Cleanup Job được xác nhận riêng. Backup lỗi, thiếu dung lượng, Metrics API lỗi, hoặc cleanup chưa xác nhận sẽ không được báo release thành công.

## Chặn triển khai thực tế hiện tại

Đọc VPS qua SSH alias `webauto-vps` ngày 14/12/2026: 8 vCPU, RAM khoảng 12 GB, filesystem `/` 99 GB ban đầu dùng 97%, còn khoảng 3,3 GiB; chưa thấy `k3s`. Có nhiều ứng dụng Docker khác cùng máy. Sau khi chủ dự án cho phép dọn 4 bản Cursor Server cũ và cache Docker không dùng, đã giải phóng khoảng 1,67 GiB; trống còn khoảng **5,0 GiB**. Docker prune trả `Total: 0B`. Image/tag, 40 volume và cấu hình/trạng thái của 37 container được đối chiếu giữ nguyên. Chưa cài K3s, chuyển traffic hoặc thay DB. Báo cáo: `docs/reports/vps-dev-disk-audit-2026-12-14.md`.

Cần mở rộng ổ đĩa hoặc xác định tài nguyên được phép dọn. Ngưỡng 10 GiB trong preflight là điều kiện tối thiểu của bộ phát hành, không phải cam kết đủ cho mọi image/backup. Phải dự trù image mới + image quay lui + dump DB + K3s + private media. HPA không thêm CPU/RAM hoặc VPS; Pod có thể Pending khi hết tài nguyên. Một VPS vẫn là một điểm lỗi của cả ứng dụng/DB.

Cập nhật sau yêu cầu tối ưu tổng thể: đã dọn thêm cache/log cũ và nén backup có
đối chiếu nội dung, dung lượng khả dụng tăng lên khoảng **6,6 GiB**. Test Lab
`vps-dev-space-verify`, run `40bc32284b91`: 5/5 PASS, cleanup PASS. Docker vẫn
đánh dấu cache chưa thể thu hồi và native prune trả 0B; không hạ ngưỡng 10 GiB
hoặc đổi filesystem reserve để bỏ qua điều kiện dung lượng.
Báo cáo: `docs/reports/vps-dev-full-maintenance-2026-12-14.md`.

GitHub CLI trên local chưa đăng nhập. Chưa tạo/chỉnh GitHub Actions secrets, environment hay push code. Workspace hiện có remote `origin` trỏ `aibeego`, remote tên `dev` trỏ một repository khác `dev.aibeego`. **Nhánh `dev` không đồng nghĩa remote tên `dev`**: cần đưa workflow và code vào nhánh `dev` của repository sẽ phát hành. `image_prefix` phải trùng repository đó.

## Thiết lập một lần trước khi bật tự deploy

1. Mở rộng dung lượng và đo tài nguyên còn lại sau khi tính các ứng dụng khác. Chốt requests/limits, số Pod tối đa, và dành tài nguyên kubelet cho host/Docker ngoài cluster; K3s không tự biết tải của các container Compose.
2. Cài bản K3s được pin và đã kiểm tra trên máy Linux, dùng `--disable=servicelb`. Giữ Metrics Server. Không cho ServiceLB chiếm 80/443 đang do Nginx/FastPanel quản lý. Không mở công khai cổng Kubernetes API/NodePort; CI dùng SSH. Sao lưu cấu hình vhost/TLS trước khi đổi route.
3. Kiểm tra phiên bản Traefik chart. `traefik-nodeport.yaml` dùng schema chart **v40** (`service.spec.type`); bản cũ cần điều chỉnh theo chart đang cài. Áp dụng HelmChartConfig, kiểm Service thực sự là NodePort 32080/32443. Thêm đúng IP nguồn Nginx vào `forwardedHeaders.trustedIPs`; không tin mọi nguồn. TLS tiếp tục kết thúc ở Nginx host.
4. Sao chép `dev.example.json` thành `/etc/aibeego-k3s/dev.json`, mode 0600. Điền context, node name (`kubectl get nodes`), hosts/domain thực tế và đường dẫn upload. Để `cutover_complete=false` cho tới khi hoàn tất chuyển traffic/Worker. Chọn `image_prefix` theo repository thực tế.
5. Giữ PostgreSQL/Redis trong Docker với volume hiện tại. Cấu hình endpoint mà **Pod K3s thật sự truy cập được**, qua mạng private/bridge được kiểm soát. Không dùng `localhost`, `postgres`/`redis` của Docker DNS trong Secret K3s. Không mở thêm DB/Redis ra Internet để giải quyết kết nối. Kiểm DB identity/schema và Redis queue trước khi di chuyển.
6. Tạo namespace `aibeego-dev`, Secret `ghcr-pull` loại `kubernetes.io/dockerconfigjson` với token chỉ đọc package; không dùng GITHUB_TOKEN ngắn hạn làm credential lâu dài. Tạo Secret `aibeego-runtime` từ env dev trong thư mục server mode 0700, giữ JWT/encryption/OAuth/provider keys hiện tại. Bổ sung `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `REDIS_URL`, domain/URL và secret revalidate đúng môi trường. Không đưa env/credential vào Git, log hoặc artifact.
7. Inventory **mọi nơi ghi media**: `/app/uploads`, Studio `uploads-private`, recordings, video-transcriptions, thư mục download/tạm của Worker, template-release mounts và asset manifest riêng trên VPS. Mount API đã quan sát là `/var/www/marketingaut_usr/data/www/marketingautoaz.com/apps/api/uploads → /app/uploads`. Kiểm nguồn dữ liệu thực tế của từng module; sao chép/đối chiếu phần private vào `private_uploads_path` trong một bước migration có backup. Không tự coi volume mới là dữ liệu cũ. Kiểm quyền đọc/ghi.
8. Lấy bốn digest đã build từ artifacts workflow, tạo `release.json` có `sha` đầy đủ, `ref: refs/heads/dev`, `images: {api,web,worker,migrate}`. Ví dụ tên image `ghcr.io/xuanluong778/aibeego-api@sha256:<digest>`. Dùng renderer xuất storage; operator áp dụng namespace/PV/PVC một lần. Local PV yêu cầu API/Worker cùng node; triển khai nhiều node cần thay storage dùng chung và bỏ ràng buộc này sau kiểm thử.

```bash
python3 deploy/k3s/render.py --config /etc/aibeego-k3s/dev.json --release release.json --storage > storage.json
kubectl --context default apply --server-side --field-manager=aibeego-release -f storage.json
```

9. Chạy migration/image candidate trước cutover với backup và rollback plan. Renderer hỗ trợ `--migration-job migrate-bootstrap` để xuất một Job riêng. Không reset/seed/restore DB dev. Mọi migration phá tương thích cần tách release; quay lại image không đảo schema hoặc hoàn trả giao dịch.
10. Xuất resource ứng dụng bằng renderer, **dừng Worker cũ đúng service sau khi xác định nó đang chạy ở đâu**, rồi áp dụng bằng cùng field manager. Singleton lock Redis cần có thời gian giải phóng/hết TTL; không tắt guard để chạy hai Worker. Pipeline thường ngày chỉ hoạt động khi toàn bộ baseline ứng dụng/Service/HPA/Ingress đã tồn tại.
11. Kiểm ứng dụng qua NodePort với Host đúng trước khi chuyển domain. Đối chiếu login, API ready, upload cũ, private download, publish/unpublish landing page, wildcard/custom domains, WebSocket/polling, queue processing, migration và các external integration. Ingress chỉ nhận những host đã cấu hình; custom domains đang hoạt động cần đưa vào hoặc có cơ chế routing đã kiểm chứng. Không dùng catch-all host khi chưa rà soát các website cùng VPS.
12. Chuyển đúng vhost dev từ upstream Compose sang `127.0.0.1:32080`, giữ Host/X-Forwarded-Proto/TLS và các route đặc thù đã kiểm kê. Validate Nginx trước reload. Dừng các service ứng dụng Compose đã được thay thế sau khi kiểm chứng; giữ DB/Redis và cấu hình/image cũ để quay lui. Không bật cả hai pipeline phát hành cùng website.
13. Kiểm phục hồi Pod và **tạo tải kiểm soát để chứng minh HPA scale-up/scale-down**, kiểm request phân phối và tài nguyên host. Lưu bằng chứng riêng, chưa có adapter tự động cho kiểm thử cluster/load thật. `kubectl top pods`, `kubectl get hpa`, liveness/readiness chỉ là quan sát; không tự coi là đã qua load test.
14. Khi cutover thực sự hoàn tất, đặt `cutover_complete=true`. Cấu hình GitHub rồi đặt `K3S_DEV_ENABLED=true`. Sau đó mỗi push `dev` sẽ tự phát hành vào dev, không có nút xác nhận trong workflow; environment protection của GitHub nếu có vẫn được GitHub thực thi.

## GitHub settings

Environment job deploy: `dev`. Secrets cần có:

| Secret | Nội dung |
| --- | --- |
| `K3S_DEV_VPS_HOST` | Host/IP VPS đã xác minh |
| `K3S_DEV_VPS_USER` | User SSH cho deploy; phải có quyền ghi `/opt/aibeego-k3s/dev/releases` và chạy release qua `sudo -n` |
| `K3S_DEV_VPS_PORT` | Port SSH, mặc định 22 |
| `K3S_DEV_VPS_SSH_KEY` | Private key của tài khoản deploy |
| `K3S_DEV_VPS_KNOWN_HOSTS` | Host key đã xác minh từ kênh tin cậy; không tự `ssh-keyscan` rồi tin ngay |

Repository variables build: `DEV_APP_URL`, `DEV_API_URL`, `DEV_WS_URL`, `DEV_GOOGLE_CLIENT_ID`. Variable activation `K3S_DEV_ENABLED=true` có thể nằm ở repository hoặc environment dev. Các biến `NEXT_PUBLIC_*` được đóng vào image lúc build; đổi domain cần build mới. Mặc định platform là `linux/amd64`, phù hợp VPS x86_64 đã kiểm tra.

Kubeconfig/context và env được giữ trên VPS; CI không tải DB hoặc Secret về. Quyền chạy release bằng root/sudo tương đương quyền triển khai ứng dụng và đọc runtime Secret trong namespace; cấu hình tài khoản theo đúng phạm vi đó.

**Cần commit đầy đủ dependency của workflow.** Trong workspace hiện tại toàn bộ `scripts/test-lab/` đang untracked, không chỉ adapter mới. Workflow sử dụng runner/catalog/events/evidence/server/UI và hai bộ offline hiện có. Nếu chỉ commit workflow/adapter mà bỏ runner/dependencies thì CI sẽ dừng. Không stage toàn bộ workspace đang có nhiều thay đổi khác chỉ để bật deploy; chọn source và hạ tầng Test Lab cần thiết trước khi push.

## Bằng chứng và quay lui

```bash
node scripts/test-lab/run.cjs k3s-deploy-contract
```

Báo cáo web local: <http://127.0.0.1:4318>. Suite có **25 offline contract**, với input/expected định trước/actual và cleanup riêng. Nó kiểm renderer và orchestration bằng kubectl/backup fixture; **không build ứng dụng, tạo cluster, chạy migration DB thật, upload Cloudinary thật hoặc chứng minh HPA hoạt động thật**. PyYAML 6.0.3 là dependency kiểm YAML, không phải dependency runtime deploy.

Kết quả sau khi đổi VPS hiện tại sang scope dev ngày 14/12/2026: run `ff2462e7dc82`,
25/25 PASS, cleanup PASS; có case từ chối namespace production.
Run `a0ba3342e76b` trước đính chính có 24/24 PASS, cleanup PASS và được giữ lịch sử.
Lượt đầu `a747e95f3643` lỗi mã hóa log Windows và so sánh đường dẫn temp dạng 8.3;
giữ nguyên FAILED, cleanup recovery đã xác nhận PASS riêng. Các lượt 22/23 contract
trước khi bổ sung case không được tính là đã chạy đủ 24 contract. Full image build,
smoke K3s dev, failover Pod và load test HPA chưa chạy.

GitHub lưu Test Lab evidence và `release.json` dưới Actions artifacts. Trên VPS, backup nằm dưới `backup_dir`; snapshot ứng dụng trước release là `previous-resources.private.json` trong thư mục release mode 0700. Snapshot có thể chứa cấu hình riêng, không upload/commit. Script giữ khóa server trong toàn bộ release. Nếu SSH/process bị ngắt giữa chừng thì cần kiểm tra trạng thái thực và dùng snapshot để quay lui; không tự coi là đã rollback.

Quay lui thủ công tài nguyên ứng dụng sau khi kiểm tra baseline:

```bash
kubectl --context default --namespace aibeego-dev apply --server-side --field-manager=aibeego-release -f /opt/aibeego-k3s/dev/releases/<release>/previous-resources.private.json
kubectl --context default --namespace aibeego-dev rollout status deployment/api
kubectl --context default --namespace aibeego-dev rollout status deployment/web
kubectl --context default --namespace aibeego-dev rollout status deployment/worker
```

Kiểm riêng public health, HPA, queue và cleanup sau quay lui. Lần chuyển đầu từ Compose sang K3s còn có bước quay vhost/Worker về baseline Compose, chưa được tự động hóa trong release script. Không tự xóa backup/image quay lui để lấy dung lượng. Giữ quy trình retention sau khi xác định release nào còn được dùng.
