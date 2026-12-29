const path = require('node:path');
const { createLab } = require('./lab-server.cjs');

const root = path.resolve(__dirname, '../..');

createLab({
  root,
  port: 4412,
  output: path.join(root, 'tmp/test-lab-lp-ai-sidebar-height'),
  suites: [
    {
      id: 'lp-ai-sidebar-height-source',
      title: 'Sidebar AI Xem đề xuất · 5 nhóm thu gọn chrome & chiều cao khung nội dung (Source UI)',
      count: 5,
      kind: 'ui',
      worker: 'lp-ai-sidebar-height/worker.cjs',
      runtime: 'source',
      description:
        'Render LandingPageTemplateContentDialog + CSS thật trong Chromium cô lập. Kiểm chứng thu gọn header/footer/status và ngưỡng chiều cao [data-panel-scroll] trên 8 viewport.',
    },
    {
      id: 'lp-ai-sidebar-height-local',
      title: 'Sidebar AI Xem đề xuất · 3 nhóm Next.js production local 8080',
      count: 3,
      kind: 'ui',
      worker: 'lp-ai-sidebar-height/worker.cjs',
      runtime: 'local',
      description:
        'Kiểm chứng bundle Next.js production trên http://127.0.0.1:8080 với auth/page/autosave fixture cô lập, không ghi DB website.',
    },
  ],
})
  .listen()
  .then((origin) => console.log('TestLab ' + origin))
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
