// Keep the K3s runtime gates and application feature contracts in one catalog.
module.exports = [
  ...require('./image-upload-catalog.cjs').filter(s => /stage-[234]$/.test(s.id)),
  {
    "id": "proxy-chain",
    "title": "Client IP through Nginx and Traefik",
    "count": 3,
    "kind": "unit",
    "scope": "local",
    "description": "Real Express over isolated loopback sockets; no DB or provider calls."
  },
  {
    "id": "image-api-smoke",
    "title": "api image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "api",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "image-worker-smoke",
    "title": "worker image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "worker",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "image-web-smoke",
    "title": "web image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "web",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "image-migrate-smoke",
    "title": "migrate image: runtime packaging",
    "count": 1,
    "kind": "ui",
    "worker": "image-smoke-worker.cjs",
    "runtime": "migrate",
    "scope": "external",
    "description": "Exact digest; Docker required; isolated container with network disabled."
  },
  {
    "id": "k3s-deploy-contract",
    "title": "K3s Dev · Deployment contracts",
    "count": 33,
    "kind": "ui",
    "worker": "k3s-deploy-worker.cjs",
    "scope": "local",
    "description": "Offline renderer/rollout, capacity, persistent backups and root entry point contracts; Kubernetes and backup are fixtures."
  },
  {
    "id": "unit-1-4",
    "title": "Security 1–4 · Source regression",
    "count": 11,
    "kind": "unit",
    "scope": "local",
    "description": "Real source, isolated fake DB/mail and temporary files."
  },
  {
    "id": "unit-5-9",
    "title": "Security 5–9 · Source regression",
    "count": 17,
    "kind": "unit",
    "scope": "local",
    "description": "Real source, isolated fake DB/token and temporary files."
  },
  {
    "id": "admin-gifts-contract",
    "title": "Quà tặng · Bước 1: catalog và contract",
    "count": 15,
    "kind": "ui",
    "worker": "admin-gifts-contract-worker.cjs",
    "description": "Source contract trong process cô lập: 5 loại quà, hạn mức, tháng lịch, không hạ gói; không DB/provider.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-policy",
    "title": "Quà tặng · Bước 2: PostgreSQL và policy",
    "count": 16,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "policy",
    "description": "PostgreSQL riêng: baseline, hạn mức, quà một lần/theo chu kỳ, race, release, hết hạn và legacy.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-credit",
    "title": "Quà tặng · Bước 3: AI Credit riêng",
    "count": 18,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "credit",
    "description": "CreditLedger/PostgreSQL cô lập: cấp theo tháng, hết hạn/thu hồi, reserve/release và bảo toàn credit đã mua.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-integrated",
    "title": "Quà tặng · API và các module tích hợp",
    "count": 41,
    "kind": "ui",
    "worker": "admin-gifts-db-worker.cjs",
    "runtime": "integration",
    "description": "25 API regression + 16 integration Billing/SEO/Work/expiry/credit. PostgreSQL riêng, không provider/DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-build",
    "title": "Quà tặng · Kiểm tra kiểu API/UI và schema",
    "count": 3,
    "kind": "ui",
    "worker": "admin-gifts-build-worker.cjs",
    "description": "Compiler thật cho source mới và dependency, không bỏ qua diagnostic, không ghi DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "admin-gifts-ui",
    "title": "Quà tặng · Popup năm loại và lịch sử",
    "count": 15,
    "kind": "ui",
    "worker": "admin-gifts-ui-worker.cjs",
    "description": "React thật + hooks/API fixture, Pro/VIP, quota/credit/thời gian, confirm/thu hồi, lỗi, responsive và đóng bằng X; không DB website.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-final-regression",
    "title": "Content Ads Studio · 60 regression source cuối",
    "count": 60,
    "kind": "unit",
    "worker": "studio-worker.cjs",
    "description": "Chạy lại toàn bộ contract/text/media/result/rewrite/creative/offer trên source cuối; provider fixture, ffmpeg thật, cleanup riêng.",
    "scope": "local",
    "historical": false
  },
  {
    "id": "studio-stage-10",
    "title": "Content Ads Studio · Bước 10 · HTTP/hàng đợi/hồi quy",
    "count": 15,
    "kind": "unit",
    "worker": "studio-integration-worker.cjs",
    "description": "NestJS HTTP và Redis/BullMQ thật cô lập; AI fixture, legacy regression và typecheck; không kết nối DB website. Historical checksum fixture from Windows required; latest run retains one FAILED byte-checksum due solely to CRLF/LF, 14 functional contracts PASS. Not a current default release gate.",
    "scope": "local",
    "historical": true
  },
  {
    "id": "maz152-quota",
    "title": "MAZ 1.5.2 · Gói và hạn mức SEO",
    "count": 15,
    "kind": "ui",
    "worker": "maz-quota-worker.cjs",
    "description": "PostgreSQL thật riêng: 30/120/500, cạnh tranh quota, chia sẻ tổ chức, rollback lỗi, Admin; AI và danh tính fixture.",
    "scope": "local",
    "historical": false
  }
];

module.exports.push({ id: 'landing-page-section-height', title: 'Landing Page: N/S section height', count: 1, kind: 'ui', worker: 'landing-page-section-height-worker.cjs', description: 'LP-UI-20: real Builder/renderer and Chromium, adjacent sections on Agency and Blank Starter; 38 assertions for pointer hit-test, N/S growth/shrink, flow, Undo/Escape, natural content minimum, autosave fixture, preview/reload. No website DB writes. Separate cleanup and website baseline verification.' });
