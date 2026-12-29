const fs = require('node:fs');
const { createRequire } = require('node:module');

const deps = createRequire('/app/packages/database/package.json');
const esbuild = createRequire(deps.resolve('tsx'))('esbuild');
const web = createRequire('/app/apps/web/package.json');
const query = createRequire(web.resolve('@tanstack/react-query'));

(async () => {
  fs.writeFileSync(
    '/output/node-shim.ts',
    [
      'export default {};',
      'export const createHash = () => ({ update: () => ({ digest: () => "" }) });',
      'export const createHmac = createHash;',
      'export const timingSafeEqual = () => false;',
      'export const createVerify = () => ({});',
      'export const createSign = () => ({});',
      'export const generateKeyPairSync = () => ({});',
      'export class SESv2Client {}',
      'export class SendEmailCommand {}',
      'export class CreateConfigurationSetCommand {}',
      'export class CreateConfigurationSetEventDestinationCommand {}',
      'export class GetConfigurationSetCommand {}',
      'export class GetConfigurationSetEventDestinationsCommand {}',
    ].join('\n'),
  );
  fs.writeFileSync(
    '/output/next-dynamic.tsx',
    [
      "import React from 'react';",
      'export default function dynamic(loader: any) {',
      '  return function DynamicWrapper(props: any) {',
      '    const [Comp, setComp] = React.useState<any>(null);',
      '    React.useEffect(() => {',
      '      let alive = true;',
      '      Promise.resolve(loader()).then((m: any) => {',
      '        const resolved = typeof m === "function" ? m : (m?.default || (m && typeof m === "object" ? Object.values(m)[0] : null));',
      '        if (alive && resolved) setComp(() => resolved);',
      '      });',
      '      return () => { alive = false; };',
      '    }, []);',
      '    return Comp ? React.createElement(Comp, props) : null;',
      '  };',
      '}',
    ].join('\n'),
  );

  fs.writeFileSync(
    '/output/next-nav.ts',
    [
      'export function useRouter() { return { push() {}, replace() {}, prefetch() {}, back() {} }; }',
      'export function usePathname() { return "/p/qa-landing-page"; }',
      'export function useSearchParams() { return new URLSearchParams(); }',
    ].join('\n'),
  );
  fs.writeFileSync(
    '/output/next-link.tsx',
    [
      "import React from 'react';",
      'export default function Link({ href, children, ...rest }: any) {',
      '  return React.createElement("a", { href: typeof href === "string" ? href : "#", ...rest }, children);',
      '}',
    ].join('\n'),
  );

  fs.writeFileSync(
    '/output/entry.tsx',
    `
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PublicLandingPageClient } from '/workspace/apps/web/src/components/landing-pages/public-landing-page-client';
import { LandingPageRenderer } from '/workspace/apps/web/src/components/landing-pages/landing-page-renderer';
import { LandingPageBuilder } from '/workspace/apps/web/src/components/landing-pages/landing-page-builder';
import { LandingPagePublishDialog } from '/workspace/apps/web/src/components/landing-pages/landing-page-publish-dialog';
import { LandingPageTemplateContentDialog } from '/workspace/apps/web/src/components/landing-pages/landing-page-template-content-dialog';
import { applyTemplateContent, cloneLandingPageSpecWithNewIds } from '@marketingspa/shared';
import { getSectionLibraryTemplate } from '/workspace/apps/web/src/components/landing-pages/landing-page-section-library-catalog';
import { buildSectionLibraryPreviewSpec } from '/workspace/apps/web/src/components/landing-pages/landing-page-section-library-preview';
import { beginSidebarPresetDrag } from '/workspace/apps/web/src/components/landing-pages/landing-page-sidebar-dnd';

(window as any).__lpEqualColumnsFixture = buildSectionLibraryPreviewSpec(getSectionLibraryTemplate('imgc-04')!);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 60000 } },
});

const BASE_SPEC: any = {
  version: 1,
  theme: 'MODERN',
  themeTokens: { primary: '#2563eb', background: '#ffffff', text: '#0f172a' },
  seo: { title: 'QA Landing Page', metaDescription: 'Mô tả QA', canonical: null, ogImage: null, robotsIndex: true },
  blocks: [
    { id: 'p0_hero', type: 'Hero', enabled: true, spacing: 'lg', headline: 'Liệu trình Chăm sóc Da QA', subheadline: 'Phụ đề QA Landing', ctaLabel: 'Đăng ký ngay', ctaUrl: '#lead-form', imageUrl: null },
    {
      id: 'p0_form', type: 'LeadForm', enabled: true, spacing: 'md', headline: 'Đăng ký tư vấn', submitLabel: 'Gửi thông tin', successMessage: 'Cảm ơn bạn đã đăng ký!',
      fields: [
        { id: 'f1', name: 'name', label: 'Họ tên', fieldType: 'text', required: true, placeholder: 'Nguyễn Văn A' },
        { id: 'f2', name: 'phone', label: 'Số điện thoại', fieldType: 'tel', required: true, placeholder: '0901234567' },
      ],
    },
    {
      id: 'p0_pricing', type: 'Pricing', enabled: true, spacing: 'md', headline: 'Bảng giá',
      plans: [{ id: 'pl1', name: 'Cơ bản', price: '990.000đ', period: '/lần', features: ['Bước 1'] }],
    },
  ],
  meta: { clientRevision: 1 },
};

const CREAM_CARD_BOX = {
  border: { color: '#d7dfde', style: 'solid', width: 1 },
  radius: { bl: 16, br: 16, tl: 16, tr: 16, linked: true },
  padding: { b: 24, l: 24, r: 24, t: 24, linked: true },
  borderOn: true,
  radiusOn: true,
  paddingOn: true,
  background: '#ffffff',
  backgroundOn: true,
};

const CREAM_DEMO_SPEC: any = {
  version: 1,
  theme: 'BOLD',
  themeTokens: { primary: '#123a42', secondary: '#262c2c', background: '#f7f5f0', surface: '#ffffff', text: '#262c2c', muted: '#4f616c', border: '#d7dfde' },
  seo: { title: 'Agency Cream Editorial', metaDescription: 'Demo', canonical: null, ogImage: null, robotsIndex: true },
  blocks: [
    {
      id: 'refine_audience',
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
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem;',
        lpItemBoxes: {
          refine_audience_1: CREAM_CARD_BOX,
          refine_audience_2: CREAM_CARD_BOX,
          refine_audience_3: CREAM_CARD_BOX,
        },
      },
      items: [
        { id: 'refine_audience_1', icon: null, title: 'Chuẩn bị ra mắt', description: 'Tập trung vào thông điệp, tài sản cần có và kênh tiếp cận đầu tiên.' },
        { id: 'refine_audience_2', icon: null, title: 'Đang phát triển chiến dịch', description: 'Làm rõ phần đang vướng trước khi tăng khối lượng nội dung hoặc ngân sách.' },
        { id: 'refine_audience_3', icon: null, title: 'Cần một đối tác dài hạn', description: 'Thống nhất vai trò, nhịp duyệt và cách báo cáo để hai đội ngũ phối hợp.' },
      ],
    },
    {
      id: 'benefits_1_agency_cream_editorial',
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
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem;',
        lpItemBoxes: {
          benefits_1_agency_cream_editorial_item_1: CREAM_CARD_BOX,
          benefits_1_agency_cream_editorial_item_2: CREAM_CARD_BOX,
          benefits_1_agency_cream_editorial_item_3: CREAM_CARD_BOX,
        },
      },
      items: [
        { id: 'benefits_1_agency_cream_editorial_item_1', icon: 'lightbulb', title: 'Một hướng đi thống nhất', description: 'Thông điệp, hình ảnh và điểm chạm được kết nối thay vì triển khai rời rạc.' },
        { id: 'benefits_1_agency_cream_editorial_item_2', icon: 'target', title: 'Phạm vi dễ theo dõi', description: 'Thống nhất đầu việc, mốc duyệt và người phụ trách ngay khi bắt đầu.' },
        { id: 'benefits_1_agency_cream_editorial_item_3', icon: 'chart', title: 'Tài sản thuộc về bạn', description: 'Quyền sử dụng và các file cần bàn giao được ghi rõ trong đề xuất hợp tác.' },
      ],
    },
    {
      id: 'refine_details',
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
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem;',
        lpItemBoxes: {
          refine_details_1: CREAM_CARD_BOX,
          refine_details_2: CREAM_CARD_BOX,
          refine_details_3: CREAM_CARD_BOX,
        },
      },
      items: [
        {
          id: 'refine_details_1',
          icon: null,
          title: 'Bản yêu cầu có trọng tâm',
          imageUrl: '/qa-thumb.svg',
          description: 'Chốt đối tượng, mục tiêu và giới hạn dự án trước khi phát triển ý tưởng.',
        },
        {
          id: 'refine_details_2',
          icon: null,
          title: 'Duyệt theo từng cột mốc',
          imageUrl: '/qa-thumb.svg',
          description: 'Xem thông điệp và hướng thiết kế trước, rồi mới hoàn thiện các định dạng.',
        },
        {
          id: 'refine_details_3',
          icon: null,
          title: 'Bàn giao có hệ thống',
          imageUrl: '/qa-thumb.svg',
          description: 'Xác định file nguồn, quyền sử dụng, hướng dẫn và đầu mối hỗ trợ trong phạm vi hợp tác.',
        },
      ],
    },
  ],
  meta: {
    category: 'agency',
    goldStandard: 'cream-editorial',
    designFamily: 'editorial',
    catalogVersion: 'gallery-v22-commercial-content',
    inlineTextStyles: {
      'refine_audience::headline': { color: '#262c2c', fontWeight: 800 },
      'benefits_1_agency_cream_editorial::headline': { color: '#262c2c', fontWeight: 800 },
    },
  },
};

(window as any).__lpTestClone = cloneLandingPageSpecWithNewIds;
(window as any).__lpCreamDemoSpec = CREAM_DEMO_SPEC;

const CREAM_PARITY_SPEC: any = {
  version: 1,
  theme: 'BOLD',
  themeTokens: {
    text: '#262c2c',
    muted: '#4f616c',
    accent: '#83d1c4',
    border: '#d7dfde',
    button: '#123a42',
    canvas: '#f7f5f0',
    radius: '12px',
    shadow: '0 10px 30px rgba(30,35,25,.06)',
    density: 'comfortable',
    primary: '#123a42',
    surface: '#ffffff',
    gradient: 'linear-gradient(120deg, #f7f5f0 0%, #edf1ef 100%)',
    radiusLg: '22px',
    radiusMd: '14px',
    radiusSm: '8px',
    shadowLg: '0 24px 56px rgba(20,40,44,0.1)',
    shadowMd: '0 12px 28px rgba(20,40,44,0.08)',
    shadowSm: '0 4px 14px rgba(10,30,40,0.06)',
    iconColor: '#123a42',
    secondary: '#262c2c',
    textMuted: '#4f616c',
    textWidth: '50rem',
    background: '#f7f5f0',
    fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
    fontSizeLg: '1.125rem',
    fontSizeMd: '1rem',
    fontSizeSm: '0.9rem',
    fontSizeXl: '1.5rem',
    radiusPill: '999px',
    surfaceAlt: '#edf1ef',
    buttonStyle: 'solid',
    fontSize2xl: '2rem',
    iconSurface: '#eaf1ec',
    imageAspect: '16 / 10',
    imageRadius: '10px',
    buttonRadius: '10px',
    fontSizeHero: 'clamp(2rem, 4.2vw, 3.75rem)',
    containerWidth: '78rem',
    fontWeightBody: 400,
    imageTreatment: 'photo-real',
    lineHeightBody: 1.75,
    sectionSpacing: '4rem',
    fontWeightHeading: 600,
    lineHeightHeading: 1.15,
  },
  seo: { title: 'Agency Cream Editorial Parity', metaDescription: 'Demo', canonical: null, ogImage: null, robotsIndex: true },
  blocks: [
    {
      id: 'header_catalog',
      type: 'Header',
      enabled: true,
      spacing: 'sm',
      variant: 'default',
      headline: 'Studio Sáng tạo',
      subheadline: '',
      ctaLabel: 'Trao đổi dự án',
      ctaUrl: '#lead-form',
      background: '#f7f5f0',
      positionMode: 'flow',
      style: {
        padding: '18px 0',
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem; --lp-shadow-lg: 0 10px 30px rgba(30,35,25,.06); --lp-primary: #123a42; font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-text: #262c2c; --lp-secondary: #262c2c; --lp-muted: #4f616c; color: #262c2c; --lp-button: #123a42; --lp-cta-gradient: linear-gradient(#123a42,#123a42);',
      },
    },
    {
      id: 'hero_1_agency_cream_editorial',
      type: 'Hero',
      enabled: true,
      spacing: 'lg',
      variant: 'split-left',
      headline: 'Một thương hiệu rõ bản sắc, từ ý tưởng đến từng điểm chạm.',
      subheadline: 'Dành cho thương hiệu cần một đối tác từ định hướng đến triển khai. Làm rõ mục tiêu, phạm vi và đầu việc để đội ngũ cùng đi đúng hướng.',
      trustPoints: ['Định vị thương hiệu', 'Hệ thống thông điệp', 'Định hướng hình ảnh'],
      ctaLabel: 'Trao đổi dự án',
      ctaUrl: '#lead-form',
      imageUrl: '/qa-thumb.svg',
      background: 'linear-gradient(120deg, #f7f5f0 0%, #edf1ef 100%)',
      positionMode: 'flow',
      style: {
        padding: 'clamp(30px, 5vw, 72px) 0',
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem; --lp-shadow-lg: 0 10px 30px rgba(30,35,25,.06); padding-top: clamp(24px, 3vw, 48px); background: #f7f5f0; font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-text: #262c2c; --lp-secondary: #262c2c; --lp-muted: #4f616c; color: #262c2c; --lp-button: #123a42; --lp-cta-gradient: linear-gradient(#123a42,#123a42);',
        elementCustomCss: {
          headline: 'max-width: 22ch; text-wrap: balance; color: #262c2c; font-family: "Be Vietnam Pro", system-ui, sans-serif;',
          subheadline: 'max-width: 38rem; text-wrap: pretty; color: #4f616c; font-family: "Be Vietnam Pro", system-ui, sans-serif;',
        },
      },
    },
    {
      id: 'campaign-countdown',
      type: 'Countdown',
      enabled: true,
      spacing: 'md',
      variant: 'inline',
      headline: 'Đồng hồ đếm ngược',
      subheadline: 'Mốc demo 00:00 ngày 01/01/2027 · Giờ Việt Nam',
      endsAt: '2027-01-01T00:00:00+07:00',
      timezone: 'Asia/Ho_Chi_Minh',
      styleVariant: 'boxes',
      showDays: true,
      showHours: true,
      showMinutes: true,
      showSeconds: true,
      background: 'transparent',
      positionMode: 'flow',
      style: {
        className: 'lp-countdown-amethyst-flip',
        customCss: 'font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-radius: 10px; --lp-text: #262C2C; --lp-secondary: #262C2C; --lp-muted: #4F616C; --lp-countdown-panel: #f7f5f0; --lp-countdown-accent: #123A42; --lp-countdown-muted: #4F616C; --lp-countdown-border: #8E9FA0; --lp-surface: #F7F8F8; --lp-countdown-tile: #FDFCFB; --lp-countdown-number: #123A42;',
      },
    },
    CREAM_DEMO_SPEC.blocks[0],
    {
      id: 'gallery_1',
      type: 'Gallery',
      enabled: true,
      spacing: 'md',
      variant: 'editorial-mosaic',
      headline: 'Không gian làm việc & cách phối hợp',
      subheadline: 'Hình ảnh minh họa môi trường sáng tạo, không phải dự án hay khách hàng đã được xác thực.',
      background: '#edf1ef',
      positionMode: 'flow',
      items: [
        { id: 'gallery_1_visual_1', icon: null, title: 'Thảo luận định hướng sáng tạo', imageUrl: '/qa-thumb.svg', description: 'Ảnh minh họa cho chiến lược thương hiệu.' },
        { id: 'gallery_1_visual_2', icon: null, title: 'Đội ngũ phối hợp triển khai', imageUrl: '/qa-thumb.svg', description: 'Ảnh minh họa cho chiến lược thương hiệu.' },
        { id: 'gallery_1_visual_3', icon: null, title: 'Rà soát và hoàn thiện đầu ra', imageUrl: '/qa-thumb.svg', description: 'Ảnh minh họa cho chiến lược thương hiệu.' },
      ],
      style: {
        padding: 'clamp(40px, 5.5vw, 80px) 0',
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem; --lp-cta-gradient: linear-gradient(115deg, #123a42, #123a42); --lp-shadow-lg: 0 10px 30px rgba(30,35,25,.06); font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-text: #262c2c; --lp-secondary: #262c2c; --lp-muted: #4f616c; color: #262c2c;',
      },
    },
    {
      id: 'refine_midpoint',
      type: 'CTA',
      enabled: true,
      spacing: 'lg',
      variant: 'banner',
      headline: 'Cùng chọn cách bắt đầu chiến lược thương hiệu.',
      subheadline: 'Chia sẻ bài toán thương hiệu. Đội ngũ sẽ trao đổi về phương án, phạm vi và cách hợp tác phù hợp.',
      ctaLabel: 'Trao đổi dự án',
      ctaUrl: '#lead-form',
      background: '#f7f5f0',
      positionMode: 'flow',
      style: {
        padding: 'clamp(40px, 5.5vw, 80px) 0',
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem; --lp-shadow-lg: 0 10px 30px rgba(30,35,25,.06); --lp-primary: #123a42; max-width: 84rem; margin-inline: auto; padding-inline: clamp(16px, 3vw, 36px); font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-text: #262c2c; --lp-secondary: #262c2c; --lp-muted: #4f616c; color: #262c2c; --lp-cta-band-bg: #123a42; --lp-cta-gradient: linear-gradient(#FFFFFF,#FFFFFF);',
      },
    },
    {
      id: 'pricing_1_agency_cream_editorial',
      type: 'Pricing',
      enabled: true,
      spacing: 'md',
      variant: 'cards',
      headline: 'Chọn phạm vi phù hợp',
      subheadline: 'Nội dung mẫu để tham khảo. Phạm vi, giá và điều kiện thực tế cần được xác nhận trước khi đăng ký.',
      background: '#f7f5f0',
      positionMode: 'flow',
      plans: [
        { id: 'plan_1', name: 'Khởi đầu phù hợp', price: 'Nhận báo giá', period: '', ctaLabel: 'Trao đổi dự án', features: ['Định vị thương hiệu', 'Một hướng đi thống nhất', 'Xác nhận phạm vi trước khi đăng ký'], highlighted: false },
        { id: 'plan_2', name: 'Đồng hành chuyên sâu', price: 'Nhận báo giá', period: '', ctaLabel: 'Trao đổi dự án', features: ['Hệ thống thông điệp', 'Phạm vi dễ theo dõi', 'Xác nhận phạm vi trước khi đăng ký'], highlighted: false },
        { id: 'plan_3', name: 'Theo nhu cầu riêng', price: 'Nhận báo giá', period: '', ctaLabel: 'Trao đổi dự án', features: ['Định hướng hình ảnh', 'Tài sản thuộc về bạn', 'Xác nhận phạm vi trước khi đăng ký'], highlighted: false },
      ],
      style: {
        padding: 'clamp(40px, 5.5vw, 80px) 0',
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem; --lp-cta-gradient: linear-gradient(115deg, #123a42, #123a42); --lp-shadow-lg: 0 10px 30px rgba(30,35,25,.06); --lp-primary: #123a42; font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-text: #262c2c; --lp-secondary: #262c2c; --lp-muted: #4f616c; color: #262c2c;',
      },
    },
    {
      id: 'cta_1_agency_cream_editorial',
      type: 'CTA',
      enabled: true,
      spacing: 'lg',
      variant: 'minimal',
      headline: 'Bắt đầu với chiến lược thương hiệu.',
      subheadline: 'Chia sẻ bài toán thương hiệu. Đội ngũ sẽ trao đổi về phương án, phạm vi và cách hợp tác phù hợp.',
      ctaLabel: 'Trao đổi dự án',
      ctaUrl: '#lead-form',
      background: '#f7f5f0',
      positionMode: 'flow',
      style: {
        padding: 'clamp(40px, 5.5vw, 80px) 0',
        customCss: '--lp-container: 78rem; --lp-grid-gap: 28px; --lp-text-width: 50rem; --lp-shadow-lg: 0 10px 30px rgba(30,35,25,.06); --lp-primary: #123a42; max-width: 84rem; margin-inline: auto; padding-inline: clamp(16px, 3vw, 36px); font-family: "Be Vietnam Pro", system-ui, sans-serif; --lp-heading-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-body-font: "Be Vietnam Pro", system-ui, sans-serif; --lp-text: #262c2c; --lp-secondary: #262c2c; --lp-muted: #4f616c; color: #262c2c; --lp-cta-gradient: linear-gradient(#FFFFFF,#FFFFFF);',
      },
    },
  ],
  meta: {
    layout: 'classic',
    category: 'agency',
    goldStandard: 'cream-editorial',
    designFamily: 'editorial',
    catalogVersion: 'gallery-v22-commercial-content',
    conversionGoal: 'contact',
    rendererVersion: undefined,
    inlineTextStyles: {
      'hero_1_agency_cream_editorial::headline': { color: '#262c2c', fontWeight: 800, lineHeight: 1.15 },
      'hero_1_agency_cream_editorial::subheadline': { color: '#4f616c', lineHeight: 1.75 },
      'hero_1_agency_cream_editorial::ctaLabel': { color: '#FFFFFF', fontWeight: 700 },
      'refine_midpoint::ctaLabel': { color: '#211827', fontWeight: 700 },
      'refine_midpoint::headline': { color: '#FFFFFF', fontWeight: 700 },
      'refine_midpoint::subheadline': { color: '#FFFFFF' },
      'cta_1_agency_cream_editorial::ctaLabel': { color: '#211827', fontWeight: 700 },
    },
  },
};
(window as any).__lpCreamParitySpec = CREAM_PARITY_SPEC;

function App() {
  const [view, setView] = useState<'public' | 'preview' | 'dual-responsive' | 'builder' | 'builder-reg' | 'builder-standalone' | 'demo-cream' | 'builder-cream' | 'demo-cream-parity' | 'builder-cream-parity' | 'publish' | 'ai'>('public');
  const [spec, setSpec] = useState<any>(BASE_SPEC);
  const [pubResult, setPubResult] = useState<string>('');
  const [applyResult, setApplyResult] = useState<string>('');

  const initial: any = {
    id: 'qa-page-1',
    slug: 'qa-landing-page',
    name: 'QA Landing Page',
    spec,
    seo: spec.seo,
    formVersions: { p0_form: 'a'.repeat(64) },
    chatbotConfig: {
      enabled: true,
      displayName: 'Trợ lý QA',
      greeting: 'Xin chào! Tôi có thể giúp gì?',
      primaryColor: '#2563eb',
      accentColor: '#1d4ed8',
      position: 'bottom-right',
      enableHandoff: true,
      pageId: 'qa-page-1',
      slug: 'qa-landing-page',
    },
    ...((window as any).__lpPublicPayload || {}),
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div>
        <div className="flex gap-2 border-b bg-slate-100 p-2" data-qa-nav>
          <button type="button" onClick={() => setView('public')}>View Public</button>
          <button type="button" onClick={() => setView('preview')}>View Draft Preview</button>
          <button type="button" onClick={() => setView('dual-responsive')}>View Dual Responsive</button>
          <button type="button" onClick={() => setView('builder')}>View Builder</button>
          <button type="button" onClick={() => setView('builder-reg')}>View Builder RegPair</button>
          <button type="button" onClick={() => setView('builder-standalone')}>View Builder Standalone</button>
          <button type="button" onClick={() => setView('demo-cream')}>View Demo Cream</button>
          <button type="button" onClick={() => setView('builder-cream')}>View Builder Cream</button>
          <button type="button" onClick={() => setView('demo-cream-parity')}>View Demo Cream Parity</button>
          <button type="button" onClick={() => setView('builder-cream-parity')}>View Builder Cream Parity</button>
          <button type="button" onClick={() => setView('publish')}>View Publish</button>
          <button type="button" onClick={() => setView('ai')}>View Template AI</button>
          {view === 'builder-cream-parity' && (window as any).__lpEqualColumnsTesting && <button type="button" draggable data-qa-column-drag="1" onDragStart={e => beginSidebarPresetDrag(e, {kind:'media',url:'/qa-thumb.svg',name:'equal-column-image.png'}, 'Hình ảnh')}>Drag column image</button>}
          {pubResult && <span data-qa-pub-result>{pubResult}</span>}
          {applyResult && <span data-qa-apply-result>{applyResult}</span>}
        </div>
        {view === 'public' && <PublicLandingPageClient initial={initial} />}
        {view === 'preview' && <PublicLandingPageClient initial={{...initial, isPreview: true}} />}
        {view === 'dual-responsive' && <>
          <div data-qa-dual-desktop><LandingPageRenderer spec={initial.spec} viewport="desktop" mode="preview" /></div>
          <div data-qa-dual-tablet><LandingPageRenderer spec={initial.spec} viewport="tablet" mode="preview" /></div>
        </>}
        {view === 'builder' && (
          <div className="h-[calc(100vh-44px)] w-full overflow-hidden">
            <LandingPageBuilder pageId="qa-page-1" />
          </div>
        )}
        {view === 'builder-reg' && (
          <div className="h-[calc(100vh-44px)] w-full overflow-hidden">
            <LandingPageBuilder pageId="qa-page-reg" />
          </div>
        )}
        {view === 'builder-standalone' && (
          <div className="h-[calc(100vh-44px)] w-full overflow-hidden">
            <LandingPageBuilder pageId="qa-page-standalone" />
          </div>
        )}
        {view === 'demo-cream' && (
          <div data-qa-cream-demo="1" className="min-h-screen w-full bg-white">
            <LandingPageRenderer spec={CREAM_DEMO_SPEC} categoryHint="agency" viewport="desktop" mode="preview" />
          </div>
        )}
        {view === 'builder-cream' && (
          <div className="h-[calc(100vh-44px)] w-full overflow-hidden">
            <LandingPageBuilder pageId="qa-page-cream" />
          </div>
        )}
        {view === 'demo-cream-parity' && (
          <div data-qa-cream-parity-demo="1" className="min-h-screen w-full bg-white">
            <LandingPageRenderer spec={CREAM_PARITY_SPEC} categoryHint="agency" viewport="desktop" mode="preview" />
          </div>
        )}
        {view === 'builder-cream-parity' && (
          <div className="flex h-[calc(100vh-44px)] w-full overflow-hidden">
            <div className="w-[72px] shrink-0" data-qa-fake-sidebar="1" />
            <div className="min-w-0 flex-1 overflow-hidden">
              <LandingPageBuilder pageId="qa-page-cream-parity" />
            </div>
          </div>
        )}
        {view === 'publish' && (
          <LandingPagePublishDialog
            open={true}
            pageId="qa-page-1"
            publishing={false}
            onOpenChange={() => setView('public')}
            onPublish={async (sel) => { setPubResult(JSON.stringify(sel)); }}
          />
        )}
        {view === 'ai' && (
          <LandingPageTemplateContentDialog
            pageId="qa-page-1"
            currentSpec={spec}
            onClose={() => setView('public')}
            onApply={(snapshot, proposals, selected, images, confirmed) => {
              const res = applyTemplateContent(spec, snapshot, proposals, selected, images, confirmed);
              setSpec(res.spec);
              setApplyResult(JSON.stringify({ applied: res.applied, conflicts: res.conflicts }));
              return { applied: res.applied, conflicts: res.conflicts };
            }}
          />
        )}
      </div>
    </QueryClientProvider>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
    `,
  );

  await esbuild.build({
    entryPoints: ['/output/entry.tsx'],
    outfile: '/output/ui.js',
    bundle: true,
    platform: 'browser',
    jsx: 'automatic',
    external: ['/landing-page-assets/*', '*.ttf', '*.woff2', '*.woff'],
    alias: {
      '@': '/workspace/apps/web/src',
      '@marketingspa/shared': '/workspace/packages/shared/src/index.ts',
      'next/dynamic': '/output/next-dynamic.tsx',
      'next/navigation': '/output/next-nav.ts',
      'next/link': '/output/next-link.tsx',
      crypto: '/output/node-shim.ts',
      '@aws-sdk/client-sesv2': '/output/node-shim.ts',
      nodemailer: '/output/node-shim.ts',
    },
    nodePaths: ['/app/apps/web/node_modules', '/app/node_modules'],
    define: {
      'process.env': '{}',
      'process.env.NODE_ENV': '"production"',
      'process.env.NEXT_PUBLIC_API_URL': '""',
    },
    plugins: [
      {
        name: 'single-ui-runtime',
        setup(b) {
          b.onResolve(
            { filter: /^(react|react-dom)(\/.*)?$|^@tanstack\/(react-query|query-core)(\/.*)?$/ },
            (a) => ({
              path: a.path.startsWith('@tanstack/query-core')
                ? query.resolve(a.path)
                : web.resolve(a.path),
            }),
          );
        },
      },
    ],
    logLevel: 'error',
  });

  const componentCss = fs.existsSync('/output/ui.css')
    ? fs.readFileSync('/output/ui.css', 'utf8')
    : '';
  const postcss = web('postcss');
  const tailwind = web('tailwindcss');
  const ts = require('/app/node_modules/typescript');
  const cfgMod = { exports: {} };
  new Function(
    'require',
    'module',
    'exports',
    ts.transpileModule(fs.readFileSync('/workspace/apps/web/tailwind.config.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    }).outputText,
  )(web, cfgMod, cfgMod.exports);

  const config = cfgMod.exports.default;
  config.content = [
    '/workspace/apps/web/src/components/landing-pages/*.tsx',
    '/workspace/apps/web/src/components/ui/*.tsx',
  ];
  const input =
    '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' +
    fs
      .readFileSync('/workspace/apps/web/src/app/globals.css', 'utf8')
      .replace(/^@import[^\n]*\n/gm, '');
  const css = await postcss([tailwind(config)]).process(input, { from: undefined });
  fs.writeFileSync('/output/ui.css', css.css + '\n' + componentCss);

  console.log(
    JSON.stringify({
      source: 'LP Public + Publish + Template AI UI',
      bundleBytes: fs.statSync('/output/ui.js').size,
    }),
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
