process.env.LP_UI_GROUP='phase1';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { context, emit } = require('../events.cjs');

const root = path.resolve(__dirname, '../../..');
const id = process.argv[2];
assert.match(id || '', /^[a-f0-9]{12}$/);

const outDir = path.join(root, 'tmp/test-lab', id);
const buildDir = path.join(outDir, 'ui-build');
const label = 'aibeego.canonical-rows-ui=' + id;
const pw = (() => {
  const candidates = [
    path.join(root, 'tmp/overview-qa-tools/node_modules/playwright'),
    'playwright',
    'playwright-core',
  ];
  const pnpmDir = path.join(root, 'node_modules/.pnpm');
  if (fs.existsSync(pnpmDir)) {
    for (const d of fs.readdirSync(pnpmDir)) {
      if (d.startsWith('playwright-core@')) {
        candidates.push(path.join(pnpmDir, d, 'node_modules/playwright-core'));
      }
    }
  }
  for (const c of candidates) {
    try {
      return require(c);
    } catch {}
  }
  throw new Error('Playwright module not found in workspace');
})();

let server;
let browser;
let origin;
let failed = false;
const contexts = new Set();
let websiteBaseline;
function readWebsiteBaseline() {
  return execFileSync('docker', ['ps', '--filter', 'label=com.docker.compose.project=aibeego', '--format', '{{.ID}} {{.Names}} {{.Image}} {{.State}}'], {
    encoding: 'utf8', windowsHide: true,
  }).trim().split(/\r?\n/).filter(Boolean).sort();
}

function findChrome() {
  const cache = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  return fs
    .readdirSync(cache)
    .filter((s) => /^chromium-\d+$/.test(s))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    .map((s) => path.join(cache, s, 'chrome-win64/chrome.exe'))
    .find(fs.existsSync);
}

async function openHarness(viewport = { width: 1440, height: 900 }) {
  const c = await browser.newContext({
    viewport,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    serviceWorkers: 'block',
  });
  contexts.add(c);
  const requests = [];
  const errors = [];
  let creamParitySpec = null;

  await c.addInitScript(() => {
    localStorage.setItem(
      'ms_access_token',
      'fixture.' +
        btoa(JSON.stringify({ sub: 'qa', exp: Math.floor(Date.now() / 1000) + 3600 })) +
        '.fixture',
    );
  });

  await c.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.pathname.startsWith('/api/v1/')) {
      const apiPath = u.pathname.slice(7);
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method()) ? req.postDataJSON() : null;
      requests.push({ method: req.method(), path: apiPath, query: u.search, body });

      if (apiPath === '/auth/me') {
        return route.fulfill({
          json: {
            id: 'qa-user',
            email: 'qa@aibeego.invalid',
            role: 'OWNER',
            permissions: ['lead.read', 'lead.write', 'landing_page.write'],
          },
        });
      }
      if (apiPath === '/landing-pages/qa-page-1') {
        if (req.method() === 'GET') {
          return route.fulfill({
            json: {
              id: 'qa-page-1',
              name: 'QA Landing Page',
              slug: 'qa-landing-page',
              status: 'DRAFT',
              draftSpec: {
                version: 1,
                theme: 'MODERN',
                themeTokens: { primary: '#2563eb', background: '#ffffff', text: '#0f172a' },
                seo: {
                  title: 'QA Landing Page',
                  metaDescription: 'Mô tả QA',
                  canonical: null,
                  ogImage: null,
                  robotsIndex: true,
                },
                blocks: [
                  {
                    id: 'p0_hero',
                    type: 'Hero',
                    enabled: true,
                    spacing: 'lg',
                    headline: 'Liệu trình Chăm sóc Da QA',
                    subheadline: 'Phụ đề QA Landing',
                    ctaLabel: 'Đăng ký ngay',
                    ctaUrl: '#lead-form',
                    imageUrl: null,
                  },
                  {
                    id: 'p0_form',
                    type: 'LeadForm',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Đăng ký tư vấn',
                    submitLabel: 'Gửi thông tin',
                    successMessage: 'Cảm ơn bạn đã đăng ký!',
                    fields: [
                      {
                        id: 'f1',
                        name: 'name',
                        label: 'Họ tên',
                        fieldType: 'text',
                        required: true,
                        placeholder: 'Nguyễn Văn A',
                      },
                      {
                        id: 'f2',
                        name: 'phone',
                        label: 'Số điện thoại',
                        fieldType: 'tel',
                        required: true,
                        placeholder: '0901234567',
                      },
                    ],
                  },
                  {
                    id: 'p0_pricing',
                    type: 'Pricing',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Bảng giá',
                    plans: [
                      {
                        id: 'pl1',
                        name: 'Cơ bản',
                        price: '990.000đ',
                        period: '/lần',
                        features: ['Bước 1'],
                      },
                    ],
                  },
                ],
                meta: { clientRevision: 1 },
              },
            },
          });
        }
        return route.fulfill({
          json: {
            id: 'qa-page-1',
            name: 'QA Landing Page',
            slug: 'qa-landing-page',
            status: 'DRAFT',
            clientRevision: 99,
            draftSpec: body?.draftSpec || {},
          },
        });
      }
      if (apiPath === '/landing-pages/qa-page-reg') {
        if (req.method() === 'GET') {
          return route.fulfill({
            json: {
              id: 'qa-page-reg',
              name: 'QA Registration Pair LP13',
              slug: 'qa-registration-pair',
              status: 'DRAFT',
              draftSpec: {
                version: 1,
                theme: 'MODERN',
                themeTokens: { primary: '#0f172a', background: '#f8f7f4', text: '#0f172a' },
                seo: {
                  title: 'QA Registration Pair',
                  metaDescription: 'FX-LP-REG-PAIR',
                  canonical: null,
                  ogImage: null,
                  robotsIndex: true,
                },
                blocks: [
                  {
                    id: 'lp13_hero',
                    type: 'Hero',
                    enabled: true,
                    spacing: 'sm',
                    headline: 'Agency Portfolio QA',
                    subheadline: 'Fixture FX-LP-REG-PAIR',
                    ctaLabel: 'Trao đổi ngay',
                    ctaUrl: '#lead',
                    imageUrl: null,
                  },
                  {
                    id: 'lp13_cd',
                    type: 'Countdown',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Đồng hồ đếm ngược',
                    subheadline: 'Mốc demo 00:00 01/01/2028 · Giờ Việt Nam',
                    endsAt: '2028-01-01T00:00:00+07:00',
                    timezone: 'Asia/Ho_Chi_Minh',
                    styleVariant: 'boxes',
                    showDays: true,
                    showHours: true,
                    showMinutes: true,
                    showSeconds: true,
                    style: {
                      customCss: '--lp-registration-float: left; width: 50%; zoom: 1.34;',
                    },
                  },
                  {
                    id: 'lp13_form',
                    type: 'LeadForm',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Trao đổi dự án',
                    subheadline:
                      'Chia sẻ bài toán thương hiệu. Đội ngũ sẽ trao đổi phương án phù hợp.',
                    submitLabel: 'Gửi yêu cầu',
                    successMessage: 'Đã nhận thông tin!',
                    style: {
                      customCss: '--lp-registration-width: 50%; zoom: 1.34;',
                    },
                    fields: [
                      {
                        id: 'rf1',
                        name: 'name',
                        label: 'Họ và tên',
                        fieldType: 'text',
                        required: true,
                        placeholder: 'Tên của bạn',
                      },
                      {
                        id: 'rf2',
                        name: 'phone',
                        label: 'Số điện thoại / Zalo',
                        fieldType: 'tel',
                        required: true,
                        placeholder: 'Số điện thoại liên hệ',
                      },
                      {
                        id: 'rf3',
                        name: 'email',
                        label: 'Email',
                        fieldType: 'email',
                        required: false,
                        placeholder: 'Email của bạn',
                      },
                    ],
                  },
                  {
                    id: 'lp13_cd_launch',
                    type: 'Countdown',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Ưu đãi Ra mắt',
                    subheadline: 'Đăng ký sớm để nhận ưu đãi giới hạn',
                    endsAt: '2028-06-01T00:00:00+07:00',
                    timezone: 'Asia/Ho_Chi_Minh',
                    styleVariant: 'amethyst-flip',
                    showDays: true,
                    showHours: true,
                    showMinutes: true,
                    showSeconds: true,
                    showSignup: true,
                  },
                  {
                    id: 'lp13_form_solo',
                    type: 'LeadForm',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Form Độc Lập QA',
                    submitLabel: 'Đăng ký ngay',
                    successMessage: 'Thành công!',
                    fields: [
                      {
                        id: 'sf1',
                        name: 'name',
                        label: 'Họ tên',
                        fieldType: 'text',
                        required: true,
                        placeholder: 'Họ tên',
                      },
                      {
                        id: 'sf2',
                        name: 'phone',
                        label: 'SĐT',
                        fieldType: 'tel',
                        required: true,
                        placeholder: '0901234567',
                      },
                    ],
                  },
                ],
                meta: { clientRevision: 1, rendererVersion: 'agency-portfolio-v2' },
              },
            },
          });
        }
        return route.fulfill({
          json: {
            id: 'qa-page-reg',
            name: 'QA Registration Pair LP13',
            slug: 'qa-registration-pair',
            status: 'DRAFT',
            clientRevision: 99,
            draftSpec: body?.draftSpec || {},
          },
        });
      }
      if (apiPath === '/landing-pages/qa-page-standalone') {
        if (req.method() === 'GET') {
          return route.fulfill({
            json: {
              id: 'qa-page-standalone',
              name: 'QA Standalone Countdown + LeadForm',
              slug: 'qa-standalone-lp',
              status: 'DRAFT',
              draftSpec: {
                version: 1,
                theme: 'MODERN',
                themeTokens: { primary: '#0f172a', background: '#f8f7f4', text: '#0f172a' },
                seo: {
                  title: 'QA Standalone',
                  metaDescription: 'Standalone',
                  canonical: null,
                  ogImage: null,
                  robotsIndex: true,
                },
                blocks: [
                  {
                    id: 'st_cd',
                    type: 'Countdown',
                    enabled: true,
                    spacing: 'md',
                    headline: 'Đồng hồ đếm ngược',
                    subheadline: 'Mốc demo 00:00 01/01/2027 · Giờ Việt Nam',
                    endsAt: '2027-01-01T00:00:00+07:00',
                    timezone: 'Asia/Ho_Chi_Minh',
                    styleVariant: 'boxes',
                    showDays: true,
                    showHours: true,
                    showMinutes: true,
                    showSeconds: true,
                  },
                  {
                    id: 'st_form',
                    type: 'LeadForm',
                    enabled: true,
                    spacing: 'md',
                    positionMode: 'free',
                    freeLayout: { x: 120, y: 360, width: 1200, height: 520, reserveHeight: 520 },
                    headline: 'Trao đổi dự án',
                    subheadline: 'Chia sẻ bài toán thương hiệu.',
                    submitLabel: 'Gửi yêu cầu',
                    successMessage: 'Thành công!',
                    fields: [
                      {
                        id: 'sf1',
                        name: 'name',
                        label: 'Họ và tên',
                        fieldType: 'text',
                        required: true,
                        placeholder: 'Tên của bạn',
                      },
                      {
                        id: 'sf2',
                        name: 'phone',
                        label: 'Số điện thoại / Zalo',
                        fieldType: 'tel',
                        required: true,
                        placeholder: 'Số điện thoại liên hệ',
                      },
                    ],
                  },
                ],
                meta: { clientRevision: 1 },
              },
            },
          });
        }
        return route.fulfill({
          json: {
            id: 'qa-page-standalone',
            status: 'DRAFT',
            clientRevision: body?.clientRevision ?? 1,
            draftSpec: body?.draftSpec || {},
          },
        });
      }
      if (apiPath === '/landing-pages/qa-page-cream') {
        if (req.method() === 'GET') {
          const creamBox = {
            border: { color: '#d7dfde', style: 'solid', width: 1 },
            radius: { bl: 16, br: 16, tl: 16, tr: 16, linked: true },
            padding: { b: 24, l: 24, r: 24, t: 24, linked: true },
            borderOn: true,
            radiusOn: true,
            paddingOn: true,
            background: '#ffffff',
            backgroundOn: true,
          };
          return route.fulfill({
            json: {
              id: 'qa-page-cream',
              name: 'Agency Portfolio · Cream Editorial Sales',
              slug: 'agency-portfolio-cream-editorial-qa',
              status: 'DRAFT',
              draftSpec: {
                version: 1,
                theme: 'BOLD',
                themeTokens: {
                  primary: '#123a42',
                  secondary: '#262c2c',
                  background: '#f7f5f0',
                  surface: '#ffffff',
                  text: '#262c2c',
                  muted: '#4f616c',
                  border: '#d7dfde',
                },
                seo: {
                  title: 'Agency Cream Editorial QA',
                  metaDescription: 'QA',
                  canonical: null,
                  ogImage: null,
                  robotsIndex: true,
                },
                blocks: [
                  {
                    id: 'benefits_cloned_numbered',
                    type: 'Benefits',
                    enabled: true,
                    spacing: 'lg',
                    variant: 'numbered',
                    headline: 'Một hướng hợp tác cho từng giai đoạn',
                    subheadline: 'Tìm điểm bắt đầu phù hợp với chiến lược thương hiệu.',
                    background: '#edf1ef',
                    positionMode: 'flow',
                    style: {
                      padding: 'clamp(40px, 5.5vw, 80px) 0',
                      customCss:
                        '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem;',
                      // Simulates legacy already-cloned page with stale template lpItemBoxes keys
                      lpItemBoxes: {
                        refine_audience_1: creamBox,
                        refine_audience_2: creamBox,
                        refine_audience_3: creamBox,
                      },
                    },
                    items: [
                      {
                        id: 'item_new_num_1',
                        icon: null,
                        title: 'Chuẩn bị ra mắt',
                        description:
                          'Tập trung vào thông điệp, tài sản cần có và kênh tiếp cận đầu tiên.',
                      },
                      {
                        id: 'item_new_num_2',
                        icon: null,
                        title: 'Đang phát triển chiến dịch',
                        description:
                          'Làm rõ phần đang vướng trước khi tăng khối lượng nội dung hoặc ngân sách.',
                      },
                      {
                        id: 'item_new_num_3',
                        icon: null,
                        title: 'Cần một đối tác dài hạn',
                        description:
                          'Thống nhất vai trò, nhịp duyệt và cách báo cáo để hai đội ngũ phối hợp.',
                      },
                    ],
                  },
                  {
                    id: 'benefits_cloned_editorial',
                    type: 'Benefits',
                    enabled: true,
                    spacing: 'lg',
                    variant: 'editorial-list',
                    headline: 'Giá trị của chiến lược thương hiệu',
                    subheadline: 'Thông tin rõ ràng để bạn lựa chọn cách bắt đầu phù hợp.',
                    background: '#f7f5f0',
                    positionMode: 'flow',
                    style: {
                      padding: 'clamp(40px, 5.5vw, 80px) 0',
                      customCss:
                        '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem;',
                      // Simulates legacy already-cloned page with stale template lpItemBoxes keys
                      lpItemBoxes: {
                        benefits_1_agency_cream_editorial_item_1: creamBox,
                        benefits_1_agency_cream_editorial_item_2: creamBox,
                        benefits_1_agency_cream_editorial_item_3: creamBox,
                      },
                    },
                    items: [
                      {
                        id: 'item_new_ed_1',
                        icon: 'lightbulb',
                        title: 'Một hướng đi thống nhất',
                        description:
                          'Thông điệp, hình ảnh và điểm chạm được kết nối thay vì triển khai rời rạc.',
                      },
                      {
                        id: 'item_new_ed_2',
                        icon: 'target',
                        title: 'Phạm vi dễ theo dõi',
                        description:
                          'Thống nhất đầu việc, mốc duyệt và người phụ trách ngay khi bắt đầu.',
                      },
                      {
                        id: 'item_new_ed_3',
                        icon: 'chart',
                        title: 'Tài sản thuộc về bạn',
                        description:
                          'Quyền sử dụng và các file cần bàn giao được ghi rõ trong đề xuất hợp tác.',
                      },
                    ],
                  },
                  {
                    id: 'features_cloned_alternating',
                    type: 'Features',
                    enabled: true,
                    spacing: 'lg',
                    variant: 'alternating',
                    headline: 'Từ ý tưởng đến bộ tài sản dùng được',
                    subheadline: 'Những chi tiết giúp bạn hình dung rõ hơn trước khi chọn.',
                    background: '#f7f5f0',
                    positionMode: 'flow',
                    style: {
                      padding: 'clamp(40px, 5.5vw, 80px) 0',
                      customCss:
                        '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem;',
                      lpItemBoxes: {
                        refine_details_1: creamBox,
                        refine_details_2: creamBox,
                        refine_details_3: creamBox,
                      },
                    },
                    items: [
                      {
                        id: 'item_new_alt_1',
                        icon: null,
                        title: 'Bản yêu cầu có trọng tâm',
                        imageUrl: '/qa-thumb.svg',
                        description:
                          'Chốt đối tượng, mục tiêu và giới hạn dự án trước khi phát triển ý tưởng.',
                      },
                      {
                        id: 'item_new_alt_2',
                        icon: null,
                        title: 'Duyệt theo từng cột mốc',
                        imageUrl: '/qa-thumb.svg',
                        description:
                          'Xem thông điệp và hướng thiết kế trước, rồi mới hoàn thiện các định dạng.',
                      },
                      {
                        id: 'item_new_alt_3',
                        icon: null,
                        title: 'Bàn giao có hệ thống',
                        imageUrl: '/qa-thumb.svg',
                        description:
                          'Xác định file nguồn, quyền sử dụng, hướng dẫn và đầu mối hỗ trợ trong phạm vi hợp tác.',
                      },
                    ],
                  },
                ],
                meta: {
                  clientRevision: 1,
                  category: 'agency',
                  goldStandard: 'cream-editorial',
                  designFamily: 'editorial',
                  catalogVersion: 'gallery-v22-commercial-content',
                },
              },
            },
          });
        }
        return route.fulfill({
          json: {
            id: 'qa-page-cream',
            status: 'DRAFT',
            clientRevision: body?.clientRevision ?? 1,
            draftSpec: body?.draftSpec || {},
          },
        });
      }
      if (apiPath === '/landing-pages/qa-page-cream-parity') {
        if (req.method() === 'GET') {
          return route.fulfill({
            json: {
              id: 'qa-page-cream-parity',
              name: 'Agency Cream Editorial Parity',
              slug: 'agency-cream-editorial-parity-qa',
              status: 'DRAFT',
              draftSpec: creamParitySpec || {},
            },
          });
        }
        return route.fulfill({
          json: {
            id: 'qa-page-cream-parity',
            status: 'DRAFT',
            clientRevision: body?.clientRevision ?? 1,
            draftSpec: body?.draftSpec || {},
          },
        });
      }
      if (
        apiPath.startsWith('/landing-pages/qa-page-1/autosave') ||
        apiPath.startsWith('/landing-pages/qa-page-reg/autosave') ||
        apiPath.startsWith('/landing-pages/qa-page-standalone/autosave') ||
        apiPath.startsWith('/landing-pages/qa-page-cream/autosave') ||
        apiPath.startsWith('/landing-pages/qa-page-cream-parity/autosave')
      ) {
        return route.fulfill({
          json: {
            ok: true,
            clientRevision: body?.clientRevision ?? 1,
            requestId: body?.requestId ?? null,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      if (
        apiPath.startsWith('/landing-pages/qa-page-1/versions') ||
        apiPath.startsWith('/landing-pages/qa-page-reg/versions') ||
        apiPath.startsWith('/landing-pages/qa-page-standalone/versions') ||
        apiPath.startsWith('/landing-pages/qa-page-cream/versions') ||
        apiPath.startsWith('/landing-pages/qa-page-cream-parity/versions')
      ) {
        return route.fulfill({ json: { versions: [] } });
      }
      if (
        apiPath.startsWith('/landing-pages/qa-page-1/forms') ||
        apiPath.startsWith('/landing-pages/qa-page-reg/forms') ||
        apiPath.startsWith('/landing-pages/qa-page-standalone/forms') ||
        apiPath.startsWith('/landing-pages/qa-page-cream/forms') ||
        apiPath.startsWith('/landing-pages/qa-page-cream-parity/forms') ||
        apiPath.includes('/crm')
      ) {
        return route.fulfill({ json: { items: [], tags: [], pipelines: [] } });
      }
      if (apiPath.endsWith('/events')) return route.fulfill({ status: 201, json: { ok: true } });
      if (apiPath.endsWith('/lead')) {
        return route.fulfill({
          status: 201,
          json: {
            ok: true,
            leadId: 'qa-lead-1',
            isUpdate: false,
            message: 'Cảm ơn bạn đã đăng ký!',
          },
        });
      }
      if (apiPath.endsWith('/chatbot/message')) {
        return route.fulfill({
          status: 201,
          json: {
            ok: true,
            conversationId: 'qa-conv-1',
            reply: 'Dịch vụ chăm sóc da QA có giá ưu đãi 990.000đ.',
            humanTakeover: false,
            limitExceeded: false,
          },
        });
      }
      if (apiPath.endsWith('/chatbot/lead')) {
        return route.fulfill({ status: 201, json: { ok: true, leadId: 'qa-cb-lead-1' } });
      }
      if (apiPath.endsWith('/publication-options')) {
        return route.fulfill({
          json: {
            baseDomain: 'pages.qa.invalid',
            enabled: true,
            current: null,
            suggestedLabel: 'qa-landing',
            pathUrl: 'https://qa.invalid/p/qa-landing-page',
          },
        });
      }
      if (apiPath.endsWith('/subdomain-availability')) {
        const sub = (
          u.searchParams.get('label') ||
          u.searchParams.get('subdomain') ||
          ''
        ).toLowerCase();
        const reserved = sub === 'admin' || sub === 'taken-brand';
        return route.fulfill({
          json: {
            available: !reserved,
            label: sub,
            hostname: sub + '.pages.qa.invalid',
            message: reserved
              ? 'Tên subdomain này đã được giữ chỗ hoặc đang dùng.'
              : 'Subdomain hợp lệ và sẵn sàng sử dụng.',
          },
        });
      }
      if (apiPath === '/landing-pages/business-profile') {
        return route.fulfill({
          json: { businessName: 'QA Spa', description: '', targetCustomer: '' },
        });
      }
      if (apiPath.includes('/media')) {
        return route.fulfill({
          json: { items: [{ id: 'img-1', url: '/ui.css', name: 'anh-spa.jpg' }] },
        });
      }
      if (apiPath.endsWith('/validate-images')) {
        return route.fulfill({ json: { images: [] } });
      }
      if (apiPath.endsWith('/ai-template-content')) {
        return route.fulfill({
          json: {
            slots: [
              {
                id: 'p0_hero::headline',
                blockId: 'p0_hero',
                blockType: 'Hero',
                field: 'headline',
                kind: 'text',
                role: 'headline',
                label: 'Tiêu đề Hero',
                maxLength: 120,
                current: 'Liệu trình Chăm sóc Da QA',
                locked: false,
              },
            ],
            protectedSlotIds: [],
            proposals: [
              {
                slotId: 'p0_hero::headline',
                text: 'AI Spa Chuẩn 5 Sao',
                reason: 'Tăng chuyển đổi',
                status: 'ready',
                action: 'replace',
              },
            ],
            warnings: [],
            source: 'ai',
          },
        });
      }
      emit({
        type: 'observation',
        title: 'Unhandled API 404',
        actual: req.method() + ' ' + apiPath + u.search,
      });
      return route.fulfill({
        status: 404,
        json: { message: 'Unhandled fixture endpoint: ' + apiPath },
      });
    }
    if (u.origin !== origin) return route.fulfill({ status: 204, body: '' });
    if (u.pathname === '/favicon.ico' || u.pathname.startsWith('/landing-page-assets/')) {
      const localAsset = path.join(root, 'apps/web/public', u.pathname.replace(/^\/+/, ''));
      if (fs.existsSync(localAsset) && fs.statSync(localAsset).isFile()) {
        const ct = u.pathname.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream';
        return route.fulfill({ status: 200, contentType: ct, body: fs.readFileSync(localAsset) });
      }
      return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: '' });
    }
    return route.continue();
  });

  const page = await c.newPage();
  page.on('pageerror', (e) => {
    const msg = 'pageerror: ' + (e.stack || e.message);
    errors.push(msg);
    emit({ type: 'observation', title: 'Browser pageerror', actual: msg });
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const msg = 'console: ' + m.text();
      errors.push(msg);
      emit({ type: 'observation', title: 'Browser console.error', actual: msg });
    }
  });
  await page.goto(origin);
  await page
    .getByText('Liệu trình Chăm sóc Da QA')
    .waitFor({ timeout: 5000 })
    .catch(async (e) => {
      const bodyText = await page
        .locator('body')
        .innerText()
        .catch(() => '');
      throw new Error(
        `${e.message} | body=${bodyText.slice(0, 300)} | errors=${errors.join(' ; ')}`,
      );
    });
  return {
    page,
    requests,
    errors,
    setCreamParitySpec: (s) => {
      creamParitySpec = s;
    },
  };
}

async function step(title, input, expected, fn) {
  let actual;
  try {
    actual = await fn();
    assert.deepEqual(actual, expected);
    emit({ type: 'assertion', title, input, expected, actual, status: 'PASS' });
  } catch (e) {
    emit({
      type: 'assertion',
      title,
      input,
      expected,
      actual: actual ?? (e?.stack || String(e)),
      status: 'FAILED',
    });
    throw e;
  }
}

async function runCase(caseId, title, input, fn) {
  if (process.env.LP_UI_CASE && process.env.LP_UI_CASE !== caseId) return;
  await context.run(caseId, async () => {
    emit({
      type: 'case-start',
      id: caseId,
      title,
      input,
      layer: 'Real LP React Components + Tailwind + Playwright Chromium + API Fixtures',
    });
    let error;
    try {
      await fn();
    } catch (e) {
      failed = true;
      error = e;
      for (const c of contexts) {
        for (const p of c.pages()) {
          await p
            .screenshot({ path: path.join(outDir, 'failure-' + caseId + '.png'), fullPage: true })
            .catch(() => {});
        }
      }
    } finally {
      for (const c of contexts) await c.close();
      contexts.clear();
      emit({
        type: 'teardown-case',
        status: browser.contexts().length === 0 ? 'PASS' : 'FAILED',
        expected: 0,
        actual: browser.contexts().length,
      });
    }
    emit({ type: 'case-end', status: error ? 'FAILED' : 'PASS', error: error?.message });
  });
}

(async () => {
  if (process.argv.includes('--cleanup-only')) {
    websiteBaseline = JSON.parse(fs.readFileSync(path.join(outDir, 'website-baseline.json'), 'utf8'));
    const handoffFile = path.join(root, 'tmp/lp-canonical-rows-20261229/integration-baseline.json');
    if (fs.existsSync(handoffFile)) {
      const handoff = JSON.parse(fs.readFileSync(handoffFile)).externalWeb;
      if (handoff?.failedRun === id) {
        assert.deepEqual(websiteBaseline, handoff.beforeLines);
        assert.deepEqual(readWebsiteBaseline(), handoff.afterLines);
        const report = JSON.parse(fs.readFileSync(path.join(root, 'tmp/test-lab-lp-canonical-rows', id + '.json')));
        const original = report.events.find(e => e.type === 'cleanup')?.actual;
        assert(original?.browserClosed && original.portClosed && !original.containers && !original.buildDirectory);
        fs.writeFileSync(path.join(outDir, 'external-runtime-recovery.json'), JSON.stringify({
          originalBaseline: websiteBaseline, approvedIntegrationBaseline: handoff.afterLines,
          acceptedExternalRun: handoff.acceptedLocalRun,
          note: 'Original test remains FAILED. Owned resources were already closed; only an external accepted Web deployment differs. Cleanup-only verifies the integrated runtime without restoring any service.',
        }, null, 2));
        websiteBaseline = handoff.afterLines;
      }
    }

    const ids = execFileSync('docker', ['ps', '-aq', '--filter', 'label=' + label], {
      encoding: 'utf8',
      windowsHide: true,
    })
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (ids.length)
      execFileSync('docker', ['rm', '-f', ...ids], { windowsHide: true, stdio: 'pipe' });
    if (fs.existsSync(buildDir)) { assert(fs.realpathSync(buildDir).startsWith(fs.realpathSync(outDir)+path.sep)); fs.rmSync(buildDir, { recursive: true, force: true }); }
    // The finally block verifies the baseline and emits the cleanup result.
    return;
  }

  fs.mkdirSync(buildDir, { recursive: true });
  websiteBaseline = readWebsiteBaseline();
  fs.writeFileSync(path.join(outDir, 'website-baseline.json'), JSON.stringify(websiteBaseline, null, 2));
  const buildLog = execFileSync(
    'docker',
    [
      'run',
      '--name',
      'lp-ui-build-' + id,
      '--label',
      label,
      '--network',
      'none',
      '--mount',
      `type=bind,source=${root},target=/workspace,readonly`,
      '--mount',
      `type=bind,source=${buildDir},target=/output`,
      'aibeego9999-build:20261203-92e05e9',
      'node',
      '/workspace/scripts/test-lab/lp-canonical-rows/build-ui.cjs',
    ],
    {
      cwd: root,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 180000,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  fs.writeFileSync(path.join(outDir, 'ui-build.log'), buildLog);

  server = http.createServer((req, res) => {
    if (req.url === '/qa-thumb.svg') {
      res.setHeader('Content-Type', 'image/svg+xml');
      return res.end(
        '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#cbd5e1"/></svg>',
      );
    }
    const file = req.url === '/ui.js' ? 'ui.js' : req.url === '/ui.css' ? 'ui.css' : null;
    res.setHeader(
      'Content-Type',
      file === 'ui.js' ? 'application/javascript' : file ? 'text/css' : 'text/html; charset=utf-8',
    );
    res.end(
      file
        ? fs.readFileSync(path.join(buildDir, file))
        : '<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/ui.css"><body><div id="root"></div><script src="/ui.js"></script></body></html>',
    );
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await pw.chromium.launch({ headless: true, executablePath: findChrome() });

  emit({
    type: 'setup',
    status: 'PASS',
    input: { origin, browser: 'chromium-headless', api: 'fixture' },
    expected: { websiteWrites: false },
    actual: { websiteWrites: false },
  });

  if (process.env.LP_UI_GROUP === 'phase1') {
    await require('./'+(['layout','overlay','compat','native','flatsome'].includes(process.argv[3])?process.argv[3]+'-ui':'layout-ui')+'.cjs')({ runCase, step, openHarness, outDir });
  } else {
    await require('./landing-page-text-resize-cases.cjs')({ runCase, step, openHarness, outDir });
    await require('./landing-page-section-height-cases.cjs')({ runCase, step, openHarness, outDir });
    await require('./landing-page-equal-columns-cases.cjs')({ runCase, step, openHarness, outDir });
  }

  if (process.env.LP_UI_GROUP !== 'phase1') {
  await runCase(
    'LP-UI-01',
    'LP07/LP12 Trang công khai render đúng nội dung & không tràn ngang tại 1440px và 375px',
    { viewports: [1440, 375] },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await step(
        'Desktop 1440px overflow & runtime errors',
        { width: 1440 },
        { overflow: 0, errors: [] },
        async () => ({
          overflow: await page.evaluate(() =>
            Math.max(
              0,
              document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
          ),
          errors: [...errors],
        }),
      );
      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(200);
      await step(
        'Mobile 375px overflow & headline visible',
        { width: 375 },
        { overflow: 0, visible: true },
        async () => ({
          overflow: await page.evaluate(() =>
            Math.max(
              0,
              document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
          ),
          visible: await page.getByText('Liệu trình Chăm sóc Da QA').isVisible(),
        }),
      );
    },
  );

  await runCase(
    'LP-UI-02',
    'LP06 Form thu lead gửi payload sạch và hiện thông báo thành công (0 lỗi regex Chrome)',
    { phone: '0901234567' },
    async () => {
      const { page, requests, errors } = await openHarness();
      await page.locator('input[placeholder="Nguyễn Văn A"]').first().fill('Nguyễn Test UI');
      await page.locator('input[placeholder="0901234567"]').first().fill('0901234567');
      await page.getByRole('button', { name: 'Gửi thông tin', exact: true }).click();
      await page.getByText('Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.').waitFor({ timeout: 5000 });
      await step('Payload POST /lead & 0 lỗi console', {}, ['0901234567', true, []], async () => {
        const call = requests.find((r) => r.path.endsWith('/lead'));
        return [
          call?.body?.fields?.phone,
          await page.getByText('Cảm ơn bạn! Chúng tôi sẽ liên hệ sớm.').isVisible(),
          errors,
        ];
      });
    },
  );

  await runCase(
    'LP-UI-03',
    'LP06-S08 Chatbot widget mở, nhắn tin & nhận phản hồi từ bot',
    { query: 'Giá liệu trình?' },
    async () => {
      const { page, requests } = await openHarness();
      const trigger = page.getByRole('button', { name: /Trợ lý QA|Chat|Tư vấn/i }).first();
      await trigger.click();
      const input = page
        .locator('input[placeholder*="Nhập"], textarea[placeholder*="Nhập"]')
        .first();
      await input.waitFor({ timeout: 5000 });
      await input.fill('Giá liệu trình?');
      await input.press('Enter');
      await page
        .getByText('Dịch vụ chăm sóc da QA có giá ưu đãi 990.000đ.')
        .waitFor({ timeout: 5000 });
      await step('Chatbot POST /chatbot/message', {}, [true, true], async () => [
        requests.some((r) => r.path.endsWith('/chatbot/message')),
        await page.getByText('Dịch vụ chăm sóc da QA có giá ưu đãi 990.000đ.').isVisible(),
      ]);
    },
  );

  await runCase(
    'LP-UI-04',
    'LP05-S05-TC016 Hộp thoại Xuất bản chuyển subdomain nền tảng & kiểm tra reserved admin',
    { target: 'subdomain' },
    async () => {
      const { page } = await openHarness();
      await page.getByRole('button', { name: 'View Publish', exact: true }).click();
      await page.getByText('.pages.qa.invalid', { exact: true }).first().waitFor({ timeout: 5000 });
      await page.locator('input[type="radio"][value="subdomain"]').check();
      const subInput = page.locator('#lp-publish-subdomain');
      await subInput.fill('admin');
      await page.getByText(/đã được giữ chỗ/i).waitFor({ timeout: 5000 });
      await step('Subdomain reserved bị cảnh báo', {}, true, () =>
        page.getByText(/đã được giữ chỗ/i).isVisible(),
      );
      await subInput.fill('spa-dep-qa');
      await page.getByText(/sẵn sàng sử dụng/i).waitFor({ timeout: 5000 });
      await page
        .getByRole('button', { name: /Xuất bản/i })
        .last()
        .click();
      await page.locator('[data-qa-pub-result]').waitFor({ timeout: 5000 });
      await step(
        'Submit publish với publicationTarget=subdomain',
        {},
        '{"publicationTarget":"subdomain","subdomainSlug":"spa-dep-qa"}',
        () => page.locator('[data-qa-pub-result]').innerText(),
      );
    },
  );

  await runCase(
    'LP-UI-05',
    'LP10-S05-TC007 Hộp thoại Template Content AI tạo đề xuất & áp dụng an toàn',
    { productName: 'Spa Vàng 24K' },
    async () => {
      const { page, errors } = await openHarness();
      page.on('dialog', (d) => d.accept());
      await page.getByRole('button', { name: 'View Template AI', exact: true }).click();
      const dlg = page.locator('[role="dialog"]');
      await dlg.locator('input[required]').first().waitFor({ timeout: 5000 });
      const reqInputs = dlg.locator('input[required]');
      const reqCount = await reqInputs.count();
      for (let i = 0; i < reqCount; i++) {
        await reqInputs.nth(i).fill(i === 0 ? 'Spa Vàng 24K' : 'Nữ văn phòng');
      }
      const reqAreas = dlg.locator('textarea[required]');
      const areaCount = await reqAreas.count();
      for (let i = 0; i < areaCount; i++) {
        await reqAreas
          .nth(i)
          .fill('Liệu trình chăm sóc da chuyên sâu với tinh chất vàng 24K trong 60 phút.');
      }
      await page.getByRole('button', { name: 'Tạo đề xuất trên mẫu', exact: true }).click();
      await page.getByText('AI Spa Chuẩn 5 Sao').first().waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: /Áp dụng đã chọn/i }).click();
      await page.locator('[data-qa-apply-result]').waitFor({ timeout: 5000 });
      await step('Áp dụng proposal thành công & không lỗi JS', {}, [true, []], async () => [
        (await page.locator('[data-qa-apply-result]').innerText()).includes('p0_hero::headline'),
        errors,
      ]);
    },
  );

  await runCase(
    'LP-UI-06',
    'Builder Toolbar: Thêm text, sửa inline, xóa phần tử (không xóa section) & Undo mũi tên',
    { textEdit: 'Tiêu đề Mới QA' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder', exact: true }).click();
      const undoBtn = page.locator('[data-lp-toolbar-btn="undo"]').first();
      await undoBtn.waitFor({ timeout: 5000 });
      await page.locator('[data-lp-block-id="p0_hero"]').waitFor({ timeout: 5000 });

      const heroHeadline = page
        .locator('[data-lp-block-id="p0_hero"] [data-lp-inline-field="headline"]')
        .first();
      await heroHeadline.dblclick();
      await page
        .locator(
          '[data-lp-block-id="p0_hero"] [data-lp-inline-field="headline"][data-lp-inline-editing="1"]',
        )
        .waitFor({ timeout: 3000 });
      const horizontalTextToolbarCount = await page.locator('[data-lp-text-toolbar]').count();
      await page.keyboard.press('Control+A');
      await page.keyboard.type('Tiêu đề Mới QA');
      await page.waitForTimeout(100);

      await step(
        'Không hiện toolbar chữ nằm ngang & Undo khôi phục văn bản vừa sửa',
        {},
        [0, 'Tiêu đề Mới QA', 'Liệu trình Chăm sóc Da QA', []],
        async () => {
          const edited = (await heroHeadline.innerText()).trim();
          await undoBtn.click();
          await page.waitForTimeout(150);
          const reverted = (await heroHeadline.innerText()).trim();
          return [horizontalTextToolbarCount, edited, reverted, [...errors]];
        },
      );

      // Click CTA inline -> horizontal text toolbar must stay absent, vertical toolbar deletes CTA only, NOT p0_hero section
      const heroCta = page
        .locator('[data-lp-block-id="p0_hero"] [data-lp-inline-field="ctaLabel"]')
        .first();
      await heroCta.click();
      await page.waitForTimeout(100);
      const ctaTextToolbarCount = await page.locator('[data-lp-text-toolbar]').count();
      const verticalDelBtn = page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="delete"]')
        .first();
      await verticalDelBtn.waitFor({ timeout: 3000 });
      await verticalDelBtn.click();
      await page.waitForTimeout(150);

      await step(
        'Toolbar dọc chỉ ẩn CTA (không hiện thanh chữ ngang), giữ nguyên section Hero & Undo khôi phục CTA',
        {},
        [0, true, true],
        async () => {
          const heroStillExists = await page.locator('[data-lp-block-id="p0_hero"]').isVisible();
          await undoBtn.click();
          await page.waitForTimeout(150);
          const ctaRestored = await heroCta.isVisible();
          return [ctaTextToolbarCount, heroStillExists, ctaRestored];
        },
      );

      // Add a new text layer via Add Components rail -> Chọn mẫu văn bản -> first title preset
      const addBtn = page.locator('[data-lp-inspector-rail-btn="add-components"]').first();
      await addBtn.waitFor({ timeout: 3000 });
      await addBtn.click();
      const openTextLib = page.locator('[data-lp-open-text-library="1"]').first();
      await openTextLib.waitFor({ timeout: 3000 });
      await openTextLib.click();
      const firstPreset = page.locator('[data-lp-title-preset]').first();
      await firstPreset.waitFor({ timeout: 3000 });
      const beforeBlocks = await page.locator('[data-lp-block-id]').count();
      await firstPreset.click();
      await page.locator('[data-lp-block-id]').last().scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      const afterAdd = await page.locator('[data-lp-block-id]').count();
      await page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="delete"]')
        .first()
        .click();
      await page.waitForTimeout(150);
      const afterDel = await page.locator('[data-lp-block-id]').count();
      await undoBtn.click();
      await page.waitForTimeout(150);
      const afterUndoRestore = await page.locator('[data-lp-block-id]').count();
      await step(
        'Thêm văn bản, xóa lớp văn bản & Undo khôi phục chính xác',
        {},
        [true, true, true],
        async () => [
          afterAdd > beforeBlocks,
          afterDel === beforeBlocks,
          afterUndoRestore === afterAdd,
        ],
      );
    },
  );

  await runCase(
    'LP-UI-07',
    'Builder Drag & Resize: Di chuyển & kéo lớn nhỏ Form liên hệ + Card + Undo mũi tên',
    { resizeDx: 220 },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder', exact: true }).click();
      const undoBtn = page.locator('[data-lp-toolbar-btn="undo"]').first();
      await undoBtn.waitFor({ timeout: 5000 });

      const formSection = page.locator('[data-lp-block-id="p0_form"]').first();
      await formSection.waitFor({ timeout: 5000 });
      await formSection.scrollIntoViewIfNeeded();
      const formCard = formSection.locator('#lead-form').first();
      await formCard.click({ position: { x: 12, y: 12 } });
      await page.waitForTimeout(150);

      const seHandle = formSection.locator('[data-lp-resize-handle="se"]').first();
      await seHandle.waitFor({ timeout: 3000 });
      const formBoxBefore = await formCard.boundingBox();
      const handleBox = await seHandle.boundingBox();
      await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(handleBox.x + 200, handleBox.y + 80, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      const formBoxAfterResize = await formCard.boundingBox();

      await step(
        'LeadForm chọn được & kéo lớn hơn giới hạn 512px (max-w-lg)',
        {},
        [true, true],
        async () => [
          formBoxAfterResize.width > (formBoxBefore?.width || 0) + 100,
          formBoxAfterResize.width > 540,
        ],
      );

      // Now move the resized LeadForm via vertical Move handle -> resized width must NOT shrink back
      const moveTool = page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="move"]')
        .first();
      await moveTool.waitFor({ timeout: 3000 });
      const moveBox = await moveTool.boundingBox();
      const posBeforeMove = await formCard.boundingBox();
      await page.mouse.move(moveBox.x + moveBox.width / 2, moveBox.y + moveBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(moveBox.x + 120, moveBox.y + 60, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      const posAfterMove = await formCard.boundingBox();
      const formWidthAfterMove = (await formCard.boundingBox()).width;

      await step(
        'Di chuyển Form liên hệ không tụt kích thước đã kéo & đổi tọa độ thật',
        {},
        [true, true],
        async () => [
          Math.abs(posAfterMove.x - posBeforeMove.x) > 40 &&
            Math.abs(posAfterMove.y - posBeforeMove.y) > 20,
          Math.abs(formWidthAfterMove - formBoxAfterResize.width) <= 8,
        ],
      );

      // Offset resize on Pricing card (must NOT jump +120px right into safeArea!)
      const pricingCard = page
        .locator('[data-lp-block-id="p0_pricing"] [data-lp-item-id="pl1"]')
        .first();
      await pricingCard.scrollIntoViewIfNeeded();
      await pricingCard.click({ position: { x: 10, y: 10 } });
      await page.waitForTimeout(150);
      const cardBefore = await pricingCard.boundingBox();
      const cardSe = pricingCard.locator('[data-lp-resize-handle="se"]').first();
      await cardSe.waitFor({ timeout: 3000 });
      const cardSeBox = await cardSe.boundingBox();
      await page.mouse.move(cardSeBox.x + cardSeBox.width / 2, cardSeBox.y + cardSeBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(cardSeBox.x + 40, cardSeBox.y + 30, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      const cardAfter = await pricingCard.boundingBox();

      await step(
        'Kéo lớn nhỏ Card (offset mode) không bị nhảy lệch trục X',
        {},
        [true, true, []],
        async () => [
          Math.abs(cardAfter.x - cardBefore.x) <= 20,
          cardAfter.width > cardBefore.width + 20,
          [...errors],
        ],
      );

      // Undo clicks revert resize -> move -> resize
      await undoBtn.click();
      await page.waitForTimeout(150);
      const cardAfterUndo = await pricingCard.boundingBox();
      await step(
        'Bấm mũi tên Undo khôi phục kích thước Card trước đó',
        {},
        true,
        async () => Math.abs(cardAfterUndo.width - cardBefore.width) <= 4,
      );
    },
  );

  await runCase(
    'LP-UI-08',
    'LP13 Bước 1 & 2: LeadForm trong Registration Row không phình khung Resize Handles, kéo mượt không nhảy lung tung, Escape rollback & Undo 1 click',
    { fixture: 'FX-LP-REG-PAIR' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder RegPair', exact: true }).click();
      const undoBtn = page.locator('[data-lp-toolbar-btn="undo"]').first();
      await undoBtn.waitFor({ timeout: 5000 });

      const regRow = page.locator('[data-lp-registration-row="1"]').first();
      await regRow.waitFor({ timeout: 5000 });
      await regRow.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);

      const cdShell = page
        .locator('[data-lp-block-id="lp13_cd"][data-lp-section-chrome="1"]')
        .first();
      const formShell = page
        .locator('[data-lp-block-id="lp13_form"][data-lp-section-chrome="1"]')
        .first();
      const cdBefore0 = await cdShell.boundingBox();
      const formBefore0 = await formShell.boundingBox();

      await step(
        'Fixture FX-LP-REG-PAIR render đúng 2 cột Countdown trái + LeadForm phải',
        {},
        [true, true],
        async () => [
          Boolean(cdBefore0 && formBefore0 && formBefore0.x >= cdBefore0.x + cdBefore0.width - 4),
          Boolean(formBefore0 && formBefore0.width < 700),
        ],
      );

      // Click outer padding of Section LeadForm so displayTarget.element === 'section' (reproduces screenshot)
      await formShell.click({ position: { x: 8, y: 8 } });
      // Wait for inspector dock + canvas zoom transition to finish before measuring baseline rect
      await page.waitForTimeout(450);
      const moveBtn = page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="move"]')
        .first();
      await moveBtn.waitFor({ timeout: 3000 });
      const moveBox = await moveBtn.boundingBox();
      const cdBeforeDown = await cdShell.boundingBox();
      const rectBeforeDown = await formShell.boundingBox();
      const canvasRoot = page.locator('[data-lp-canvas-root]').first();
      const canvasBeforeDown = await canvasRoot.boundingBox();
      const formLocalBefore = {
        x: rectBeforeDown.x - canvasBeforeDown.x,
        y: rectBeforeDown.y - canvasBeforeDown.y,
        width: rectBeforeDown.width,
        height: rectBeforeDown.height,
      };

      // Step 1: PointerDown on Move button -> Resize Handles box must NOT bloat or cross Countdown
      await page.mouse.move(moveBox.x + moveBox.width / 2, moveBox.y + moveBox.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(80);
      const rectOnDown = await formShell.boundingBox();

      await step(
        'LP13-S01-TC001/TC002: Bấm Move Section LeadForm không phình khung (deltaW/H <= 4px) & không cắt qua Countdown',
        { widthBefore: Math.round(rectBeforeDown.width) },
        [true, true, true],
        async () => [
          Math.abs(rectOnDown.width - rectBeforeDown.width) <= 4,
          Math.abs(rectOnDown.height - rectBeforeDown.height) <= 4,
          rectOnDown.x >= cdBeforeDown.x + cdBeforeDown.width - 4,
        ],
      );

      // Step 2: Drag in L-shape (-80 X then +60 Y) and verify smooth tracking with no wild jumps
      const startMouseX = moveBox.x + moveBox.width / 2;
      const startMouseY = moveBox.y + moveBox.height / 2;
      const stepSamples = [];
      for (let i = 1; i <= 5; i++) {
        const mx = startMouseX - (80 * i) / 5;
        await page.mouse.move(mx, startMouseY);
        await page.waitForTimeout(25);
        const r = await formShell.boundingBox();
        stepSamples.push({
          expectedDx: -(80 * i) / 5,
          expectedDy: 0,
          actualDx: r.x - rectBeforeDown.x,
          actualDy: r.y - rectBeforeDown.y,
          w: r.width,
        });
      }
      for (let i = 1; i <= 5; i++) {
        const my = startMouseY + (60 * i) / 5;
        await page.mouse.move(startMouseX - 80, my);
        await page.waitForTimeout(25);
        const r = await formShell.boundingBox();
        stepSamples.push({
          expectedDx: -80,
          expectedDy: (60 * i) / 5,
          actualDx: r.x - rectBeforeDown.x,
          actualDy: r.y - rectBeforeDown.y,
          w: r.width,
        });
      }
      const rectLastMove = await formShell.boundingBox();
      await page.mouse.up();
      await page.waitForTimeout(250);
      const rectAfterUp = await formShell.boundingBox();
      const cdAfterFormMove = await cdShell.boundingBox();

      await step(
        'LP13-S02-TC001 & LP13-S04-TC001: Kéo bám con trỏ từng bước (err <= 12px), không nhảy ngược, dropDrift <= 4px, Countdown đứng yên',
        {},
        [true, true, true, true, true],
        async () => {
          const maxErrX = Math.max(...stepSamples.map((s) => Math.abs(s.actualDx - s.expectedDx)));
          const maxErrY = Math.max(...stepSamples.map((s) => Math.abs(s.actualDy - s.expectedDy)));
          const maxWidthDrift = Math.max(
            ...stepSamples.map((s) => Math.abs(s.w - rectBeforeDown.width)),
          );
          const dropDrift = Math.hypot(
            rectAfterUp.x - rectLastMove.x,
            rectAfterUp.y - rectLastMove.y,
          );
          const regGridPresent =
            (await page.locator('[data-lp-registration-grid="1"]').count()) === 1;
          const cdStable =
            Math.abs(cdAfterFormMove.x - cdBeforeDown.x) <= 4 &&
            Math.abs(cdAfterFormMove.y - cdBeforeDown.y) <= 4;
          return [
            maxErrX <= 12 && maxErrY <= 12,
            maxWidthDrift <= 4,
            dropDrift <= 4,
            regGridPresent,
            cdStable,
          ];
        },
      );

      // LP13-S05-TC001: Single click Undo restores original LeadForm rect (measured in canvas coordinates)
      await undoBtn.click();
      await page.waitForTimeout(300);
      const rectAfterUndo = await formShell.boundingBox();
      const canvasAfterUndo = await canvasRoot.boundingBox();
      const formLocalAfterUndo = {
        x: rectAfterUndo.x - canvasAfterUndo.x,
        y: rectAfterUndo.y - canvasAfterUndo.y,
        width: rectAfterUndo.width,
        height: rectAfterUndo.height,
      };
      await step(
        'LP13-S05-TC001: Bấm Undo đúng 1 lần trả LeadForm về nguyên tọa độ & kích thước',
        {},
        [true, true],
        async () => {
          const dx = Math.abs(formLocalAfterUndo.x - formLocalBefore.x);
          const dy = Math.abs(formLocalAfterUndo.y - formLocalBefore.y);
          const dw = Math.abs(formLocalAfterUndo.width - formLocalBefore.width);
          const dh = Math.abs(formLocalAfterUndo.height - formLocalBefore.height);
          if (dx > 2 || dy > 2 || dw > 2 || dh > 2) {
            return { dx, dy, dw, dh, formLocalBefore, formLocalAfterUndo };
          }
          return [dx <= 2 && dy <= 2, dw <= 2 && dh <= 2];
        },
      );

      // LP13-S02-TC005: Escape mid-drag rolls back cleanly and stops following cursor
      await formShell.click({ position: { x: 8, y: 8 } });
      await page.waitForTimeout(100);
      const moveBox2 = await moveBtn.boundingBox();
      await page.mouse.move(moveBox2.x + moveBox2.width / 2, moveBox2.y + moveBox2.height / 2);
      await page.mouse.down();
      await page.mouse.move(moveBox2.x - 70, moveBox2.y + 50, { steps: 5 });
      await page.waitForTimeout(50);
      await page.keyboard.press('Escape');
      await page.mouse.up();
      await page.mouse.move(moveBox2.x + 150, moveBox2.y + 120, { steps: 4 });
      await page.waitForTimeout(150);
      const rectAfterEsc = await formShell.boundingBox();
      const canvasAfterEsc = await canvasRoot.boundingBox();
      const formLocalAfterEsc = {
        x: rectAfterEsc.x - canvasAfterEsc.x,
        y: rectAfterEsc.y - canvasAfterEsc.y,
      };
      const draggingAttr = await formShell.getAttribute('data-lp-free-dragging');

      await step(
        'LP13-S02-TC005: Nhấn Escape giữa chừng hoàn tác sạch, không dính chuột & 0 lỗi JS',
        {},
        [true, null, []],
        async () => [
          Math.abs(formLocalAfterEsc.x - formLocalBefore.x) <= 2 &&
            Math.abs(formLocalAfterEsc.y - formLocalBefore.y) <= 2,
          draggingAttr,
          [...errors],
        ],
      );
    },
  );

  await runCase(
    'LP-UI-09',
    'LP13 Bước 3: Di chuyển Đồng hồ đếm ngược (Section Countdown, cụm 4 ô, ô NGÀY lẻ, Countdown Launch) & Undo/Redo 1 click',
    { fixture: 'FX-LP-REG-PAIR' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder RegPair', exact: true }).click();
      const undoBtn = page.locator('[data-lp-toolbar-btn="undo"]').first();
      const redoBtn = page.locator('[data-lp-toolbar-btn="redo"]').first();
      await undoBtn.waitFor({ timeout: 5000 });

      const cdShell = page
        .locator('[data-lp-block-id="lp13_cd"][data-lp-section-chrome="1"]')
        .first();
      const formShell = page
        .locator('[data-lp-block-id="lp13_form"][data-lp-section-chrome="1"]')
        .first();
      await cdShell.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);

      // 1. LP13-S03-TC001 + LP13-S04-TC002 + LP13-S05-TC002: Select Section Countdown and drag via toolbar Move
      await cdShell.click({ position: { x: 8, y: 8 } });
      // Wait for inspector dock + canvas zoom transition to finish before measuring baseline rect
      await page.waitForTimeout(450);
      const cdRect0 = await cdShell.boundingBox();
      const formRect0 = await formShell.boundingBox();
      const moveBtn = page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="move"]')
        .first();
      await moveBtn.waitFor({ timeout: 3000 });
      const hasFreeHandle = await moveBtn.getAttribute('data-lp-free-drag-handle');
      const moveBox = await moveBtn.boundingBox();
      await page.mouse.move(moveBox.x + moveBox.width / 2, moveBox.y + moveBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(
        moveBox.x + moveBox.width / 2 + 60,
        moveBox.y + moveBox.height / 2 + 70,
        { steps: 8 },
      );
      await page.waitForTimeout(40);
      const draggingDuring = await cdShell.getAttribute('data-lp-free-dragging');
      const cdRectLastMove = await cdShell.boundingBox();
      await page.mouse.up();
      await page.waitForTimeout(250);
      const cdRect1 = await cdShell.boundingBox();
      const formRect1 = await formShell.boundingBox();

      await step(
        'LP13-S03-TC001 & LP13-S04-TC002: Section Countdown di chuyển mượt (+60,+70), không phình, LeadForm giữ nguyên',
        {},
        ['1', '1', true, true, true],
        async () => {
          const dxActual = cdRect1.x - cdRect0.x;
          const dyActual = cdRect1.y - cdRect0.y;
          const dropDrift = Math.hypot(cdRect1.x - cdRectLastMove.x, cdRect1.y - cdRectLastMove.y);
          const formStable =
            Math.abs(formRect1.x - formRect0.x) <= 4 &&
            Math.abs(formRect1.y - formRect0.y) <= 4 &&
            Math.abs(formRect1.width - formRect0.width) <= 4;
          return [
            hasFreeHandle,
            draggingDuring,
            Math.abs(dxActual - 60) <= 12 && Math.abs(dyActual - 70) <= 12,
            Math.abs(cdRect1.width - cdRect0.width) <= 4 && dropDrift <= 4,
            formStable,
          ];
        },
      );

      // Undo 1 click -> Redo 1 click -> Undo 1 click to reset
      await undoBtn.click();
      await page.waitForTimeout(200);
      const cdAfterUndo = await cdShell.boundingBox();
      await redoBtn.click();
      await page.waitForTimeout(200);
      const cdAfterRedo = await cdShell.boundingBox();
      await step(
        'LP13-S05-TC002: Undo 1 click trả Section Countdown về gốc, Redo 1 click khôi phục vị trí kéo',
        {},
        [true, true],
        async () => [
          Math.abs(cdAfterUndo.x - cdRect0.x) <= 2 && Math.abs(cdAfterUndo.y - cdRect0.y) <= 2,
          Math.abs(cdAfterRedo.x - cdRect1.x) <= 2 && Math.abs(cdAfterRedo.y - cdRect1.y) <= 2,
        ],
      );
      await undoBtn.click();
      await page.waitForTimeout(150);

      // 2. LP13-S03-TC002: Move the 4-box clock cluster together
      const clockCluster = cdShell.locator('[data-lp-element-id="lp13_cd::countdown"]').first();
      const dayCell = cdShell.locator('[data-lp-countdown-unit="Ngày"]').first();
      const secCell = cdShell.locator('[data-lp-countdown-unit="Giây"]').first();
      const dayBeforeCluster = await dayCell.boundingBox();
      const secBeforeCluster = await secCell.boundingBox();
      const gapBefore = secBeforeCluster.x - dayBeforeCluster.x;
      // Click on top-left corner/gap of clockCluster (or between cells)
      const clusterBox = await clockCluster.boundingBox();
      const dayBoxRel = await dayCell.boundingBox();
      await page.mouse.click(
        dayBoxRel.x + dayBoxRel.width + 2,
        clusterBox.y + clusterBox.height / 2,
      );
      await page.waitForTimeout(150);
      const clusterSelected = await clockCluster.getAttribute('data-lp-element-selected');
      const moveBoxCluster = await moveBtn.boundingBox();
      await page.mouse.move(
        moveBoxCluster.x + moveBoxCluster.width / 2,
        moveBoxCluster.y + moveBoxCluster.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(
        moveBoxCluster.x + moveBoxCluster.width / 2 + 40,
        moveBoxCluster.y + moveBoxCluster.height / 2 + 35,
        { steps: 6 },
      );
      await page.mouse.up();
      await page.waitForTimeout(200);
      const dayAfterCluster = await dayCell.boundingBox();
      const secAfterCluster = await secCell.boundingBox();
      const gapAfter = secAfterCluster.x - dayAfterCluster.x;

      await step(
        'LP13-S03-TC002: Di chuyển cả cụm 4 ô đồng hồ đồng bộ (+40,+35) và giữ nguyên khoảng cách',
        {},
        ['1', true, true],
        async () => [
          clusterSelected,
          Math.abs(dayAfterCluster.x - dayBeforeCluster.x - 40) <= 12 &&
            Math.abs(dayAfterCluster.y - dayBeforeCluster.y - 35) <= 12,
          Math.abs(gapAfter - gapBefore) <= 3,
        ],
      );
      await undoBtn.click();
      await page.waitForTimeout(150);

      // 3. LP13-S03-TC003: Move single unit cell Ngày only
      const dayBeforeSingle = await dayCell.boundingBox();
      const secBeforeSingle = await secCell.boundingBox();
      await dayCell.click();
      await page.waitForTimeout(150);
      const moveBoxSingle = await moveBtn.boundingBox();
      await page.mouse.move(
        moveBoxSingle.x + moveBoxSingle.width / 2,
        moveBoxSingle.y + moveBoxSingle.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(
        moveBoxSingle.x + moveBoxSingle.width / 2 + 25,
        moveBoxSingle.y + moveBoxSingle.height / 2 + 20,
        { steps: 6 },
      );
      await page.mouse.up();
      await page.waitForTimeout(200);
      const dayAfterSingle = await dayCell.boundingBox();
      const secAfterSingle = await secCell.boundingBox();

      await step(
        'LP13-S03-TC003: Di chuyển riêng ô NGÀY (+25,+20) mà ô GIÂY không đổi vị trí',
        {},
        [true, true],
        async () => [
          Math.abs(dayAfterSingle.x - dayBeforeSingle.x - 25) <= 10 &&
            Math.abs(dayAfterSingle.y - dayBeforeSingle.y - 20) <= 10,
          Math.abs(secAfterSingle.x - secBeforeSingle.x) <= 2 &&
            Math.abs(secAfterSingle.y - secBeforeSingle.y) <= 2,
        ],
      );

      // 4. LP13-S03-TC004: Move CountdownLaunch (amethyst-flip) section
      const launchShell = page
        .locator('[data-lp-block-id="lp13_cd_launch"][data-lp-section-chrome="1"]')
        .first();
      await launchShell.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      const launchBefore = await launchShell.boundingBox();
      await launchShell.click({ position: { x: 10, y: 10 } });
      await page.waitForTimeout(150);
      const moveBoxLaunch = await moveBtn.boundingBox();
      const launchHasHandle = await moveBtn.getAttribute('data-lp-free-drag-handle');
      await page.mouse.move(
        moveBoxLaunch.x + moveBoxLaunch.width / 2,
        moveBoxLaunch.y + moveBoxLaunch.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(
        moveBoxLaunch.x + moveBoxLaunch.width / 2 + 40,
        moveBoxLaunch.y + moveBoxLaunch.height / 2 + 70,
        { steps: 8 },
      );
      await page.mouse.up();
      await page.waitForTimeout(250);
      const launchAfter = await launchShell.boundingBox();
      const launchCtaVisible = await launchShell
        .getByRole('button', { name: /Đăng ký/i })
        .first()
        .isVisible();

      await step(
        'LP13-S03-TC004: Section Countdown Launch di chuyển được, không phình khung, còn đủ CTA & 0 lỗi JS',
        {},
        ['1', true, true, true, []],
        async () => [
          launchHasHandle,
          launchAfter.y - launchBefore.y >= 40,
          Math.abs(launchAfter.width - launchBefore.width) <= 6,
          launchCtaVisible,
          [...errors],
        ],
      );
    },
  );

  await runCase(
    'LP-UI-10',
    'LP13-S01-TC003 / S02-TC003 / S04-TC004: LeadForm độc lập kéo 3 lần không drift & Responsive Tablet/Mobile không tràn ngang',
    { fixture: 'FX-LP-REG-PAIR' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder RegPair', exact: true }).click();
      await page.locator('[data-lp-toolbar-btn="undo"]').first().waitFor({ timeout: 5000 });

      // 1. Standalone LeadForm resized + moved 3 consecutive times without drift or size shrink
      const soloSection = page
        .locator('[data-lp-block-id="lp13_form_solo"][data-lp-section-chrome="1"]')
        .first();
      await soloSection.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      const soloCard = soloSection.locator('[data-lp-element-id="lp13_form_solo::form"]').first();
      await soloCard.click({ position: { x: 10, y: 10 } });
      await page.waitForTimeout(150);
      const soloSe = soloCard.locator('[data-lp-resize-handle="se"]').first();
      await soloSe.waitFor({ timeout: 3000 });
      const seBox = await soloSe.boundingBox();
      await page.mouse.move(seBox.x + seBox.width / 2, seBox.y + seBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(seBox.x + seBox.width / 2 + 100, seBox.y + seBox.height / 2 + 30, {
        steps: 6,
      });
      await page.mouse.up();
      await page.waitForTimeout(200);

      const wResized = (await soloCard.boundingBox()).width;
      const pos0 = await soloCard.boundingBox();
      const moveBtn = page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="move"]')
        .first();
      const moves = [
        [50, 25],
        [-30, 20],
        [20, -15],
      ];
      let maxDownJump = 0;
      for (const [dx, dy] of moves) {
        await soloCard.click({ position: { x: 10, y: 10 } });
        await page.waitForTimeout(100);
        const before = await soloCard.boundingBox();
        const mb = await moveBtn.boundingBox();
        await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(40);
        const onDown = await soloCard.boundingBox();
        maxDownJump = Math.max(maxDownJump, Math.hypot(onDown.x - before.x, onDown.y - before.y));
        await page.mouse.move(mb.x + mb.width / 2 + dx, mb.y + mb.height / 2 + dy, { steps: 6 });
        await page.mouse.up();
        await page.waitForTimeout(180);
      }
      const posEnd = await soloCard.boundingBox();

      await step(
        'LP13-S01-TC003 & S02-TC003: LeadForm độc lập kéo 3 lần liên tiếp không nhảy pointerdown, không tụt width, khớp tổng (+40,+30)',
        {},
        [true, true, true],
        async () => [
          maxDownJump <= 4,
          Math.abs(posEnd.width - wResized) <= 6,
          Math.abs(posEnd.x - pos0.x - 40) <= 16 && Math.abs(posEnd.y - pos0.y - 30) <= 16,
        ],
      );

      // 2. LP13-S04-TC004: Move registration-row Form on Desktop -> switch Tablet/Mobile (0 overflow) -> back to Desktop (coords preserved)
      const formShell = page
        .locator('[data-lp-block-id="lp13_form"][data-lp-section-chrome="1"]')
        .first();
      await formShell.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      await formShell.click({ position: { x: 8, y: 8 } });
      await page.waitForTimeout(120);
      const mbForm = await moveBtn.boundingBox();
      await page.mouse.move(mbForm.x + mbForm.width / 2, mbForm.y + mbForm.height / 2);
      await page.mouse.down();
      await page.mouse.move(mbForm.x + mbForm.width / 2 - 40, mbForm.y + mbForm.height / 2 + 40, {
        steps: 6,
      });
      await page.mouse.up();
      await page.waitForTimeout(200);
      const desktopMovedRect = await formShell.boundingBox();
      const canvasRoot10 = page.locator('[data-lp-canvas-root]').first();
      const desktopMovedLocalX = desktopMovedRect.x - (await canvasRoot10.boundingBox()).x;

      const tabletBtn = page.getByRole('button', { name: /Tablet|Máy tính bảng/i }).first();
      const mobileBtn = page.getByRole('button', { name: /Mobile|Điện thoại/i }).first();
      const desktopBtn = page.getByRole('button', { name: /Desktop|Máy tính$/i }).first();
      const measureOverflow = () =>
        page.evaluate(() => {
          const root = document.querySelector('[data-lp-canvas-root]');
          if (!root) return { overflow: 0, offenders: [] };
          const overflow = Math.max(0, root.scrollWidth - root.clientWidth);
          const rr = root.getBoundingClientRect();
          const offenders =
            overflow > 0
              ? Array.from(root.querySelectorAll('*'))
                  .map((el) => {
                    const r = el.getBoundingClientRect();
                    return {
                      tag: el.tagName,
                      id:
                        el.getAttribute('data-lp-block-id') ||
                        el.getAttribute('data-lp-element-id') ||
                        el.className?.toString?.().slice(0, 40),
                      over: Math.round(r.right - rr.right),
                      w: Math.round(r.width),
                    };
                  })
                  .filter((x) => x.over > 2)
                  .slice(0, 6)
              : [];
          return { overflow, offenders };
        });
      let tabletCheck = { overflow: 0, offenders: [] };
      let mobileCheck = { overflow: 0, offenders: [] };
      if (await tabletBtn.isVisible().catch(() => false)) {
        await tabletBtn.click();
        await page.waitForTimeout(250);
        tabletCheck = await measureOverflow();
      }
      if (await mobileBtn.isVisible().catch(() => false)) {
        await mobileBtn.click();
        await page.waitForTimeout(250);
        mobileCheck = await measureOverflow();
      }
      if (await desktopBtn.isVisible().catch(() => false)) {
        await desktopBtn.click();
        await page.waitForTimeout(250);
      }
      await formShell.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const desktopRestoredRect = await formShell.boundingBox();
      const desktopRestoredLocalX = desktopRestoredRect.x - (await canvasRoot10.boundingBox()).x;

      await step(
        'LP13-S04-TC004: Tablet/Mobile tràn ngang = 0px, quay lại Desktop giữ nguyên tọa độ & 0 lỗi JS',
        {},
        [0, 0, true, []],
        async () => {
          if (tabletCheck.overflow > 0 || mobileCheck.overflow > 0) {
            return { tabletCheck, mobileCheck, desktopMovedLocalX, desktopRestoredLocalX };
          }
          return [
            tabletCheck.overflow,
            mobileCheck.overflow,
            Math.abs(desktopRestoredLocalX - desktopMovedLocalX) <= 6,
            [...errors],
          ];
        },
      );
    },
  );

  await runCase(
    'LP-UI-11',
    'LP13 Standalone (ngoài registration-row): Section Countdown kéo được cả X & Y và Section LeadForm phình cũ tự thu gọn ôm sát card',
    { fixture: 'qa-page-standalone' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder Standalone', exact: true }).click();
      await page.locator('[data-lp-toolbar-btn="undo"]').first().waitFor({ timeout: 5000 });

      const cdShell = page
        .locator('[data-lp-block-id="st_cd"][data-lp-section-chrome="1"]')
        .first();
      const formShell = page
        .locator('[data-lp-block-id="st_form"][data-lp-section-chrome="1"]')
        .first();
      await cdShell.waitFor({ timeout: 5000 });
      await page.waitForTimeout(300);

      // 1. Standalone Section Countdown: click Section Countdown & drag (+70, +50) -> moves BOTH X and Y!
      await cdShell.click({ position: { x: 10, y: 10 } });
      await page.waitForTimeout(400);
      const moveBtn = page
        .locator('[data-lp-element-vertical-toolbar="1"] [data-lp-vertical-tool="move"]')
        .first();
      await moveBtn.waitFor({ timeout: 3000 });
      const moveBoxCd = await moveBtn.boundingBox();
      await page.mouse.move(moveBoxCd.x + moveBoxCd.width / 2, moveBoxCd.y + moveBoxCd.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(60);
      const cdBoxOnDown = await cdShell.boundingBox();
      await page.mouse.move(
        moveBoxCd.x + moveBoxCd.width / 2 + 70,
        moveBoxCd.y + moveBoxCd.height / 2 + 50,
        { steps: 8 },
      );
      await page.mouse.up();
      await page.waitForTimeout(250);
      const cdBoxAfter = await cdShell.boundingBox();

      await step(
        'Section Countdown độc lập tự ôm gọn nội dung và kéo di chuyển được cả trục X (+70) lẫn Y (+50)',
        {},
        [true, true],
        async () => [
          Math.abs(cdBoxAfter.x - cdBoxOnDown.x - 70) <= 12,
          Math.abs(cdBoxAfter.y - cdBoxOnDown.y - 50) <= 12,
        ],
      );

      // 2. Bloated saved standalone Section LeadForm (saved width=1200px) auto-heals to card width & moves smoothly!
      await formShell.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      // Click on the outer section band (outside the centered 512px card) to select Section LeadForm
      await formShell.click({ position: { x: 10, y: 10 } });
      await page.waitForTimeout(300);
      const moveBoxForm = await moveBtn.boundingBox();
      await page.mouse.move(
        moveBoxForm.x + moveBoxForm.width / 2,
        moveBoxForm.y + moveBoxForm.height / 2,
      );
      await page.mouse.down();
      await page.waitForTimeout(60);
      const formOnDown = await formShell.boundingBox();
      await page.mouse.move(
        moveBoxForm.x + moveBoxForm.width / 2 + 60,
        moveBoxForm.y + moveBoxForm.height / 2 - 40,
        { steps: 8 },
      );
      await page.mouse.up();
      await page.waitForTimeout(250);
      const formAfter = await formShell.boundingBox();

      await step(
        'Section LeadForm từng bị phình (width=1200) tự ôm sát card (<700px) & kéo bám mượt (+60,-40), 0 lỗi JS',
        {},
        [true, true, []],
        async () => {
          const okW = formOnDown.width < 700 && Math.abs(formAfter.width - formOnDown.width) <= 8;
          const okPos =
            Math.abs(formAfter.x - formOnDown.x - 60) <= 14 &&
            Math.abs(formAfter.y - formOnDown.y + 40) <= 14;
          if (!okW || !okPos) {
            return {
              formOnDown,
              formAfter,
              dx: formAfter.x - formOnDown.x,
              dy: formAfter.y - formOnDown.y,
              errors: [...errors],
            };
          }
          return [okW, okPos, [...errors]];
        },
      );
    },
  );

  await runCase(
    'LP-UI-12',
    'Section Benefits (editorial-list & Một hướng hợp tác cho từng giai đoạn): không nhảy chữ lên tiêu đề và đồng nhất bản Demo trong Builder',
    { fixture: 'agency-portfolio-cream-editorial' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });

      const inspectBenefitsSection = async (blockSelector) =>
        page.evaluate((sel) => {
          const block = document.querySelector(sel);
          if (!block) return null;
          const head = block.querySelector('[data-lp-section-head="1"]');
          const eyebrow = head?.querySelector('[data-lp-section-eyebrow="1"]');
          const headline = head?.querySelector('[data-lp-field-anchor="headline"]');
          const subheadline = head?.querySelector('[data-lp-field-anchor="subheadline"]');
          const headRect = head?.getBoundingClientRect();
          const eyRect = eyebrow?.getBoundingClientRect();
          const hRect = headline?.getBoundingClientRect();
          const sRect = subheadline?.getBoundingClientRect();
          const cards = Array.from(block.querySelectorAll('[data-lp-card-item="1"]')).map((c) => {
            const r = c.getBoundingClientRect();
            const cs = getComputedStyle(c);
            const titleEl = c.querySelector('h3');
            const descEl = c.querySelector('p');
            const tRect = titleEl?.getBoundingClientRect();
            const dRect = descEl?.getBoundingClientRect();
            return {
              x: Math.round(r.x),
              y: Math.round(r.y),
              right: Math.round(r.right),
              width: Math.round(r.width),
              bg: cs.backgroundColor,
              radius: cs.borderRadius,
              padLeft: cs.paddingLeft,
              borderLeftW: cs.borderLeftWidth,
              titleAboveDesc: Boolean(tRect && dRect && tRect.bottom <= dRect.top + 2),
            };
          });
          const centerOf = (r) => (r ? r.left + r.width / 2 : 0);
          const headCenter = centerOf(headRect);
          return {
            eyebrowAboveHeadline: Boolean(eyRect && hRect && eyRect.bottom <= hRect.top + 2),
            headlineAboveSubheadline: Boolean(hRect && sRect && hRect.bottom <= sRect.top + 2),
            eyebrowCentered: Boolean(
              eyRect && headRect && Math.abs(centerOf(eyRect) - headCenter) <= 14,
            ),
            headlineCentered: Boolean(
              hRect && headRect && Math.abs(centerOf(hRect) - headCenter) <= 14,
            ),
            subheadlineCentered: Boolean(
              sRect && headRect && Math.abs(centerOf(sRect) - headCenter) <= 14,
            ),
            rects: {
              eyebrow: eyRect
                ? {
                    top: Math.round(eyRect.top),
                    bottom: Math.round(eyRect.bottom),
                    left: Math.round(eyRect.left),
                    right: Math.round(eyRect.right),
                  }
                : null,
              headline: hRect
                ? {
                    top: Math.round(hRect.top),
                    bottom: Math.round(hRect.bottom),
                    left: Math.round(hRect.left),
                    right: Math.round(hRect.right),
                  }
                : null,
              subheadline: sRect
                ? {
                    top: Math.round(sRect.top),
                    bottom: Math.round(sRect.bottom),
                    left: Math.round(sRect.left),
                    right: Math.round(sRect.right),
                  }
                : null,
            },
            cards,
          };
        }, blockSelector);

      // 1. Measure Demo preview baseline (canvas = null)
      await page.getByRole('button', { name: 'View Demo Cream', exact: true }).click();
      await page
        .locator('[data-qa-cream-demo="1"] [data-lp-block-id="refine_audience"]')
        .waitFor({ timeout: 5000 });
      await page.waitForTimeout(200);
      const demoNumbered = await inspectBenefitsSection('[data-lp-block-id="refine_audience"]');
      const demoEditorial = await inspectBenefitsSection(
        '[data-lp-block-id="benefits_1_agency_cream_editorial"]',
      );

      // 2. Verify cloneLandingPageSpecWithNewIds remaps lpItemBoxes + meta.inlineTextStyles cleanly
      const cloneCheck = await page.evaluate(() => {
        const cloned = window.__lpTestClone(window.__lpCreamDemoSpec);
        const b0 = cloned.blocks[0];
        const b1 = cloned.blocks[1];
        const b0BoxKeys = Object.keys(b0.style?.lpItemBoxes || {});
        const b1BoxKeys = Object.keys(b1.style?.lpItemBoxes || {});
        const b0ItemIds = b0.items.map((it) => it.id);
        const b1ItemIds = b1.items.map((it) => it.id);
        const inlineKeys = Object.keys(cloned.meta?.inlineTextStyles || {});
        return {
          b0FreshIds: b0ItemIds.every((id) => !id.startsWith('refine_audience')),
          b0BoxesRemapped: b0ItemIds.every((id) => b0BoxKeys.includes(id)),
          b1FreshIds: b1ItemIds.every((id) => !id.startsWith('benefits_1_')),
          b1BoxesRemapped: b1ItemIds.every((id) => b1BoxKeys.includes(id)),
          inlineStylesRemapped:
            inlineKeys.includes(`${b0.id}::headline`) && inlineKeys.includes(`${b1.id}::headline`),
        };
      });

      await step(
        'cloneLandingPageSpecWithNewIds remap đầy đủ lpItemBoxes và meta.inlineTextStyles sang ID mới',
        {},
        {
          b0FreshIds: true,
          b0BoxesRemapped: true,
          b1FreshIds: true,
          b1BoxesRemapped: true,
          inlineStylesRemapped: true,
        },
        async () => cloneCheck,
      );

      // 3. Open Builder with legacy already-cloned page (orphaned lpItemBoxes keys) & compare against Demo
      await page.getByRole('button', { name: 'View Builder Cream', exact: true }).click();
      await page
        .locator('[data-lp-block-id="benefits_cloned_numbered"]')
        .waitFor({ timeout: 5000 });
      await page.waitForTimeout(350);
      const builderNumbered = await inspectBenefitsSection(
        '[data-lp-block-id="benefits_cloned_numbered"]',
      );
      const builderEditorial = await inspectBenefitsSection(
        '[data-lp-block-id="benefits_cloned_editorial"]',
      );

      await step(
        'Section Benefits editorial-list ("Giá trị của chiến lược thương hiệu"): xếp dọc LỢI ÍCH -> Tiêu đề -> Mô tả, căn giữa và giữ đủ 3 thẻ trắng giống Demo',
        {},
        [true, true, true, true, true],
        async () => {
          const stackOk =
            builderEditorial.eyebrowAboveHeadline &&
            builderEditorial.headlineAboveSubheadline &&
            demoEditorial.eyebrowAboveHeadline &&
            demoEditorial.headlineAboveSubheadline;
          const centerOk =
            builderEditorial.eyebrowCentered &&
            builderEditorial.headlineCentered &&
            builderEditorial.subheadlineCentered;
          const cardsWhiteOk =
            builderEditorial.cards.length === 3 &&
            builderEditorial.cards.every(
              (c, idx) =>
                c.bg === 'rgb(255, 255, 255)' &&
                c.radius === '16px' &&
                c.padLeft === '24px' &&
                c.borderLeftW === '1px' &&
                c.bg === demoEditorial.cards[idx].bg &&
                c.radius === demoEditorial.cards[idx].radius,
            );
          const titlesAboveDesc = builderEditorial.cards.every((c) => c.titleAboveDesc);
          if (!stackOk || !centerOk || !cardsWhiteOk || !titlesAboveDesc) {
            return { demoEditorial, builderEditorial };
          }
          return [stackOk, centerOk, cardsWhiteOk, titlesAboveDesc, true];
        },
      );

      await step(
        'Section Benefits numbered ("Một hướng hợp tác cho từng giai đoạn"): xếp dọc tiêu đề không nhảy dòng, 3 cột ngang & thẻ trắng đồng nhất Demo, 0 lỗi JS',
        {},
        [true, true, true, true, []],
        async () => {
          const stackOk =
            builderNumbered.eyebrowAboveHeadline &&
            builderNumbered.headlineAboveSubheadline &&
            builderNumbered.eyebrowCentered &&
            builderNumbered.headlineCentered &&
            builderNumbered.subheadlineCentered;
          const threeColsBuilder =
            builderNumbered.cards.length === 3 &&
            builderNumbered.cards[1].x >= builderNumbered.cards[0].right - 2 &&
            builderNumbered.cards[2].x >= builderNumbered.cards[1].right - 2;
          const threeColsDemo =
            demoNumbered.cards.length === 3 &&
            demoNumbered.cards[1].x >= demoNumbered.cards[0].right - 2 &&
            demoNumbered.cards[2].x >= demoNumbered.cards[1].right - 2;
          const cardsMatchDemo = builderNumbered.cards.every(
            (c, idx) =>
              c.bg === 'rgb(255, 255, 255)' &&
              c.radius === '16px' &&
              c.padLeft === '24px' &&
              c.borderLeftW === '1px' &&
              c.bg === demoNumbered.cards[idx].bg &&
              c.borderLeftW === demoNumbered.cards[idx].borderLeftW,
          );
          if (!stackOk || !threeColsBuilder || !threeColsDemo || !cardsMatchDemo || errors.length) {
            return { demoNumbered, builderNumbered, errors: [...errors] };
          }
          return [stackOk, threeColsBuilder, threeColsDemo, cardsMatchDemo, [...errors]];
        },
      );
    },
  );

  await runCase(
    'LP-UI-13',
    'Section Features alternating ("Từ ý tưởng đến bộ tài sản dùng được"): giữ nguyên so le trái/phải, đủ chiều rộng & không dồn phải trong Builder so với Demo',
    { fixture: 'agency-portfolio-cream-editorial' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });

      const inspectAlternating = async (blockSelector) =>
        page.evaluate((sel) => {
          const block = document.querySelector(sel);
          if (!block) return null;
          const head = block.querySelector('[data-lp-section-head="1"]');
          const eyRect = head
            ?.querySelector('[data-lp-section-eyebrow="1"]')
            ?.getBoundingClientRect();
          const hRect = head
            ?.querySelector('[data-lp-field-anchor="headline"]')
            ?.getBoundingClientRect();
          const sRect = head
            ?.querySelector('[data-lp-field-anchor="subheadline"]')
            ?.getBoundingClientRect();
          const rows = Array.from(block.querySelectorAll('[data-lp-card-item="1"]')).map((card) => {
            const alt = card.querySelector('[data-lp-alt-row="1"]');
            const imgHost = alt?.querySelector('[data-lp-element-kind="image"]');
            const copyBox = alt?.querySelector('.flex-1');
            const cRect = card.getBoundingClientRect();
            const aRect = alt?.getBoundingClientRect();
            const iRect = imgHost?.getBoundingClientRect();
            const tRect = copyBox?.getBoundingClientRect();
            const cardCs = getComputedStyle(card);
            const altCs = alt ? getComputedStyle(alt) : null;
            return {
              cardDir: cardCs.flexDirection,
              altDir: altCs?.flexDirection,
              cardWidth: Math.round(cRect.width),
              altWidth: Math.round(aRect?.width || 0),
              altFillsCard: Boolean(aRect && cRect.width > 0 && aRect.width >= cRect.width - 56),
              imgSide: iRect && tRect ? (iRect.left < tRect.left ? 'left' : 'right') : 'none',
              gapBetweenLeftEdgeAndCopy: tRect ? Math.round(tRect.left - cRect.left) : -1,
              gapBetweenLeftEdgeAndAlt: aRect ? Math.round(aRect.left - cRect.left) : -1,
              imgRect: iRect
                ? {
                    x: Math.round(iRect.left),
                    right: Math.round(iRect.right),
                    w: Math.round(iRect.width),
                  }
                : null,
              copyRect: tRect
                ? {
                    x: Math.round(tRect.left),
                    right: Math.round(tRect.right),
                    w: Math.round(tRect.width),
                  }
                : null,
              bg: cardCs.backgroundColor,
            };
          });
          return {
            headStacked: Boolean(
              eyRect &&
              hRect &&
              sRect &&
              eyRect.bottom <= hRect.top + 2 &&
              hRect.bottom <= sRect.top + 2,
            ),
            rows,
          };
        }, blockSelector);

      // 1. Measure Demo preview
      await page.getByRole('button', { name: 'View Demo Cream', exact: true }).click();
      await page
        .locator('[data-qa-cream-demo="1"] [data-lp-block-id="refine_details"]')
        .waitFor({ timeout: 5000 });
      await page.waitForTimeout(200);
      const demoAlt = await inspectAlternating('[data-lp-block-id="refine_details"]');

      // 2. Measure Builder (both unselected and after clicking card 0 so extra buttons appear)
      await page.getByRole('button', { name: 'View Builder Cream', exact: true }).click();
      const builderBlock = page.locator('[data-lp-block-id="features_cloned_alternating"]');
      await builderBlock.waitFor({ timeout: 5000 });
      await builderBlock.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const builderAlt = await inspectAlternating(
        '[data-lp-block-id="features_cloned_alternating"]',
      );

      // Click card 0 so selection/duplicate/freeDrag buttons mount before card-item
      await builderBlock
        .locator('[data-lp-card-item="1"]')
        .first()
        .click({ position: { x: 20, y: 20 } });
      await page.waitForTimeout(200);
      const builderAltSelected = await inspectAlternating(
        '[data-lp-block-id="features_cloned_alternating"]',
      );

      await step(
        'Section Features alternating: xếp dọc tiêu đề + từng card giữ cardDir=column, [data-lp-alt-row] rộng 100%, so le Trái -> Phải -> Trái giống hệt Demo',
        {},
        [true, true, true, true, []],
        async () => {
          const checkSet = (res) =>
            Boolean(
              res &&
              res.headStacked &&
              res.rows.length === 3 &&
              res.rows.every(
                (r) => r.cardDir === 'column' && r.altFillsCard && r.bg === 'rgb(255, 255, 255)',
              ) &&
              res.rows[0].imgSide === 'left' &&
              res.rows[1].imgSide === 'right' &&
              res.rows[2].imgSide === 'left' &&
              res.rows[1].gapBetweenLeftEdgeAndCopy <= 36,
            );
          const parityOk =
            builderAlt.rows.length === demoAlt.rows.length &&
            builderAlt.rows.every((r, i) => {
              const demoRow = demoAlt.rows[i];
              const scale = demoRow.cardWidth > 0 ? r.cardWidth / demoRow.cardWidth : 1;
              return (
                r.imgSide === demoRow.imgSide &&
                Math.abs(r.gapBetweenLeftEdgeAndAlt / scale - demoRow.gapBetweenLeftEdgeAndAlt) <=
                  4 &&
                Math.abs(r.gapBetweenLeftEdgeAndCopy / scale - demoRow.gapBetweenLeftEdgeAndCopy) <=
                  6
              );
            });
          if (
            !checkSet(demoAlt) ||
            !checkSet(builderAlt) ||
            !checkSet(builderAltSelected) ||
            !parityOk ||
            errors.length
          ) {
            return { demoAlt, builderAlt, builderAltSelected, parityOk, errors: [...errors] };
          }
          return [
            checkSet(demoAlt),
            checkSet(builderAlt),
            checkSet(builderAltSelected),
            parityOk,
            [...errors],
          ];
        },
      );
    },
  );

  await runCase(
    'LP-UI-14',
    'Chọn 2 phần tử / Nhóm trong Features alternating: hiện thanh toolbar dọc cam, kéo di chuyển cùng lúc & Undo khôi phục',
    { fixture: 'agency-portfolio-cream-editorial' },
    async () => {
      const { page, errors } = await openHarness({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'View Builder Cream', exact: true }).click();
      const undoBtn = page.locator('[data-lp-toolbar-btn="undo"]').first();
      await undoBtn.waitFor({ timeout: 5000 });

      const builderBlock = page.locator('[data-lp-block-id="features_cloned_alternating"]');
      await builderBlock.waitFor({ timeout: 5000 });
      const rows = builderBlock.locator('[data-lp-alt-row="1"]');
      const row2 = rows.nth(1);
      await row2.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);

      const titleWrap = row2.locator('[data-lp-inline-wrap="card-title"]').first();
      const descWrap = row2.locator('[data-lp-inline-wrap="card-description"]').first();
      await titleWrap.click();
      await page.waitForTimeout(120);
      await descWrap.click({ modifiers: ['Shift'] });
      await page.waitForTimeout(250);

      const groupFrame = page.locator('[data-lp-group-frame="1"]');
      await groupFrame.waitFor({ timeout: 3000 });
      const vToolbar = page.locator('[data-lp-element-vertical-toolbar="1"]');
      await vToolbar.waitFor({ timeout: 3000 });
      const moveTool = vToolbar.locator('[data-lp-vertical-tool="move"]').first();

      const frameRect0 = await groupFrame.boundingBox();
      const row2Rect0 = await row2.boundingBox();
      const barRect0 = await vToolbar.boundingBox();

      await step(
        'Chọn 2 phần tử hiện cả badge "Đã chọn · 2" lẫn thanh toolbar dọc cam bám sát phần tử (không nhảy ra ngoài box lớn)',
        {},
        ['0', true, true, true],
        async () => {
          const side = await vToolbar.getAttribute('data-lp-vertical-toolbar-side');
          const gluedToFrame =
            Boolean(barRect0 && frameRect0 && row2Rect0) &&
            ((side === 'right' &&
              barRect0.x - (frameRect0.x + frameRect0.width) >= 0 &&
              barRect0.x - (frameRect0.x + frameRect0.width) <= 24 &&
              barRect0.x + barRect0.width <= row2Rect0.x + row2Rect0.width + 4) ||
              (side === 'left' &&
                frameRect0.x - (barRect0.x + barRect0.width) >= 0 &&
                frameRect0.x - (barRect0.x + barRect0.width) <= 24 &&
                barRect0.x >= row2Rect0.x - 4));
          return [
            await groupFrame.getAttribute('data-lp-grouped'),
            (await page.locator('[data-lp-group-toolbar]').innerText()).includes('Đã chọn · 2'),
            await moveTool.isVisible(),
            gluedToFrame,
          ];
        },
      );

      // Also select 1 element AND 2-element group inside stacked wide Benefits editorial-list card 2 (between card 1 and card 3) -> toolbar must focus beside the selected element(s) inside card 2, NOT outside the big card border
      const editorialCard2 = page
        .locator('[data-lp-block-id="benefits_cloned_editorial"] [data-lp-item-id]')
        .nth(1);
      await editorialCard2.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const edTitleWrap = editorialCard2.locator('[data-lp-inline-wrap="card-title"]').first();
      const edDescWrap = editorialCard2.locator('[data-lp-inline-wrap="card-description"]').first();
      await edTitleWrap.click();
      await page.waitForTimeout(200);
      const edCardBox = await editorialCard2.boundingBox();
      const edTitleBox = await edTitleWrap.boundingBox();
      const edBarBox1 = await vToolbar.boundingBox();
      await edDescWrap.click({ modifiers: ['Shift'] });
      await page.waitForTimeout(200);
      const edGroupBox = await groupFrame.boundingBox();
      const edBarBox2 = await vToolbar.boundingBox();
      await step(
        'Chọn 1 phần tử & 2 phần tử trong card xếp dọc rộng editorial-list: toolbar bám sát phần tử bên trong box (không nhảy ra ngoài mép phải box lớn)',
        {},
        [true, true],
        async () => {
          const ok1 = Boolean(
            edCardBox &&
            edTitleBox &&
            edBarBox1 &&
            ((edBarBox1.x - (edTitleBox.x + edTitleBox.width) >= 0 &&
              edBarBox1.x - (edTitleBox.x + edTitleBox.width) <= 24) ||
              (edTitleBox.x - (edBarBox1.x + edBarBox1.width) >= 0 &&
                edTitleBox.x - (edBarBox1.x + edBarBox1.width) <= 24)) &&
            edBarBox1.x + edBarBox1.width < edCardBox.x + edCardBox.width - 20,
          );
          const ok2 = Boolean(
            edCardBox &&
            edGroupBox &&
            edBarBox2 &&
            edBarBox2.x - (edGroupBox.x + edGroupBox.width) >= 0 &&
            edBarBox2.x - (edGroupBox.x + edGroupBox.width) <= 24 &&
            edBarBox2.x + edBarBox2.width < edCardBox.x + edCardBox.width - 20,
          );
          if (!ok1 || !ok2) return { edCardBox, edTitleBox, edBarBox1, edGroupBox, edBarBox2 };
          return [ok1, ok2];
        },
      );

      // Re-select 2 elements in Features alternating Row 2 before drag checks
      await row2.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      await titleWrap.click();
      await page.waitForTimeout(120);
      await descWrap.click({ modifiers: ['Shift'] });
      await page.waitForTimeout(250);
      await groupFrame.waitFor({ timeout: 3000 });
      await vToolbar.waitFor({ timeout: 3000 });

      const t0 = await titleWrap.boundingBox();
      const d0 = await descWrap.boundingBox();
      const moveBox = await moveTool.boundingBox();
      await page.mouse.move(moveBox.x + moveBox.width / 2, moveBox.y + moveBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(
        moveBox.x + moveBox.width / 2 + 40,
        moveBox.y + moveBox.height / 2 + 18,
        { steps: 6 },
      );
      await page.mouse.up();
      await page.waitForTimeout(250);
      const t1 = await titleWrap.boundingBox();
      const d1 = await descWrap.boundingBox();

      await step(
        'Kéo qua nút Di chuyển trên toolbar dọc di chuyển đồng thời cả 2 phần tử trước khi Nhóm',
        {},
        [true, true],
        async () => {
          const dxT = t1.x - t0.x;
          const dyT = t1.y - t0.y;
          const dxD = d1.x - d0.x;
          const dyD = d1.y - d0.y;
          return [dxT >= 25 && dyT >= 10, Math.abs(dxT - dxD) <= 4 && Math.abs(dyT - dyD) <= 4];
        },
      );

      await undoBtn.click();
      await row2.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);

      // Direct pointer drag on selected item while ungrouped (grouped=0)
      const tBeforeDirect = await titleWrap.boundingBox();
      const dBeforeDirect = await descWrap.boundingBox();
      await page.mouse.move(tBeforeDirect.x + 20, tBeforeDirect.y + tBeforeDirect.height / 2);
      await page.mouse.down();
      await page.mouse.move(tBeforeDirect.x + 56, tBeforeDirect.y + tBeforeDirect.height / 2 + 16, {
        steps: 6,
      });
      await page.mouse.up();
      await page.waitForTimeout(250);
      const tAfterDirect = await titleWrap.boundingBox();
      const dAfterDirect = await descWrap.boundingBox();

      await step(
        'Kéo trực tiếp lên phần tử đã chọn (chưa Nhóm) di chuyển đồng thời cả 2 phần tử',
        {},
        [true, true],
        async () => [
          tAfterDirect.x - tBeforeDirect.x >= 20 && tAfterDirect.y - tBeforeDirect.y >= 8,
          Math.abs(tAfterDirect.x - tBeforeDirect.x - (dAfterDirect.x - dBeforeDirect.x)) <= 4 &&
            Math.abs(tAfterDirect.y - tBeforeDirect.y - (dAfterDirect.y - dBeforeDirect.y)) <= 4,
        ],
      );

      await undoBtn.click();
      await row2.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);

      // Group -> vertical toolbar still stays visible -> drag via [data-lp-group-selection-hit]
      await page.locator('[data-lp-group-toolbar-action]').click();
      await page.waitForTimeout(200);
      const groupHit = page.locator('[data-lp-group-selection-hit="1"]');
      await groupHit.waitFor({ timeout: 3000 });
      const tGrp0 = await titleWrap.boundingBox();
      const dGrp0 = await descWrap.boundingBox();
      const hitBox = await groupHit.boundingBox();
      await page.mouse.move(hitBox.x + 20, hitBox.y + 12);
      await page.mouse.down();
      await page.mouse.move(hitBox.x + 56, hitBox.y + 28, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(250);
      const tGrp1 = await titleWrap.boundingBox();
      const dGrp1 = await descWrap.boundingBox();

      await step(
        'Sau khi bấm Nhóm: hiện toolbar dọc, kéo khung Nhóm di chuyển đồng thời cả 2 & 0 lỗi JS',
        {},
        ['1', true, true, true, []],
        async () => [
          await groupFrame.getAttribute('data-lp-grouped'),
          await vToolbar.isVisible(),
          tGrp1.x - tGrp0.x >= 20 && tGrp1.y - tGrp0.y >= 8,
          Math.abs(tGrp1.x - tGrp0.x - (dGrp1.x - dGrp0.x)) <= 4 &&
            Math.abs(tGrp1.y - tGrp0.y - (dGrp1.y - dGrp0.y)) <= 4,
          [...errors],
        ],
      );

      // Reproduce screenshot: Hero trust-icon + trustPoint multi-select -> Move button enabled, Nhóm shown, drag via toolbar + direct drag both work across siblings
      await page.getByRole('button', { name: 'View Builder', exact: true }).click();
      await page.locator('[data-lp-block-id="p0_hero"]').waitFor({ timeout: 5000 });
      await page.waitForTimeout(250);
      const trustIcon = page.locator('[data-lp-element-id="p0_hero::item:trust-icon-1"]').first();
      const trustText = page
        .locator(
          '[data-lp-block-id="p0_hero"] [data-lp-inline-wrap][data-lp-free-id="p0_hero::trustPoint:1"]',
        )
        .first();
      await trustIcon.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);
      await trustIcon.click();
      await page.waitForTimeout(120);
      await trustText.click({ modifiers: ['Shift'] });
      await page.waitForTimeout(250);
      await groupFrame.waitFor({ timeout: 3000 });
      await vToolbar.waitFor({ timeout: 3000 });

      const heroGroupToolbarText = await page.locator('[data-lp-group-toolbar]').innerText();
      const heroMoveDisabled = await moveTool.isDisabled();
      const i0 = await trustIcon.boundingBox();
      const tt0 = await trustText.boundingBox();
      const hMoveBox = await moveTool.boundingBox();
      await page.mouse.move(hMoveBox.x + hMoveBox.width / 2, hMoveBox.y + hMoveBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(
        hMoveBox.x + hMoveBox.width / 2 + 48,
        hMoveBox.y + hMoveBox.height / 2 + 26,
        { steps: 6 },
      );
      await page.mouse.up();
      await page.waitForTimeout(250);
      const i1 = await trustIcon.boundingBox();
      const tt1 = await trustText.boundingBox();

      // Also direct drag directly on trustText -> must move BOTH (no single-element drag steal or collision freeze)
      await page.mouse.move(tt1.x + tt1.width / 2, tt1.y + tt1.height / 2);
      await page.mouse.down();
      await page.mouse.move(tt1.x + tt1.width / 2 + 30, tt1.y + tt1.height / 2 + 18, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(250);
      const i2 = await trustIcon.boundingBox();
      const tt2 = await trustText.boundingBox();

      await step(
        'Chọn 2 phần tử Hero (icon ✓ + chữ trustPoint): hiện Nhóm, nút Di chuyển mở khóa & kéo đồng thời qua toolbar lẫn kéo trực tiếp',
        {},
        [true, false, true, true, true, true, []],
        async () => [
          heroGroupToolbarText.includes('Nhóm'),
          heroMoveDisabled,
          i1.x - i0.x >= 30 && i1.y - i0.y >= 15,
          Math.abs(i1.x - i0.x - (tt1.x - tt0.x)) <= 4 &&
            Math.abs(i1.y - i0.y - (tt1.y - tt0.y)) <= 4,
          i2.x - i1.x >= 18 && i2.y - i1.y >= 8,
          Math.abs(i2.x - i1.x - (tt2.x - tt1.x)) <= 4 &&
            Math.abs(i2.y - i1.y - (tt2.y - tt1.y)) <= 4,
          [...errors],
        ],
      );
    },
  );

  await runCase(
    'LP-UI-15',
    'Cream Editorial Demo vs Builder (1440px): Hero trustPoints nằm 1 hàng ngang 3 cột, Gallery/Countdown/CTA/Pricing/Header đồng nhất kích thước & style 100%',
    { fixture: 'agency-portfolio-cream-editorial' },
    async () => {
      const collectParity = async (page, scopeSel, isDemo) =>
        page.evaluate(
          ([s, demoFlag]) => {
            const scope = document.querySelector(s);
            const zoomEl = document.querySelector('[data-lp-canvas-zoom]');
            const zoom = demoFlag
              ? 1
              : Number(zoomEl?.getAttribute('data-lp-canvas-zoom') || '1') || 1;
            const un = (v) => Math.round((v / zoom) * 10) / 10;
            const canvasRoot = scope.querySelector('[data-lp-canvas-root="1"]');
            const crRect = canvasRoot?.getBoundingClientRect();
            const hero = scope.querySelector('section[aria-label="Hero"]');
            const heroH1 = hero?.querySelector('h1');
            const heroH1Wrap = heroH1?.closest('[data-lp-inline-wrap="heading"]');
            const heroSub = hero?.querySelector(
              '[data-lp-hero-copy] [data-lp-inline-wrap="paragraph"], [data-lp-hero-copy] > p',
            );
            const trustItems = Array.from(
              hero?.querySelectorAll('[data-lp-hero-trust] > li') || [],
            ).map((li) => {
              const r = li.getBoundingClientRect();
              const leaf =
                li.querySelector(
                  '[data-lp-inline-field^="trustPoint:"], [data-lp-motion-field^="trustPoint:"]',
                ) ||
                li.lastElementChild?.querySelector('span:last-child') ||
                li.lastElementChild;
              const inlineWrap = li.querySelector('[data-lp-inline-wrap]');
              return {
                y: un(r.top),
                w: un(r.width),
                h: un(r.height),
                leafFont: leaf ? getComputedStyle(leaf).fontSize : null,
                wrapPad: inlineWrap
                  ? `${getComputedStyle(inlineWrap).paddingTop}/${getComputedStyle(inlineWrap).paddingRight}/${getComputedStyle(inlineWrap).paddingBottom}/${getComputedStyle(inlineWrap).paddingLeft}`
                  : null,
              };
            });
            const hdrBtn = (demoFlag ? document : scope).querySelector(
              '[data-lp-block-id="header_catalog"] a[href="#lead-form"], [data-lp-block-id="header_catalog"] [data-lp-inline-field="ctaLabel"]',
            );
            const seen = new Set();
            const sections = {};
            for (const host of scope.querySelectorAll('[data-lp-block-id]')) {
              const id = host.getAttribute('data-lp-block-id');
              if (!id || seen.has(id)) continue;
              const sec = host.matches('section,header,footer')
                ? host
                : host.querySelector(
                    ':scope > section, :scope > [data-lp-section-content] > section, :scope > header, :scope > [data-lp-section-content] > header, [data-lp-section-content] section',
                  );
              if (!sec || id === 'header_catalog') continue;
              seen.add(id);
              const sr = sec.getBoundingClientRect();
              const cs = getComputedStyle(sec);
              const inner = sec.querySelector('[data-lp-container-inner]') || sec;
              const ir = inner.getBoundingClientRect();
              const cta = sec.querySelector(
                '[data-lp-hero-cta] a, [data-lp-hero-cta] [data-lp-inline-field="ctaLabel"], [data-lp-cta-band] a, [data-lp-cta-band] [data-lp-inline-field="ctaLabel"]',
              );
              const cards = Array.from(
                sec.querySelectorAll('[data-lp-card-item="1"], [data-lp-pricing-card="1"]'),
              ).map((c) => {
                const cr = c.getBoundingClientRect();
                return { w: un(cr.width), h: un(cr.height), y: un(cr.top) };
              });
              const cardRows = [];
              for (const c of cards) {
                if (!cardRows.some((y) => Math.abs(y - c.y) <= 12)) cardRows.push(c.y);
              }
              sections[id] = {
                secW: un(sr.width),
                secH: un(sr.height),
                innerW: un(ir.width),
                padX: `${cs.paddingLeft}/${cs.paddingRight}`,
                cardRowCount: cardRows.length,
                cards,
                cta: cta
                  ? {
                      w: un(cta.getBoundingClientRect().width),
                      h: un(cta.getBoundingClientRect().height),
                      bg: getComputedStyle(cta).backgroundColor,
                      color: getComputedStyle(cta).color,
                    }
                  : null,
              };
            }
            return {
              rawCssCanvasW: canvasRoot?.offsetWidth || null,
              canvasW: crRect ? un(crRect.width) : null,
              trustRows: new Set(trustItems.map((i) => Math.round(i.y / 12) * 12)).size,
              trustItems,
              h1TextWrap: heroH1 ? getComputedStyle(heroH1).textWrap : null,
              h1WrapBorder: heroH1Wrap ? getComputedStyle(heroH1Wrap).borderTopWidth : '0px',
              heroSubMt: heroSub ? getComputedStyle(heroSub).marginTop : null,
              hdrBtnH: hdrBtn ? un(hdrBtn.getBoundingClientRect().height) : null,
              hdrBtnW: hdrBtn ? un(hdrBtn.getBoundingClientRect().width) : null,
              sections,
            };
          },
          [scopeSel, isDemo],
        );

      const demoCtx = await openHarness({ width: 1440, height: 900 });
      await demoCtx.page
        .getByRole('button', { name: 'View Demo Cream Parity', exact: true })
        .click();
      await demoCtx.page
        .locator('[data-qa-cream-parity-demo="1"] [data-lp-hero-trust]')
        .waitFor({ timeout: 5000 });
      await demoCtx.page.evaluate(() => document.fonts?.ready).catch(() => {});
      await demoCtx.page.waitForTimeout(300);
      const demo = await collectParity(demoCtx.page, '[data-qa-cream-parity-demo="1"]', true);

      const bldrCtx = await openHarness({ width: 1440, height: 900 });
      const paritySpec = await bldrCtx.page.evaluate(() => window.__lpCreamParitySpec);
      bldrCtx.setCreamParitySpec(paritySpec);
      await bldrCtx.page
        .getByRole('button', { name: 'View Builder Cream Parity', exact: true })
        .click();
      await bldrCtx.page
        .locator('[data-lp-canvas-scroll] [data-lp-hero-trust]')
        .waitFor({ timeout: 5000 });
      await bldrCtx.page.evaluate(() => document.fonts?.ready).catch(() => {});
      await bldrCtx.page.waitForTimeout(450);
      const builder = await collectParity(bldrCtx.page, '[data-lp-canvas-scroll]', false);

      const diffs = [];
      for (const [id, d] of Object.entries(demo.sections)) {
        const b = builder.sections[id];
        if (!b) {
          diffs.push(`missing:${id}`);
          continue;
        }
        if (Math.abs(d.secW - b.secW) > 3) diffs.push(`${id}.secW:${d.secW}vs${b.secW}`);
        if (Math.abs(d.secH - b.secH) > 4) diffs.push(`${id}.secH:${d.secH}vs${b.secH}`);
        if (Math.abs(d.innerW - b.innerW) > 3) diffs.push(`${id}.innerW:${d.innerW}vs${b.innerW}`);
        if (d.padX !== b.padX) diffs.push(`${id}.padX:${d.padX}vs${b.padX}`);
        if (d.cardRowCount !== b.cardRowCount)
          diffs.push(`${id}.cardRows:${d.cardRowCount}vs${b.cardRowCount}`);
        for (let i = 0; i < d.cards.length; i++) {
          const dc = d.cards[i];
          const bc = b.cards[i];
          if (!bc || Math.abs(dc.w - bc.w) > 3 || Math.abs(dc.h - bc.h) > 4)
            diffs.push(`${id}.card${i}:${dc?.w}x${dc?.h}vs${bc?.w}x${bc?.h}`);
        }
        if (
          d.cta &&
          (!b.cta ||
            Math.abs(d.cta.w - b.cta.w) > 3 ||
            Math.abs(d.cta.h - b.cta.h) > 3 ||
            d.cta.bg !== b.cta.bg ||
            d.cta.color !== b.cta.color)
        ) {
          diffs.push(`${id}.cta:${JSON.stringify(d.cta)}vs${JSON.stringify(b.cta)}`);
        }
      }

      await step(
        'Cream Editorial Demo vs Builder đồng nhất toàn trang (canvas 1440, Hero trustPoints 1 hàng 3 cột, Header CTA 40px, Countdown/Gallery/CTA/Pricing không sai lệch)',
        { viewport: 1440, sidebarPx: 72 },
        [
          1440,
          1440,
          1,
          1,
          3,
          '15px',
          '15px',
          '0px/0px/0px/0px',
          'balance',
          'balance',
          '0px',
          true,
          40,
          40,
          [],
          [],
          [],
        ],
        async () => [
          demo.canvasW,
          builder.rawCssCanvasW,
          demo.trustRows,
          builder.trustRows,
          builder.trustItems.length,
          demo.trustItems[0]?.leafFont,
          builder.trustItems[0]?.leafFont,
          builder.trustItems[0]?.wrapPad,
          demo.h1TextWrap,
          builder.h1TextWrap,
          builder.h1WrapBorder,
          demo.heroSubMt === builder.heroSubMt,
          demo.hdrBtnH,
          builder.hdrBtnH,
          diffs,
          demoCtx.errors,
          bldrCtx.errors,
        ],
      );
    },
  );
  }
})()
  .catch((e) => {
    failed = true;
    emit({ type: 'error', status: 'FAILED', actual: e?.stack || String(e) });
  })
  .finally(async () => {
    const errors = [];
    let websiteBaselineUnchanged = false;
    let portClosed = true;
    let containers = 'UNKNOWN';
    try {
      await browser?.close();
      if (server) {
        const port = server.address()?.port;
        await new Promise((r) => server.close(r));
        if (port) {
          try {
            await fetch('http://127.0.0.1:' + port, { signal: AbortSignal.timeout(500) });
            portClosed = false;
          } catch {}
        }
      }
      const ids = execFileSync('docker', ['ps', '-aq', '--filter', 'label=' + label], {
        encoding: 'utf8',
        windowsHide: true,
      })
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      if (ids.length)
        execFileSync('docker', ['rm', '-f', ...ids], { windowsHide: true, stdio: 'pipe' });
      containers = execFileSync('docker', ['ps', '-aq', '--filter', 'label=' + label], {
        encoding: 'utf8',
        windowsHide: true,
      }).trim();
      assert.equal(path.dirname(buildDir), outDir);
      if (fs.existsSync(buildDir)) fs.rmSync(buildDir, { recursive: true, force: true });
      websiteBaselineUnchanged = JSON.stringify(readWebsiteBaseline()) === JSON.stringify(websiteBaseline);
    } catch (e) {
      errors.push(e.message);
    }
    const actual = {
      browserClosed: !browser || !browser.isConnected(),
      portClosed,
      containers,
      buildDirectory: fs.existsSync(buildDir),
      websiteWrites: false,
      websiteBaselineUnchanged,
      errors,
    };
    const clean =
      actual.browserClosed && portClosed && !containers && !actual.buildDirectory && websiteBaselineUnchanged && !errors.length;
    emit({
      type: 'cleanup',
      status: clean ? 'PASS' : 'FAILED',
      expected: {
        browserClosed: true,
        portClosed: true,
        containers: '',
        buildDirectory: false,
        websiteWrites: false,
        websiteBaselineUnchanged: true,
        errors: [],
      },
      actual,
    });
    process.exitCode = failed || !clean ? 1 : 0;
  });
