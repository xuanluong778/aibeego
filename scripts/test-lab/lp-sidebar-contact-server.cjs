const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');
const port = Number(process.env.TEST_LAB_PORT || 4457);
createLab({
  root,
  port,
  output: path.join(root, 'tmp/test-lab-sidebar-contact'),
  suites: [
    {
      id: 'lp-sidebar-contact-unit',
      title: 'Sidebar Phải & Widget Liên Hệ · Contract Unit & API (8 case)',
      count: 8,
      kind: 'ui',
      worker: 'lp-sidebar-contact-unit-worker.cjs',
      description:
        'Kiểm chứng thuần TypeScript trong container Docker cô lập (--network none --mount readonly): chuẩn hóa Zalo/Hotline/Messenger/Maps + chống XSS/SSRF, mặc định stack-above-chatbot, autofill Hồ sơ doanh nghiệp 1 chạm, sanitize & clone spec, LandingPagesService.getPublicBySlug/Preview stripping, và Back navigation từ Trang.',
    },
    {
      id: 'lp-sidebar-contact-ui',
      title: 'Sidebar Phải & Widget Liên Hệ · Chromium Thực Tế & Chống Che Form Chat (6 case)',
      count: 6,
      kind: 'ui',
      worker: 'lp-sidebar-contact-ui-worker.cjs',
      description:
        'Playwright Chromium với Builder + PublicLandingPageClient + ContactWidget + ChatbotWidget thật từ source: 6 nút Rail có nhãn tiếng Việt, tách Trang/Kỹ thuật, không giật tab khi click Canvas, bỏ lặp Typography ở Nội dung, Autofill + 5 mẫu Liên hệ + Autosave, và đo tọa độ Desktop/Mobile chứng minh nút Liên hệ nằm TRÊN nút Trợ lý AI & Popup Form Chat KHÔNG che nút Liên hệ.',
    },
    {
      id: 'landing-page-inspector-back',
      title: 'Hồi quy: Mũi tên Quay lại & Điều hướng Inspector',
      count: 4,
      kind: 'ui',
      worker: 'landing-page-inspector-back-worker.cjs',
    },
    {
      id: 'landing-page-unit',
      title: 'Hồi quy: 57 Unit & Logic Landing Page',
      count: 57,
      kind: 'ui',
      worker: 'landing-page-unit-worker.cjs',
    },
  ],
})
  .listen()
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
