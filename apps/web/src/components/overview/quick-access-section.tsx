'use client';

import Link from 'next/link';
import { useState, type PointerEvent } from 'react';
import {
  ArrowUpRight,
  Bot,
  WalletCards,
  UsersRound,
  Filter,
  Mail,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  PanelsTopLeft,
  Search,
  Link2,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/i18n/i18n-provider';
import { buildContentAutoPostHref } from '@/lib/content-auto-post-routes';
import styles from './overview.module.css';

type QuickAccessItem = {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  href: string;
  icon: LucideIcon;
  tone: 'amber' | 'violet' | 'blue' | 'mint' | 'rose';
  badge?: 'priority' | 'extra';
  keywords: string;
};

const QUICK_ACCESS_ITEMS: QuickAccessItem[] = [
  {
    id: 'autopilot',
    title: 'Marketing Autopilot',
    titleEn: 'Marketing Autopilot',
    description: 'Lên ý tưởng, mục tiêu và kế hoạch marketing.',
    descriptionEn: 'Plan your marketing goals, ideas and budget.',
    href: '/marketing-autopilot',
    icon: Bot,
    tone: 'amber',
    badge: 'priority',
    keywords: 'kế hoạch chiến lược ngân sách planning strategy budget',
  },
  {
    id: 'content',
    title: 'Content AI',
    titleEn: 'Content AI',
    description: 'Viết nội dung quảng cáo và thương hiệu bằng AI.',
    descriptionEn: 'Write advertising and brand content with AI.',
    href: buildContentAutoPostHref('create', { section: 'ad' }),
    icon: Sparkles,
    tone: 'violet',
    badge: 'priority',
    keywords: 'viết bài nội dung thương hiệu video writing brand',
  },
  {
    id: 'channels',
    title: 'Kết nối Fanpage',
    titleEn: 'Connect Fanpage',
    description: 'Kết nối và quản lý các kênh Fanpage.',
    descriptionEn: 'Connect and manage your Fanpage channels.',
    href: buildContentAutoPostHref('channels'),
    icon: Link2,
    tone: 'blue',
    keywords: 'kết nối fanpage facebook kênh channels connect',
  },
  {
    id: 'landing',
    title: 'Landing Page',
    titleEn: 'Landing Pages',
    description: 'Tạo trang bán hàng từ mẫu có sẵn.',
    descriptionEn: 'Build a landing page from ready-made templates.',
    href: '/landing-pages/templates',
    icon: PanelsTopLeft,
    tone: 'mint',
    keywords: 'trang đích trang bán hàng tên miền mẫu template domain',
  },
  {
    id: 'ads',
    title: 'Quảng cáo',
    titleEn: 'Advertising',
    description: 'Theo dõi chiến dịch, chi phí và hiệu quả.',
    descriptionEn: 'Track campaigns, costs and advertising results.',
    href: '/ads',
    icon: Megaphone,
    tone: 'amber',
    keywords: 'ads quảng cáo roas attribution campaigns',
  },
  {
    id: 'funnel',
    title: 'Phễu Marketing',
    titleEn: 'Marketing Funnels',
    description: 'Thiết kế hành trình từ tiếp cận đến chuyển đổi.',
    descriptionEn: 'Build the journey from first contact to conversion.',
    href: '/funnel',
    icon: Filter,
    tone: 'blue',
    keywords: 'funnel phễu chuyển đổi conversion',
  },
  {
    id: 'crm',
    title: 'CRM & Khách hàng',
    titleEn: 'CRM & Customers',
    description: 'Quản lý khách tiềm năng và tiến trình chăm sóc.',
    descriptionEn: 'Manage leads and follow up with your customers.',
    href: '/leads',
    icon: Users,
    tone: 'rose',
    keywords: 'lead leads crm khách hàng pipeline customers',
  },
  {
    id: 'chatbot',
    title: 'Chatbot CSKH',
    titleEn: 'Customer Care Chatbot',
    description: 'Trả lời tự động, tiếp nối hội thoại với khách.',
    descriptionEn: 'Automate replies and continue customer conversations.',
    href: '/chatbot-cskh',
    icon: MessagesSquare,
    tone: 'mint',
    badge: 'priority',
    keywords: 'chăm sóc khách hàng chatbot ai hộp thư inbox support',
  },
  {
    id: 'email',
    title: 'Email Marketing',
    titleEn: 'Email Marketing',
    description: 'Gửi email theo chiến dịch và tệp khách hàng.',
    descriptionEn: 'Send email campaigns to your customer audiences.',
    href: '/email-marketing',
    icon: Mail,
    tone: 'blue',
    keywords: 'email marketing chiến dịch thư mẫu campaign templates',
  },
  {
    id: 'bulk',
    title: 'Gửi tin hàng loạt',
    titleEn: 'Bulk Messaging',
    description: 'Chăm sóc theo tệp, chuẩn bị và lên lịch gửi.',
    descriptionEn: 'Prepare and schedule messages for your audiences.',
    href: '/automation?tab=campaigns',
    icon: MessageCircle,
    tone: 'violet',
    keywords: 'zalo messenger nhắn tin chiến dịch hàng loạt messaging',
  },
  {
    id: 'finance',
    title: 'Tài chính & Billing',
    titleEn: 'Finance & Billing',
    description: 'Quản lý tài chính, gói đăng ký và thanh toán.',
    descriptionEn: 'Manage finances, subscriptions and billing.',
    href: '/finance-billing',
    icon: WalletCards,
    tone: 'mint',
    badge: 'extra',
    keywords: 'tài chính billing thanh toán gói đăng ký finance subscriptions payments',
  },
  {
    id: 'hrm',
    title: 'Quản lý nhân sự',
    titleEn: 'Human Resources',
    description: 'Quản lý nhân viên, ca làm việc và chấm công.',
    descriptionEn: 'Manage employees, shifts and attendance.',
    href: '/hrm',
    icon: UsersRound,
    tone: 'amber',
    badge: 'extra',
    keywords: 'quản lý nhân sự nhân viên ca làm việc chấm công hrm employees shifts attendance',
  },
];

const COPY = {
  vi: {
    eyebrow: 'Không gian làm việc',
    title: 'Tổng quan',
    subtitle: 'Công cụ đúng lúc. Công việc nhẹ hơn.',
    search: 'Tìm tính năng…',
    searchLabel: 'Tìm trong 12 tính năng nổi bật',
    clear: 'Xóa từ khóa',
    features: 'Tính năng nổi bật',
    note: '10 chủ lực + 2 bổ sung',
    priority: 'ƯU TIÊN',
    extra: 'BỔ SUNG',
    open: 'Mở công cụ',
    empty: 'Chưa có kết quả phù hợp. Thử “nội dung”, “khách hàng” hoặc “nhân sự”.',
    results: 'tính năng phù hợp',
  },
  en: {
    eyebrow: 'Your workspace',
    title: 'Overview',
    subtitle: 'The right tools. Less effort.',
    search: 'Find a feature…',
    searchLabel: 'Search the 12 featured tools',
    clear: 'Clear search',
    features: 'Featured tools',
    note: '10 core + 2 additional',
    priority: 'FEATURED',
    extra: 'ADDITIONAL',
    open: 'Open tool',
    empty: 'No matching tools. Try “content”, “customers” or “employees”.',
    results: 'matching tools',
  },
};

function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function tiltCard(event: PointerEvent<HTMLAnchorElement>) {
  if (
    event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
  const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
  card.style.setProperty('--overview-rx', `${(0.5 - y) * 4}deg`);
  card.style.setProperty('--overview-ry', `${(x - 0.5) * 4}deg`);
  card.style.setProperty('--overview-pointer-x', `${x * 100}%`);
  card.style.setProperty('--overview-pointer-y', `${y * 100}%`);
}

function resetTilt(event: PointerEvent<HTMLAnchorElement>) {
  event.currentTarget.style.removeProperty('--overview-rx');
  event.currentTarget.style.removeProperty('--overview-ry');
  event.currentTarget.style.removeProperty('--overview-pointer-x');
  event.currentTarget.style.removeProperty('--overview-pointer-y');
}

export function OverviewQuickAccessSection() {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const [query, setQuery] = useState('');
  const normalized = normalizeSearch(query.trim());
  const visible = QUICK_ACCESS_ITEMS.filter((item) =>
    normalizeSearch(
      `${item.title} ${item.titleEn} ${item.description} ${item.descriptionEn} ${item.keywords}`,
    ).includes(normalized),
  );

  return (
    <section className={styles.quickAccess} aria-labelledby="overview-title">
      <div className={styles.intro}>
        <div>
          <p className={styles.eyebrow}>
            <span aria-hidden className={styles.dot} />
            {copy.eyebrow}
          </p>
          <h1 id="overview-title" className={styles.title}>
            {copy.title}
          </h1>
          <p className={styles.subtitle}>{copy.subtitle}</p>
        </div>
        <div className={styles.search} data-theme-preserve>
          <Search aria-hidden size={18} />
          <input
            type="search"
            aria-label={copy.searchLabel}
            placeholder={copy.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label={copy.clear}>
              <X aria-hidden size={16} />
            </button>
          )}
        </div>
      </div>
      <div>
        <div className={styles.sectionHeading}>
          <div className={styles.headingWithCount}>
            <h2 id="quick-access-heading">{copy.features}</h2>
            <span className={styles.count}>{visible.length}</span>
          </div>
          <span className={styles.sectionNote}>{copy.note}</span>
        </div>
        <div
          className={styles.featureGrid}
          aria-labelledby="quick-access-heading"
          data-overview-feature-grid
        >
          {visible.map((item) => {
            const Icon = item.icon;
            const title = locale === 'en' ? item.titleEn : item.title;
            const description = locale === 'en' ? item.descriptionEn : item.description;
            return (
              <Link
                key={item.id}
                href={item.href}
                prefetch={false}
                className={styles.featureCard}
                data-overview-feature={item.id}
                data-tone={item.tone}
                aria-labelledby={`overview-feature-${item.id}`}
                aria-describedby={`overview-description-${item.id}`}
                onPointerMove={tiltCard}
                onPointerLeave={resetTilt}
                onPointerCancel={resetTilt}
              >
                <span className={styles.cardTop}>
                  <span className={styles.featureIcon}>
                    <Icon aria-hidden />
                  </span>
                  {item.badge && (
                    <span className={styles.featureBadge} data-extra={item.badge === 'extra'}>
                      {copy[item.badge]}
                    </span>
                  )}
                </span>
                <h3 id={`overview-feature-${item.id}`} className={styles.featureTitle}>
                  {title}
                </h3>
                <p id={`overview-description-${item.id}`} className={styles.featureDescription}>
                  {description}
                </p>
                <span className={styles.cardBottom} aria-hidden>
                  <span className={styles.openTool}>
                    {copy.open}
                    <ArrowUpRight size={14} />
                  </span>
                  <span className={styles.featureNumber}>
                    {String(QUICK_ACCESS_ITEMS.indexOf(item) + 1).padStart(2, '0')}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
        {visible.length === 0 && <p className={styles.emptySearch}>{copy.empty}</p>}
        <p className="sr-only" role="status">
          {query && `${visible.length} ${copy.results}`}
        </p>
      </div>
    </section>
  );
}
