import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  GitBranch,
  Inbox,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/brand-logo';
import { LEGAL_ENTITY, MOIT_NOTICE } from '@/config/legal';
import styles from '@/components/home/home.module.css';

export const metadata: Metadata = {
  title: 'Aibeego — Theo sát khách từ lúc hỏi giá đến lúc mua và quay lại',
  description:
    'Nền tảng Aibeego kết nối Fanpage, Zalo OA, Email và CRM giúp theo sát khách hàng từ lúc hỏi giá đến đặt lịch, đơn hàng và chăm sóc quay lại có phê duyệt.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/',
    siteName: 'Aibeego',
    title: 'Aibeego — Theo sát khách từ lúc hỏi giá đến lúc mua và quay lại',
    description:
      'Gom hội thoại Fanpage, Zalo OA, Email về CRM; chuẩn bị nội dung và kế hoạch nháp để đội ngũ kiểm tra, phê duyệt trước khi gửi.',
    images: [{ url: '/brand/logo.png', width: 1024, height: 1024, alt: 'Aibeego' }],
  },
  twitter: {
    card: 'summary',
    title: 'Aibeego — Theo sát khách từ lúc hỏi giá đến lúc mua và quay lại',
    description:
      'Gom hội thoại Fanpage, Zalo OA, Email về CRM; chuẩn bị nội dung và kế hoạch nháp để đội ngũ kiểm tra, phê duyệt trước khi gửi.',
    images: ['/brand/logo.png'],
  },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Aibeego',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  inLanguage: 'vi',
  url: 'https://aibeego.com',
  description:
    'Nền tảng quản trị marketing và chăm sóc khách hàng kết nối Fanpage, Zalo OA, Email, CRM, lịch hẹn và đơn hàng với cơ chế phê duyệt.',
  publisher: {
    '@type': 'Organization',
    name: LEGAL_ENTITY.companyName,
    legalName: LEGAL_ENTITY.companyName,
    alternateName: LEGAL_ENTITY.internationalName,
    taxID: LEGAL_ENTITY.taxId,
    telephone: LEGAL_ENTITY.phone,
    email: LEGAL_ENTITY.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '134/93 Lý Chính Thắng, Phường Xuân Hòa',
      addressLocality: 'Thành phố Hồ Chí Minh',
      addressCountry: 'VN',
    },
  },
};

const PROBLEMS = [
  {
    title: 'Khách hỏi giá xong rồi im lặng',
    detail:
      'Tin nhắn nằm rải rác ở Fanpage và Zalo OA nên đội ngũ dễ bỏ sót người cần nhắc lại, không rõ ai đã trả lời hay chưa.',
    icon: MessageSquareText,
  },
  {
    title: 'Hội thoại tách rời khỏi CRM & đơn hàng',
    detail:
      'Thông tin khách, lịch hẹn và giao dịch nằm ở các công cụ khác nhau, khiến nhân viên tư vấn thiếu ngữ cảnh lịch sử.',
    icon: Layers,
  },
  {
    title: 'Gửi tin hàng loạt dễ sai đối tượng',
    detail:
      'Thiếu bước rà soát quyền kênh, danh sách hủy nhận tin (opt-out) và duyệt nội dung dễ gây phiền khách hoặc lỗi nền tảng.',
    icon: ShieldCheck,
  },
] as const;

const JOURNEY_STEPS = [
  {
    step: '01 · Thu hút',
    title: 'Fanpage, Zalo OA & Email',
    detail:
      'Tiếp nhận tin nhắn Messenger, sự kiện Zalo OA, chiến dịch Email và form Landing Page vào đúng tổ chức.',
  },
  {
    step: '02 · Hồ sơ',
    title: 'Lưu về CRM tập trung',
    detail:
      'Ghi nhận thông tin liên hệ, phân công nhân sự phụ trách và lưu vết lịch sử tương tác theo khách hàng.',
  },
  {
    step: '03 · Chăm sóc',
    title: 'CSKH & Chiến dịch có kiểm soát',
    detail:
      'Chatbot CSKH hỗ trợ gợi ý từ tri thức doanh nghiệp hoặc chuyển nhân viên; chiến dịch gửi kiểm tra điều kiện trước khi phát.',
  },
  {
    step: '04 · Chuyển đổi',
    title: 'Lịch hẹn & Đơn hàng',
    detail:
      'Quản lý lịch hẹn dịch vụ, đơn hàng bán hàng và trạng thái thanh toán ngay trong cùng không gian làm việc.',
  },
  {
    step: '05 · Quay lại',
    title: 'Theo dõi kết quả & chăm lại',
    detail:
      'Đối soát trạng thái gửi/mở/bấm từ webhook nền tảng cùng lịch sử giao dịch để chuẩn bị bước chăm sóc tiếp theo.',
  },
] as const;

const SIMULATED_FLOW = [
  {
    idx: '1',
    title: 'Khách hỏi giá dịch vụ qua Fanpage',
    sub: 'Webhook xác thực chữ ký → lưu hội thoại vào Inbox',
    badge: 'Nhận tin',
    draft: false,
  },
  {
    idx: '2',
    title: 'Gắn hồ sơ CRM & gợi ý phản hồi theo KB',
    sub: 'Chatbot CSKH tra cứu tri thức · chuyển nhân viên khi cần',
    badge: 'CRM + KB',
    draft: false,
  },
  {
    idx: '3',
    title: 'Chuẩn bị tin nhắc lại / Email theo dõi',
    sub: 'AI tạo bản nháp · chờ người phụ trách kiểm tra & duyệt',
    badge: 'Nháp chờ duyệt',
    draft: true,
  },
  {
    idx: '4',
    title: 'Ghi nhận lịch hẹn / đơn hàng & lịch chăm lại',
    sub: 'Cập nhật trạng thái thực tế trong workspace doanh nghiệp',
    badge: 'Theo dõi',
    draft: false,
  },
] as const;

const AI_ASSIST_ITEMS = [
  'Content AI & Content SEO tạo dàn ý, bản nháp bài viết và kịch bản theo tri thức doanh nghiệp.',
  'Chatbot CSKH tra cứu Knowledge Base để đề xuất phản hồi và chuyển trạng thái cần nhân viên khi ngoài phạm vi.',
  'Autopilot & Content Ads Studio tổng hợp gói kế hoạch nháp (mục tiêu, nội dung, lịch dự kiến) để đội ngũ rà soát.',
] as const;

const APPROVAL_GUARD_ITEMS = [
  'Mọi kế hoạch Autopilot ở trạng thái nháp chờ duyệt; tính năng Autopilot tự xuất bản Facebook hay quảng cáo chưa chạy trực tiếp nếu chưa qua luồng hỗ trợ.',
  'Trước mỗi lượt gửi Messenger, Zalo OA hoặc Email, hệ thống kiểm tra trạng thái kết nối, quyền gửi và lựa chọn từ chối nhận tin.',
  'Trạng thái hoàn tất chỉ ghi nhận theo phản hồi/biên nhận thực tế từ nhà cung cấp, tách biệt rõ với bản nháp hay xếp hàng.',
] as const;

const TECHNICAL_EVIDENCE = [
  {
    title: 'Xác thực webhook & chống trùng',
    detail:
      'Kiểm tra chữ ký Meta/Zalo/Brevo/SES theo chế độ fail-closed và khử trùng sự kiện trước khi xử lý.',
    icon: ShieldCheck,
  },
  {
    title: 'Tách biệt theo từng tổ chức',
    detail:
      'Dữ liệu kết nối kênh, khách hàng, tri thức và chiến dịch được phân tách theo organizationId và phân quyền vai trò.',
    icon: UserCheck,
  },
  {
    title: 'Đối soát biên nhận trước khi thử lại',
    detail:
      'Phân biệt lỗi tạm thời, lỗi vĩnh viễn và trường hợp chưa rõ kết quả để hạn chế gửi trùng.',
    icon: GitBranch,
  },
  {
    title: 'Hộp thư & Nhật ký kiểm toán',
    detail:
      'Lưu vết các thao tác kết nối, ngắt kết nối, phê duyệt và lịch sử xử lý ngay trong hệ thống.',
    icon: Inbox,
  },
] as const;

const START_STEPS = [
  {
    title: '1. Tạo tài khoản doanh nghiệp',
    detail:
      'Đăng ký tại /register, xác thực OTP email hoặc đăng nhập Google để khởi tạo không gian làm việc.',
  },
  {
    title: '2. Kết nối kênh & nạp tri thức',
    detail:
      'Liên kết Fanpage, Zalo OA hoặc nhà cung cấp Email (SES/Brevo/SMTP) và tải tài liệu sản phẩm/dịch vụ.',
  },
  {
    title: '3. Duyệt bản nháp & vận hành',
    detail:
      'Kiểm tra luồng Chatbot, Content AI hoặc chiến dịch từ trạng thái nháp trước khi áp dụng cho khách hàng.',
  },
] as const;

export default function HomePage() {
  return (
    <div className={styles.page} data-home-page="1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <a href="#main-content" className={styles.skipLink}>
        Chuyển tới nội dung chính
      </a>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <BrandLogo
            size={36}
            wordmark="Aibeego"
            wordmarkClassName="text-base font-bold tracking-tight text-white md:text-lg"
            priority
          />
          <nav className={styles.nav} aria-label="Điều hướng trang chủ">
            <a href="#van-de" className={styles.navLink}>
              Vấn đề
            </a>
            <a href="#hanh-trinh" className={styles.navLink}>
              Hành trình 5 chặng
            </a>
            <a href="#ai-phe-duyet" className={styles.navLink}>
              AI &amp; Phê duyệt
            </a>
            <a href="#bat-dau" className={styles.navLink}>
              Bắt đầu
            </a>
          </nav>
          <div className={styles.headerActions}>
            <Link href="/login" className={styles.btnGhost}>
              Đăng nhập
            </Link>
            <Link href="/register" className={styles.btnPrimary}>
              Đăng ký dùng thử
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className={styles.hero} aria-labelledby="home-hero-title">
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div>
              <p className={styles.eyebrow}>
                <Sparkles size={14} aria-hidden />
                Aibeego · Kết nối bán hàng &amp; chăm sóc khách hàng
              </p>
              <h1 id="home-hero-title" className={styles.heroTitle}>
                Theo sát khách từ lúc <span className={styles.heroHighlight}>hỏi giá</span> đến lúc{' '}
                <span className={styles.heroHighlight}>mua và quay lại</span>
              </h1>
              <p className={styles.heroDesc}>
                Gom hội thoại Fanpage, Zalo OA và Email về cùng CRM, gắn lịch hẹn và đơn hàng theo
                từng khách hàng. AI hỗ trợ chuẩn bị nội dung và kế hoạch nháp để đội ngũ kiểm tra,
                phê duyệt trước khi gửi.
              </p>
              <div className={styles.heroCtas}>
                <Link href="/register" className={styles.btnPrimary}>
                  Bắt đầu tạo tài khoản
                  <ArrowRight size={17} aria-hidden />
                </Link>
                <a href="#hanh-trinh" className={styles.btnSecondary}>
                  Xem hành trình hoạt động
                </a>
              </div>
              <p className={styles.heroNote}>
                Xác thực tài khoản qua OTP email hoặc Google · Không tự bật chiến dịch khi chưa
                duyệt.
              </p>
            </div>

            <aside className={styles.simBoard} aria-label="Minh họa luồng vận hành mẫu">
              <div className={styles.simHeader}>
                <span className={styles.simBrand}>Aibeego Workspace · Luồng mẫu</span>
                <span className={styles.simBadge}>Mô phỏng minh họa</span>
              </div>
              <div className={styles.simBody}>
                {SIMULATED_FLOW.map((item) => (
                  <div key={item.idx} className={styles.simStep}>
                    <span className={styles.simStepIndex} aria-hidden>
                      {item.idx}
                    </span>
                    <div>
                      <div className={styles.simStepTitle}>{item.title}</div>
                      <div className={styles.simStepSub}>{item.sub}</div>
                    </div>
                    <span className={`${styles.simTag} ${item.draft ? styles.simTagDraft : ''}`}>
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>
              <div className={styles.simFooter}>
                Sơ đồ trên là kịch bản mô phỏng minh họa giao diện; kết quả thực tế phụ thuộc cấu
                hình kênh và dữ liệu doanh nghiệp của bạn.
              </div>
            </aside>
          </div>
        </section>

        <section
          id="van-de"
          className={`${styles.section} ${styles.sectionAlt} ${styles.anchorTarget}`}
        >
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <p className={styles.sectionKicker}>Vấn đề thực tế</p>
              <h2 className={styles.sectionTitle}>
                Mất khách thường không do thiếu quảng cáo, mà do đứt mạch theo sát
              </h2>
              <p className={styles.sectionSubtitle}>
                Khi hộp thư, dữ liệu khách hàng và lịch hẹn nằm rời rạc, đội ngũ khó biết ai vừa hỏi
                giá, ai đang chờ tư vấn và ai đã đến hạn chăm sóc lại.
              </p>
            </div>
            <div className={styles.cardGrid3}>
              {PROBLEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className={styles.card}>
                    <span className={styles.iconChip} aria-hidden>
                      <Icon size={20} />
                    </span>
                    <h3 className={styles.cardTitle}>{item.title}</h3>
                    <p className={styles.cardText}>{item.detail}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="hanh-trinh" className={`${styles.section} ${styles.anchorTarget}`}>
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <p className={styles.sectionKicker}>Hành trình liên thông</p>
              <h2 className={styles.sectionTitle}>
                Fanpage / Zalo / Email → CRM → Chăm sóc → Lịch hẹn / Đơn hàng → Kết quả
              </h2>
              <p className={styles.sectionSubtitle}>
                Các module cốt lõi được liên kết trên một workspace theo từng tổ chức, giúp nhân sự
                nắm trọn ngữ cảnh của mỗi khách hàng.
              </p>
            </div>
            <div className={styles.journeyGrid}>
              {JOURNEY_STEPS.map((item) => (
                <article key={item.step} className={styles.journeyCard}>
                  <span className={styles.journeyNum}>{item.step}</span>
                  <h3 className={styles.cardTitle}>{item.title}</h3>
                  <p className={styles.cardText}>{item.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="ai-phe-duyet"
          className={`${styles.section} ${styles.sectionAlt} ${styles.anchorTarget}`}
        >
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <p className={styles.sectionKicker}>Vai trò AI và phê duyệt</p>
              <h2 className={styles.sectionTitle}>
                AI chuẩn bị nhanh, con người giữ quyền duyệt và phát hành
              </h2>
              <p className={styles.sectionSubtitle}>
                Ranh giới rõ ràng giữa phần gợi ý nháp của AI và phần chỉ thực thi khi đủ điều kiện
                kết nối, quyền hạn cũng như xác nhận từ người phụ trách.
              </p>
            </div>
            <div className={styles.twoCol}>
              <article className={styles.card}>
                <span className={styles.iconChip} aria-hidden>
                  <Sparkles size={20} />
                </span>
                <h3 className={styles.cardTitle}>AI hỗ trợ soạn thảo &amp; gợi ý</h3>
                <ul className={styles.list}>
                  {AI_ASSIST_ITEMS.map((text) => (
                    <li key={text} className={styles.listItem}>
                      <CheckCircle2 size={16} className={styles.listIcon} aria-hidden />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className={styles.card}>
                <span className={styles.iconChip} aria-hidden>
                  <CalendarCheck2 size={20} />
                </span>
                <h3 className={styles.cardTitle}>Kiểm soát phê duyệt &amp; trạng thái thật</h3>
                <ul className={styles.list}>
                  {APPROVAL_GUARD_ITEMS.map((text) => (
                    <li key={text} className={styles.listItem}>
                      <CheckCircle2 size={16} className={styles.listIcon} aria-hidden />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <p className={styles.sectionKicker}>Bằng chứng vận hành kỹ thuật</p>
              <h2 className={styles.sectionTitle}>
                Kiểm soát dữ liệu, chữ ký kênh và tính đúng đắn trước khi mở rộng quy mô
              </h2>
              <p className={styles.sectionSubtitle}>
                Aibeego không đưa số liệu tăng trưởng giả định; dưới đây là các cơ chế bảo vệ đã
                triển khai trong hệ thống.
              </p>
            </div>
            <div className={styles.evidenceGrid}>
              {TECHNICAL_EVIDENCE.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className={styles.card}>
                    <span className={styles.iconChip} aria-hidden>
                      <Icon size={20} />
                    </span>
                    <h3 className={styles.cardTitle}>{item.title}</h3>
                    <p className={styles.cardText}>{item.detail}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="bat-dau"
          className={`${styles.section} ${styles.sectionAlt} ${styles.anchorTarget}`}
        >
          <div className={styles.container}>
            <div className={styles.sectionHeader}>
              <p className={styles.sectionKicker}>Bắt đầu sử dụng</p>
              <h2 className={styles.sectionTitle}>Ba bước thiết lập workspace đầu tiên</h2>
            </div>
            <div className={styles.cardGrid3}>
              {START_STEPS.map((step) => (
                <article key={step.title} className={styles.card}>
                  <h3 className={styles.cardTitle}>{step.title}</h3>
                  <p className={styles.cardText}>{step.detail}</p>
                </article>
              ))}
            </div>

            <div className={`${styles.ctaBanner} mt-8`}>
              <div>
                <h2 className={styles.sectionTitle}>Sẵn sàng dùng thử trên không gian riêng?</h2>
                <p className={styles.sectionSubtitle}>
                  Đăng ký tài khoản miễn phí để kiểm tra luồng kết nối kênh, CRM và Content AI.
                </p>
              </div>
              <div className={styles.heroCtas} style={{ marginTop: 0 }}>
                <Link href="/register" className={styles.btnPrimary}>
                  Đăng ký dùng thử
                  <ArrowRight size={17} aria-hidden />
                </Link>
                <Link href="/login" className={styles.btnSecondary}>
                  Đăng nhập workspace
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} space-y-5`}>
          <div className={styles.footerInner}>
            <BrandLogo
              size={28}
              wordmark="Aibeego"
              wordmarkClassName="text-sm font-bold tracking-tight text-white"
            />
            <nav className={styles.footerLinks} aria-label="Liên kết thông tin">
              <Link href="/facebook-integration" className={styles.footerLink}>
                Tích hợp Facebook
              </Link>
              <Link href="/privacy" className={styles.footerLink}>
                Chính sách bảo mật
              </Link>
              <Link href="/terms" className={styles.footerLink}>
                Điều khoản sử dụng
              </Link>
              <Link href="/payment-policy" className={styles.footerLink}>
                Chính sách thanh toán
              </Link>
              <Link href="/refund-policy" className={styles.footerLink}>
                Hoàn tiền &amp; khiếu nại
              </Link>
              <Link href="/facebook/data-deletion" className={styles.footerLink}>
                Xóa dữ liệu người dùng
              </Link>
            </nav>
          </div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-white/75 leading-relaxed">
            <div className="space-y-1">
              <p>
                <strong className="text-white">{LEGAL_ENTITY.companyName}</strong> (
                {LEGAL_ENTITY.internationalName}) · MST:{' '}
                <strong className="text-white">{LEGAL_ENTITY.taxId}</strong> · Người đại diện:{' '}
                <strong className="text-white">{LEGAL_ENTITY.representative}</strong>
              </p>
              <p>
                Địa chỉ: {LEGAL_ENTITY.address} · ĐT:{' '}
                <a
                  href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
                  className="hover:text-white underline-offset-2 hover:underline"
                >
                  {LEGAL_ENTITY.phone}
                </a>{' '}
                · Email:{' '}
                <a
                  href={`mailto:${LEGAL_ENTITY.email}`}
                  className="hover:text-white underline-offset-2 hover:underline"
                >
                  {LEGAL_ENTITY.email}
                </a>
              </p>
            </div>
            {MOIT_NOTICE.enabled && (
              <a
                href={MOIT_NOTICE.verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 shrink-0"
              >
                <ShieldCheck size={15} aria-hidden />
                Đã thông báo Bộ Công Thương
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
