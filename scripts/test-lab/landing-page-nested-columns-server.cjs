const path = require('node:path');
const { createLab } = require('./lab-server.cjs');
const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4370,
  output: path.join(root, 'tmp/test-lab-nested-columns'),
  suites: [
    {
      id: 'landing-page-nested-columns',
      title: 'Landing Page · Chia cột con trong cột (dữ liệu & handler)',
      count: 6,
      kind: 'unit',
      worker: 'landing-page-nested-columns-worker.cjs',
      description:
        '6 case contract/handler trong container readonly/network none: chia cột con nhiều cấp không đổi cột cha, từ chối tham chiếu lỗi/vòng lặp/khác Section, clone remap, giảm preset giữ Row con, nhân bản/xóa toàn nhánh và khóa tổ tiên. Không ghi DB website.',
    },
    {
      id: 'landing-page-nested-columns-ui',
      title: 'Landing Page · Chia cột con trong cột (Chromium UI)',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-nested-columns-ui-worker.cjs',
      description:
        '4 case Chromium + Builder/Renderer React thật với API/auth/autosave fixture: 2 cột lớn -> chia 2 cột con giữ nguyên cột cha, chia đa cấp kiểu Flatsome (3 nhỏ + 2 vừa) + chèn phần tử vào cột sâu + cây Section, kéo/phím splitter độc lập + Undo/Redo + Mobile + Preview, khóa cột cha và xóa sạch nhánh con. Cleanup browser/cổng/container/thư mục build và baseline website riêng.',
    },
    {
      id: 'landing-page-nested-columns-deployed',
      title: 'Landing Page · Sau deploy localhost:8080: chia cột con (Chromium + API)',
      count: 5,
      kind: 'ui',
      worker: 'landing-page-nested-columns-deployed-worker.cjs',
      description:
        '5 case kiểm chứng trực tiếp bản production đang chạy trên http://localhost:8080: image ID Web/API, /login, /api/v1/health, /api/v1/ready, /landing-page-builder-version.json, @marketingspa/shared trong marketingspa-api và toàn bộ 4 kịch bản Chromium chia cột con đa cấp (API/autosave fixture, không ghi DB). Cleanup browser và đối chiếu baseline container website.',
    },
    {
      id: 'landing-page-preview-fixed-header',
      title: 'Landing Page · Xem trước (Preview) & Header mở rộng/cố định (Chromium)',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-preview-fixed-header-worker.cjs',
      description:
        '4 case Chromium trên bản production localhost:8080 (API/auth fixture cô lập, không ghi DB + đọc read-only /p/): Header có Row/phần tử con + minHeight 695px không tạo fixed-header che trang và hiển thị nội dung ngay trong khung nhìn, Header kéo cao 695px cuộn bình thường trên Desktop/Mobile, chống hồi quy Header chuẩn giữ position:fixed + mở menu Mobile, và kiểm chứng readiness/buildId + trang /p/ công khai.',
    },
    {
      id: 'landing-page-column-images',
      title: 'Landing Page · Tự cân đối kích thước ảnh theo cột lớn/vừa/nhỏ (Chromium)',
      count: 5,
      kind: 'ui',
      worker: 'landing-page-column-images-worker.cjs',
      description:
        '5 case Chromium trên bản production localhost:8080 (API/auth/media fixture cô lập, không ghi DB): ảnh 3:1, 1:1 và 2:3 trong cột rộng (6/12), cột vừa và 3 cột con hẹp (4/4/4) giữ đúng tỷ lệ tự nhiên (±3%) không cắt góc/không tràn cột, tương thích ngược với card Gallery cũ đã lưu, luồng bấm "+ Thêm phần tử -> Image" chèn ảnh thuần gọn sạch, Preview Desktop/Mobile và kiểm chứng release buildId/readiness.',
    },
    {
      id: 'landing-page-section-width',
      title: 'Landing Page · Chống co lệch trái Header/Section chứa phần tử con trong Builder (Chromium)',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-section-width-worker.cjs',
      description:
        '4 case Chromium trên bản production localhost:8080 (API/auth/media fixture cô lập, không ghi DB): Header chứa LeadForm + Gallery trong Row 3 cột giữ 100% chiều rộng canvas ở chế độ Sửa (không bị w-fit/button-shell lệch trái), Section Benefits chứa Button + Form con giữ 100% chiều rộng, chống hồi quy Nút CTA độc lập cấp trang vẫn giữ compact w-fit, và đối chiếu Sửa vs Xem trước khớp 100% + readiness/buildId.',
    },
    {
      id: 'landing-page-safe-frame',
      title: 'Landing Page · Giữ cột và phần tử trong khung vùng ngăn 1200px (Chromium)',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-safe-frame-worker.cjs',
      description:
        '4 case Chromium trên bản production localhost:8080 (API/auth/media fixture cô lập, không ghi DB): Row mặc định (Khung chuẩn) + Row con 2 cấp trong Header/Hero bám khít vùng ngăn 1200px không tràn ngoài vạch xanh và không double-gutter, phần tử chèn trực tiếp vào Section và Row mới tạo qua UI nằm trọn trong 1200px, Responsive Tablet (720px) / Mobile (lề 16px) / Xem trước (1200px căn giữa) + giữ chế độ Tràn viền (full) khi chủ động bật, và chèn phần tử tự do mới nằm trong vùng ngăn [120..1320] + readiness/buildId.',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
