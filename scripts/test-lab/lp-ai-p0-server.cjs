const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');
createLab({ root, port: 4394, output: path.join(root, 'tmp/test-lab-lp-ai-p0'), suites: [
  { id: 'lp-ai-p001-logic', title: 'P0-01 · Chọn phạm vi, bảo vệ, conflict và history', count: 4, kind: 'ui', worker: 'lp-ai-p0-worker.cjs', runtime: 'p001-logic', description: 'Actual shared source; proposals/media/history fixture, network none, không DB/provider thật.' },
  { id: 'lp-ai-p001-ui', title: 'P0-01 · Duyệt toàn trang, hủy, mặc định giữ và mobile', count: 3, kind: 'ui', worker: 'lp-ai-p0-worker.cjs', runtime: 'p001-ui', description: 'Actual dialog/renderer/CSS trong Chromium, API loopback và provenance thật từ fixture, không publish.' },
  { id: 'lp-ai-p002-logic', title: 'P0-02 · Rà soát chữ cũ, ảnh, hộp và số áp dụng thực', count: 5, kind: 'ui', worker: 'lp-ai-p0-worker.cjs', runtime: 'p002-logic', description: 'Source review/application metrics, positive/negative topic control, hidden/locked, network none.' },
  { id: 'lp-ai-p002-ui', title: 'P0-02 · Cảnh báo đúng vị trí và trạng thái nháp trung thực', count: 3, kind: 'ui', worker: 'lp-ai-p0-worker.cjs', runtime: 'p002-ui', description: 'Actual UI partial/full review, issue navigation, counts and responsive, fake API/proposals only.' },
  { id: 'lp-ai-existing-api', title: 'Hồi quy LP AI UP01..04', count: 4, kind: 'ui', worker: 'spa-review-lp-ai-upgrade-api-worker.cjs', description: 'Giữ nguyên worker và expected hồi quy cũ.' },
  { id: 'lp-ai-existing-ui', title: 'Hồi quy LP AI UP05', count: 1, kind: 'ui', worker: 'spa-review-lp-ai-upgrade-ui-worker.cjs', description: 'Giữ nguyên worker và expected UI cũ.' },
  { id: 'lp-ai-p0-typecheck', title: 'P0 · TypeScript noEmit cho source đã sửa', count: 1, kind: 'ui', worker: 'lp-ai-p0-typecheck-worker.cjs', description: 'Kiểm tra 3 file TypeScript đã sửa với shared source hiện tại; không đại diện full monorepo build.' },
] }).listen().then(console.log).catch(e => { console.error(e); process.exitCode = 1; });
