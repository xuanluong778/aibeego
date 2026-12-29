'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { LEGAL_ENTITY } from '@/config/legal';
import { EcommerceNoticeBadge } from '@/components/shared/ecommerce-notice-badge';
import styles from './home.module.css';

type Journey = 'capture' | 'booking' | 'return';
type View = 'home' | 'demo' | 'consult' | 'confirm';

const LEGAL_LINKS = [
  ['/pricing', 'Bảng giá dịch vụ'],
  ['/terms', 'Điều khoản sử dụng'],
  ['/privacy', 'Chính sách bảo mật'],
  ['/service-delivery-policy', 'Cung cấp, gia hạn & hủy gói'],
  ['/payment-policy', 'Chính sách thanh toán'],
  ['/refund-policy', 'Chính sách hoàn tiền'],
  ['/complaint-policy', 'Giải quyết khiếu nại'],
  ['/facebook-integration', 'Tích hợp Facebook'],
  ['/facebook/data-deletion', 'Xóa dữ liệu người dùng'],
] as const;

function Icon({ name }: { name: string }) {
  return (
    <svg className="ab-icon" aria-hidden="true">
      <use href={`#ab26-${name}`} />
    </svg>
  );
}

const JOURNEYS = {
  capture: {
    status: 'Cần tư vấn',
    label: 'Từ trang dịch vụ của Spa',
    title: 'Quan tâm dịch vụ chăm sóc da',
    copy: 'Thông tin được nhận vào CRM và có người phụ trách.',
    icon: 'chat',
    eyebrow: 'Khách mới được tiếp nhận',
    heading: 'Có người phụ trách từ lần hỏi đầu tiên.',
    description:
      'Thông tin từ trang dịch vụ đi vào hồ sơ khách. Nhân viên nhận việc và biết nhu cầu để bắt đầu tư vấn.',
    expectation: 'Phân biệt việc đã tiếp nhận thông tin và việc nhân viên đã thực sự tư vấn.',
    factLabel: 'Nguồn khách',
    factValue: 'Trang dịch vụ',
  },
  booking: {
    status: 'Chờ xác nhận',
    label: 'Yêu cầu hẹn của khách',
    title: '15:00 · Ngày mai',
    copy: 'Spa kiểm tra khung giờ và người phụ trách trước khi xác nhận.',
    icon: 'calendar',
    eyebrow: 'Từ quan tâm đến lịch hẹn',
    heading: 'Rõ giờ hẹn. Rõ trạng thái.',
    description:
      'Ghi nhận thời gian khách mong muốn. Kiểm tra khả năng phục vụ và xác nhận trước khi lên lịch nhắc.',
    expectation:
      'Yêu cầu hẹn chưa phải lịch đã xác nhận. Đổi hoặc hủy lịch cần cập nhật các bước chăm sóc liên quan.',
    factLabel: 'Thời gian mong muốn',
    factValue: '15:00 · Ngày mai',
  },
  return: {
    status: 'Chăm sóc lại',
    label: 'Sau trải nghiệm dịch vụ',
    title: 'Gợi ý một lần ghé tiếp theo',
    copy: 'Chăm sóc theo chu kỳ dịch vụ và điều kiện liên hệ phù hợp.',
    icon: 'repeat',
    eyebrow: 'Kết nối sau mỗi lần ghé',
    heading: 'Một lần chăm sóc, thêm một lần kết nối.',
    description:
      'Lưu việc chăm sóc sau dịch vụ và chuẩn bị lời nhắn phù hợp. Nhân viên theo dõi phản hồi để hỗ trợ khách quay lại.',
    expectation:
      'Kiểm tra điều kiện gửi, lựa chọn nhận tin và lịch hẹn tương lai trước khi thực hiện chăm sóc.',
    factLabel: 'Bước tiếp theo',
    factValue: 'Xem lời nhắn chăm sóc',
  },
} as const;

export function SpaHome() {
  const [view, setView] = useState<View>('home');
  const [journey, setJourney] = useState<Journey>('capture');
  const [menuOpen, setMenuOpen] = useState(false);
  const [plan, setPlan] = useState('Tư vấn giải pháp');
  const [claimed, setClaimed] = useState(false);
  const [slotChecked, setSlotChecked] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [messagePreview, setMessagePreview] = useState(false);
  const [spaName, setSpaName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({ spa: false, phone: false });
  const root = useRef<HTMLDivElement>(null);
  const hasNavigated = useRef(false);
  const c = JOURNEYS[journey];
  const supportPhone = `tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`;
  // Personal information stays in component memory. Sending requires an explicit email action.
  const consultationEmail = `mailto:${LEGAL_ENTITY.email}?subject=${encodeURIComponent('AiBeeGo – Yêu cầu hướng dẫn cho Spa')}&body=${encodeURIComponent(`Tên Spa: ${spaName.trim()}\nĐiện thoại liên hệ: ${phone.trim()}\nNhu cầu: ${plan}\n\nTôi muốn được tư vấn và thống nhất lịch hướng dẫn phù hợp.`)}`;
  const demoStatus =
    journey === 'capture'
      ? claimed
        ? 'Bạn đang phụ trách khách mẫu'
        : 'Chờ người phụ trách tiếp nhận'
      : journey === 'booking'
        ? confirmed
          ? 'Lịch mẫu đã được xác nhận'
          : 'Yêu cầu hẹn · chờ Spa xác nhận'
        : messagePreview
          ? 'Đang xem lời nhắn mẫu · chưa gửi'
          : 'Chuẩn bị chăm sóc cho lần ghé tiếp theo';
  const demoButton =
    journey === 'capture'
      ? claimed
        ? 'Đã nhận tư vấn cho khách mẫu'
        : 'Nhận tư vấn cho khách mẫu'
      : journey === 'booking'
        ? confirmed
          ? 'Đã xác nhận lịch mẫu'
          : 'Xác nhận lịch mẫu'
        : messagePreview
          ? 'Ẩn lời nhắn mẫu'
          : 'Xem lời nhắn mẫu';
  const demoDisabled =
    journey === 'capture' ? claimed : journey === 'booking' ? !slotChecked || confirmed : false;

  function navigate(next: View) {
    hasNavigated.current = true;
    setMenuOpen(false);
    setView(next);
    if (next === view) root.current?.scrollIntoView({ block: 'start' });
  }

  useEffect(() => {
    if (!hasNavigated.current) return;
    root.current?.scrollIntoView({ block: 'start' });
    const heading = root.current?.querySelector<HTMLElement>(
      `[data-page="${view}"] h1, [data-page="${view}"] h2`,
    );
    heading?.focus({ preventScroll: true });
  }, [view]);

  function jump(id: string) {
    setMenuOpen(false);
    // Section anchors remain useful without JavaScript in the server-rendered homepage.
    setView('home');
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      target?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      });
    });
  }

  function consult(selected: string) {
    setPlan(selected);
    navigate('consult');
  }

  function demoAction() {
    if (journey === 'capture') setClaimed(true);
    else if (journey === 'booking' && slotChecked) setConfirmed(true);
    else if (journey === 'return') setMessagePreview((v) => !v);
  }

  function submitConsultation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = {
      spa: spaName.trim().length < 2,
      phone: !/^\+?\d{9,15}$/.test(phone.trim().replace(/[\s().-]/g, '')),
    };
    setErrors(invalid);
    if (invalid.spa || invalid.phone) {
      document.getElementById(invalid.spa ? 'ab-spa-name' : 'ab-phone')?.focus();
      return;
    }
    navigate('confirm');
  }

  return (
    <div
      ref={root}
      className={styles.page}
      id="aibeego-spa-home-v1"
      data-theme-preserve
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          document.getElementById('ab-menu-toggle')?.focus();
        }
      }}
    >
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <symbol id="ab26-arrow" viewBox="0 0 24 24">
            <path d="M5 12h14m-5-5 5 5-5 5" />
          </symbol>
          <symbol id="ab26-check" viewBox="0 0 24 24">
            <path d="m5 12 4 4L19 6" />
          </symbol>
          <symbol id="ab26-leaf" viewBox="0 0 24 24">
            <path d="M5 19c-3-8 3-15 15-15 0 12-7 18-15 15Zm0 0L15 9M4 21l1-2" />
          </symbol>
          <symbol id="ab26-chat" viewBox="0 0 24 24">
            <path d="M20 11a8 8 0 0 1-8 8H5l-3 3V11a9 9 0 0 1 18 0ZM7 10h10M7 14h6" />
          </symbol>
          <symbol id="ab26-calendar" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7 3v4m10-4v4M3 11h18m-13 5 3 3 5-5" />
          </symbol>
          <symbol id="ab26-repeat" viewBox="0 0 24 24">
            <path d="m17 2 4 4-4 4M3 10V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14 0v2a2 2 0 0 1-2 2H3" />
          </symbol>
          <symbol id="ab26-play" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="m10 8 6 4-6 4Z" />
          </symbol>
          <symbol id="ab26-shield" viewBox="0 0 24 24">
            <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Zm-4 9 3 3 5-6" />
          </symbol>
          <symbol id="ab26-plus" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" />
          </symbol>
          <symbol id="ab26-menu" viewBox="0 0 24 24">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </symbol>
          <symbol id="ab26-back" viewBox="0 0 24 24">
            <path d="M19 12H5m5-5-5 5 5 5" />
          </symbol>
          <symbol id="ab26-spark" viewBox="0 0 24 24">
            <path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4ZM20 3v4m-2-2h4" />
          </symbol>
        </defs>
      </svg>
      <header className="ab-header ab-wrap">
        <button
          className="ab-brand"
          type="button"
          data-view="home"
          onClick={() => navigate('home')}
          aria-label="AiBeeGo — về trang chủ"
        >
          <Image src="/brand/logo.png" alt="" width={37} height={37} unoptimized />
          <span>
            <span className="ab-wordmark">aibeego</span>
            <small>DÀNH RIÊNG CHO SPA</small>
          </span>
        </button>
        <a className="ab-skip" href="#ab-main">
          Đến nội dung chính
        </a>
        <nav className="ab-nav" aria-label="Điều hướng chính">
          <a
            href="#ab-solutions"
            onClick={(event) => {
              event.preventDefault();
              jump('ab-solutions');
            }}
          >
            Giải pháp
          </a>
          <a
            href="#ab-how"
            onClick={(event) => {
              event.preventDefault();
              jump('ab-how');
            }}
          >
            Cách hoạt động
          </a>
          <a
            href="#ab-plans"
            onClick={(event) => {
              event.preventDefault();
              jump('ab-plans');
            }}
          >
            Gói dịch vụ
          </a>
        </nav>
        <div className="ab-header-actions">
          <a href="/login" className="ab-header-login">
            Đăng nhập
          </a>
          <button
            className="ab-button ab-header-cta"
            type="button"
            data-view="demo"
            onClick={() => navigate('demo')}
          >
            Trải nghiệm ngay{' '}
            <svg className="ab-icon" aria-hidden="true">
              <use href="#ab26-arrow" />
            </svg>
          </button>
          <button
            className="ab-menu-toggle"
            type="button"
            id="ab-menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="ab-mobile-nav"
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
          >
            <svg className="ab-icon" aria-hidden="true">
              <use href="#ab26-menu" />
            </svg>
          </button>
        </div>
      </header>
      <nav
        className="ab-mobile-nav"
        id="ab-mobile-nav"
        aria-label="Điều hướng trên điện thoại"
        hidden={!menuOpen}
      >
        <button type="button" data-jump="ab-solutions" onClick={() => jump('ab-solutions')}>
          Giải pháp cho Spa
        </button>
        <button type="button" data-jump="ab-how" onClick={() => jump('ab-how')}>
          Cách hoạt động
        </button>
        <button type="button" data-jump="ab-plans" onClick={() => jump('ab-plans')}>
          Gói dịch vụ
        </button>
        <button type="button" data-view="demo" onClick={() => navigate('demo')}>
          Xem demo tương tác
        </button>
        <button
          type="button"
          data-plan="Tư vấn giải pháp"
          onClick={() => consult('Tư vấn giải pháp')}
        >
          Đặt lịch hướng dẫn
        </button>
      </nav>
      <main id="ab-main">
        <div id="ab-home" data-page="home" hidden={view !== 'home'}>
          <section className="ab-hero ab-wrap" aria-labelledby="ab-main-heading">
            <div>
              <div className="ab-eyebrow">Trợ lý tăng trưởng dành riêng cho Spa</div>
              <h1 id="ab-main-heading" tabIndex={-1}>
                Khách mới đến.
                <br />
                Khách quen
                <br />
                <span className="ab-serif">trở lại.</span>
              </h1>
              <p className="ab-hero-copy">
                Từ tin nhắn đầu tiên đến lịch hẹn tiếp theo. AiBeeGo giúp Spa theo sát từng khách
                hàng trong một quy trình đơn giản.
              </p>
              <div className="ab-actions">
                <button
                  className="ab-button"
                  type="button"
                  data-view="demo"
                  onClick={() => navigate('demo')}
                >
                  Khám phá AiBeeGo{' '}
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-arrow" />
                  </svg>
                </button>
                <button
                  className="ab-button ab-button-quiet"
                  type="button"
                  data-plan="Tư vấn giải pháp"
                  onClick={() => consult('Tư vấn giải pháp')}
                >
                  Đặt lịch hướng dẫn
                </button>
              </div>
              <div className="ab-micro">
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-leaf" />
                </svg>
                Bắt đầu từ một dịch vụ, một quy trình rõ ràng.
              </div>
            </div>
            <div className="ab-art">
              <div className="ab-orbit" aria-hidden="true"></div>
              <svg className="ab-sprig" aria-hidden="true" viewBox="0 0 75 90" fill="none">
                <path d="M11 85C34 56 48 33 57 5" stroke="currentColor" strokeWidth="1.3" />
                <path
                  d="M35 53C13 54 7 38 8 25c19 1 30 11 27 28Zm12-22C34 24 34 11 38 3c15 7 19 20 9 28Zm-20 36C10 71 0 62 0 50c16-1 24 4 27 17Zm17-23c19 2 28-7 30-21-16-1-27 6-30 21Z"
                  fill="currentColor"
                  opacity=".18"
                />
              </svg>
              <div className="ab-product">
                <div className="ab-product-top">
                  <span className="ab-product-brand">
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-leaf" />
                    </svg>
                    aibeego <span style={{ fontWeight: 400, opacity: 0.7 }}>/ Spa</span>
                  </span>
                  <span className="ab-demo-badge">DEMO MINH HỌA</span>
                </div>
                <div className="ab-product-body">
                  <div className="ab-product-intro">
                    <div>
                      <h3>Mỗi khách đều được theo sát.</h3>
                      <p>Một hành trình chăm sóc, từ đầu đến cuối.</p>
                    </div>
                    <span className="ab-mini-symbol">
                      <svg className="ab-icon" aria-hidden="true">
                        <use href="#ab26-spark" />
                      </svg>
                    </span>
                  </div>
                  <div
                    className="ab-journey-tabs"
                    role="group"
                    aria-label="Xem hành trình khách hàng"
                  >
                    <button
                      type="button"
                      data-journey="capture"
                      aria-pressed={journey === 'capture'}
                      onClick={() => setJourney('capture')}
                    >
                      Nhận khách
                    </button>
                    <button
                      type="button"
                      data-journey="booking"
                      aria-pressed={journey === 'booking'}
                      onClick={() => setJourney('booking')}
                    >
                      Chốt lịch
                    </button>
                    <button
                      type="button"
                      data-journey="return"
                      aria-pressed={journey === 'return'}
                      onClick={() => setJourney('return')}
                    >
                      Quay lại
                    </button>
                  </div>
                  <div className="ab-person-line">
                    <div className="ab-person">
                      <span className="ab-avatar">MA</span>
                      <span>
                        <strong>Mai Anh</strong>
                        <small>Khách hàng minh họa</small>
                      </span>
                    </div>
                    <span className="ab-status" id="ab-mini-status">
                      {c.status}
                    </span>
                  </div>
                  <div className="ab-record" aria-live="polite">
                    <div className="ab-record-label">
                      <svg className="ab-icon" aria-hidden="true">
                        <use id="ab-mini-icon" href={`#ab26-${c.icon}`} />
                      </svg>
                      <span id="ab-mini-label">{c.label}</span>
                    </div>
                    <strong id="ab-mini-title">{c.title}</strong>
                    <p id="ab-mini-copy">{c.copy}</p>
                  </div>
                  <button
                    className="ab-mini-action"
                    type="button"
                    data-view="demo"
                    onClick={() => navigate('demo')}
                  >
                    Xem quy trình này{' '}
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-arrow" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="ab-float">
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-check" />
                </svg>
                Rõ khách. Rõ lịch. Rõ việc cần làm.
              </div>
            </div>
          </section>
          <div className="ab-wrap">
            <div className="ab-benefit-strip">
              <div className="ab-benefit">
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-chat" />
                </svg>
                Khách mới có người theo sát
              </div>
              <div className="ab-benefit">
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-calendar" />
                </svg>
                Lịch hẹn rõ ràng, dễ xử lý
              </div>
              <div className="ab-benefit">
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-repeat" />
                </svg>
                Chăm sóc để khách muốn quay lại
              </div>
            </div>
          </div>
          <section
            className="ab-section ab-wrap"
            id="ab-solutions"
            aria-labelledby="ab-solutions-title"
          >
            <div className="ab-section-head">
              <div>
                <div className="ab-section-label">Làm đúng những việc quan trọng</div>
                <h2 id="ab-solutions-title">
                  Mỗi khách hàng,
                  <br />
                  một bước chăm sóc rõ ràng.
                </h2>
              </div>
              <p>
                Gom những công việc rời rạc vào một hành trình. Chủ Spa dễ theo dõi, nhân viên biết
                việc tiếp theo.
              </p>
            </div>
            <div className="ab-solutions">
              <article className="ab-solution">
                <div className="ab-solution-icon">
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-chat" />
                  </svg>
                </div>
                <h3>Đón khách quan tâm</h3>
                <p>
                  Kết nối trang dịch vụ và hội thoại với CRM. Giao đúng người, lưu đúng nhu cầu.
                </p>
                <button
                  className="ab-text-button"
                  type="button"
                  data-demo="capture"
                  onClick={() => {
                    setJourney('capture');
                    navigate('demo');
                  }}
                >
                  Xem cách nhận khách{' '}
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-arrow" />
                  </svg>
                </button>
              </article>
              <article className="ab-solution">
                <div className="ab-solution-icon">
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-calendar" />
                  </svg>
                </div>
                <h3>Theo sát từng lịch hẹn</h3>
                <p>
                  Phân biệt yêu cầu hẹn và lịch đã xác nhận. Chủ động nhắc lịch, đổi giờ và tiếp
                  đón.
                </p>
                <button
                  className="ab-text-button"
                  type="button"
                  data-demo="booking"
                  onClick={() => {
                    setJourney('booking');
                    navigate('demo');
                  }}
                >
                  Xem cách chốt lịch{' '}
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-arrow" />
                  </svg>
                </button>
              </article>
              <article className="ab-solution">
                <div className="ab-solution-icon">
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-repeat" />
                  </svg>
                </div>
                <h3>Kết nối sau mỗi lần ghé</h3>
                <p>
                  Nhắc việc chăm sóc sau dịch vụ và gợi ý quay lại theo chu kỳ phù hợp với khách.
                </p>
                <button
                  className="ab-text-button"
                  type="button"
                  data-demo="return"
                  onClick={() => {
                    setJourney('return');
                    navigate('demo');
                  }}
                >
                  Xem cách chăm sóc lại{' '}
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-arrow" />
                  </svg>
                </button>
              </article>
            </div>
          </section>
          <section className="ab-wrap" id="ab-how" aria-labelledby="ab-how-title">
            <div className="ab-workflow">
              <div>
                <div className="ab-section-label">Dễ bắt đầu. Dễ vận hành.</div>
                <h2 id="ab-how-title">
                  Một nơi kết nối.
                  <br />
                  Cả hành trình khách.
                </h2>
                <p className="ab-description">
                  Bắt đầu bằng thông tin và dịch vụ của Spa. AiBeeGo giúp đội ngũ tổ chức việc tiếp
                  nhận, tư vấn và chăm sóc theo từng bước.
                </p>
                <div className="ab-actions">
                  <button
                    className="ab-button ab-button-forest"
                    type="button"
                    data-view="demo"
                    onClick={() => navigate('demo')}
                  >
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-play" />
                    </svg>
                    Bấm thử quy trình
                  </button>
                </div>
              </div>
              <ol className="ab-steps">
                <li>
                  <span className="ab-step-num">01</span>
                  <div>
                    <strong>Đưa dịch vụ của Spa lên trang</strong>
                    <p>Chọn mẫu, sửa ảnh, nội dung và lời mời tư vấn.</p>
                  </div>
                </li>
                <li>
                  <span className="ab-step-num">02</span>
                  <div>
                    <strong>Gom khách, giao việc và xác nhận hẹn</strong>
                    <p>Theo dõi nhu cầu và trạng thái trong cùng hồ sơ.</p>
                  </div>
                </li>
                <li>
                  <span className="ab-step-num">03</span>
                  <div>
                    <strong>Chăm sóc và nhìn thấy kết quả</strong>
                    <p>Ghi nhận khách đến, giao dịch và lần quay lại.</p>
                  </div>
                </li>
              </ol>
            </div>
          </section>
          <section className="ab-section ab-wrap" id="ab-plans" aria-labelledby="ab-plans-title">
            <div className="ab-section-head">
              <div>
                <div className="ab-section-label">Chọn cách bắt đầu phù hợp</div>
                <h2 id="ab-plans-title">
                  Theo quy mô Spa.
                  <br />
                  Theo nhu cầu của bạn.
                </h2>
              </div>
              <p>Trao đổi rõ phạm vi thiết lập, tính năng và chi phí trước khi sử dụng.</p>
            </div>
            <div className="ab-pricing">
              <article className="ab-plan">
                <div className="ab-plan-type">
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-leaf" />
                  </svg>
                  Spa Khởi động
                </div>
                <h3>Bắt đầu gọn gàng.</h3>
                <p>Cho Spa muốn tổ chức việc nhận khách và lịch hẹn từ một chi nhánh.</p>
                <div className="ab-plan-price">
                  Tư vấn theo nhu cầu<small>Phạm vi và chi phí được xác nhận khi trao đổi.</small>
                </div>
                <ul>
                  <li>
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-check" />
                    </svg>
                    Trang dịch vụ theo mẫu Spa
                  </li>
                  <li>
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-check" />
                    </svg>
                    Khách hàng và lịch hẹn tập trung
                  </li>
                  <li>
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-check" />
                    </svg>
                    Hướng dẫn quy trình bắt đầu
                  </li>
                </ul>
                <button
                  className="ab-button ab-button-quiet ab-button-wide"
                  type="button"
                  data-plan="Spa Khởi động"
                  onClick={() => consult('Spa Khởi động')}
                >
                  Tìm hiểu gói Khởi động{' '}
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-arrow" />
                  </svg>
                </button>
              </article>
              <article className="ab-plan ab-plan-featured">
                <div className="ab-plan-type">
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-spark" />
                  </svg>
                  Spa Tăng trưởng
                </div>
                <h3>Theo sát từng cơ hội.</h3>
                <p>Cho đội ngũ muốn kết nối việc tư vấn, chăm sóc tự động và kết quả kinh doanh.</p>
                <div className="ab-plan-price">
                  Giải pháp theo quy mô<small>Chọn những quy trình thực sự cần cho Spa.</small>
                </div>
                <ul>
                  <li>
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-check" />
                    </svg>
                    Phân công và theo dõi việc tư vấn
                  </li>
                  <li>
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-check" />
                    </svg>
                    Kịch bản nhắc hẹn và chăm sóc lại
                  </li>
                  <li>
                    <svg className="ab-icon" aria-hidden="true">
                      <use href="#ab26-check" />
                    </svg>
                    Theo dõi nguồn khách và giao dịch
                  </li>
                </ul>
                <button
                  className="ab-button ab-button-wide"
                  type="button"
                  data-plan="Spa Tăng trưởng"
                  onClick={() => consult('Spa Tăng trưởng')}
                >
                  Trao đổi về gói Tăng trưởng{' '}
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-arrow" />
                  </svg>
                </button>
              </article>
            </div>
            <p className="ab-price-note">
              Ngân sách quảng cáo và chi phí sử dụng kênh được trao đổi riêng theo phương án triển
              khai.{' '}
              <a
                href="/pricing"
                style={{ fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '3px' }}
              >
                Xem bảng giá niêm yết công khai (Basic · Pro · VIP)
              </a>
              .
            </p>
          </section>
          <section className="ab-wrap" id="ab-faq" aria-labelledby="ab-faq-title">
            <div className="ab-section-head">
              <div>
                <div className="ab-section-label">Trước khi bắt đầu</div>
                <h2 id="ab-faq-title">Những điều bạn muốn biết.</h2>
              </div>
            </div>
            <div className="ab-faq">
              <details name="spa-faq">
                <summary>
                  Tôi ít dùng công nghệ, có thể bắt đầu thế nào?
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-plus" />
                  </svg>
                </summary>
                <p>
                  Bắt đầu với một dịch vụ, một trang theo mẫu và một người phụ trách. Bạn sửa thông
                  tin của Spa, sau đó đi qua quy trình nhận khách và xác nhận lịch trước khi mở
                  rộng.
                </p>
              </details>
              <details name="spa-faq">
                <summary>
                  AiBeeGo có tự tạo ra khách hàng cho Spa không?
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-plus" />
                  </svg>
                </summary>
                <p>
                  AiBeeGo hỗ trợ kết nối nguồn khách với việc tư vấn, lịch hẹn và chăm sóc. Kết quả
                  còn phụ thuộc vào dịch vụ, nội dung, nguồn truy cập và khả năng phục vụ của Spa.
                </p>
              </details>
              <details name="spa-faq">
                <summary>
                  Khách gửi yêu cầu là đã có lịch hẹn chưa?
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-plus" />
                  </svg>
                </summary>
                <p>
                  Yêu cầu hẹn cần được kiểm tra và xác nhận. Khách chỉ nhận trạng thái đã xác nhận
                  khi Spa có thể đáp ứng khung giờ và người phụ trách phù hợp.
                </p>
              </details>
              <details name="spa-faq">
                <summary>
                  Tôi có thể xem quy trình trước khi quyết định không?
                  <svg className="ab-icon" aria-hidden="true">
                    <use href="#ab26-plus" />
                  </svg>
                </summary>
                <p>
                  Bạn có thể bấm thử demo minh họa, đăng ký tài khoản hoặc liên hệ để được hướng
                  dẫn. Lịch hướng dẫn được xác nhận khi hai bên đã thống nhất thời gian.
                </p>
              </details>
            </div>
          </section>
          <div className="ab-wrap">
            <section className="ab-bottom-cta">
              <div className="ab-section-label">Một bước nhỏ để bắt đầu</div>
              <h2>
                Để mỗi cơ hội
                <br />
                được chăm sóc đến nơi.
              </h2>
              <p>Khám phá cách AiBeeGo kết nối khách hàng, lịch hẹn và đội ngũ của Spa bạn.</p>
              <button
                className="ab-button"
                type="button"
                data-view="demo"
                onClick={() => navigate('demo')}
              >
                Xem demo tương tác{' '}
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-arrow" />
                </svg>
              </button>
            </section>
          </div>
        </div>
        <section
          id="ab-demo"
          className="ab-inner-view ab-wrap"
          data-page="demo"
          aria-labelledby="ab-demo-heading"
          hidden={view !== 'demo'}
        >
          <button
            className="ab-back"
            type="button"
            data-view="home"
            onClick={() => navigate('home')}
          >
            <svg className="ab-icon" aria-hidden="true">
              <use href="#ab26-back" />
            </svg>
            Quay lại trang chủ
          </button>
          <div className="ab-demo-title">
            <div>
              <div className="ab-section-label">Chạm thử vào cách AiBeeGo hoạt động</div>
              <h2 id="ab-demo-heading" tabIndex={-1}>
                Một khách hàng.
                <br />
                Ba điểm chạm quan trọng.
              </h2>
            </div>
            <p>Dữ liệu và thao tác minh họa, không gửi tin nhắn hay tạo lịch thật.</p>
          </div>
          <div className="ab-live-demo">
            <div className="ab-live-header">
              <strong>aibeego / Không gian Spa</strong>
              <span>Bản demo tương tác</span>
            </div>
            <div className="ab-demo-body">
              <div className="ab-journey-tabs" role="group" aria-label="Chọn quy trình demo">
                <button
                  type="button"
                  data-journey="capture"
                  aria-pressed={journey === 'capture'}
                  onClick={() => setJourney('capture')}
                >
                  1. Nhận khách
                </button>
                <button
                  type="button"
                  data-journey="booking"
                  aria-pressed={journey === 'booking'}
                  onClick={() => setJourney('booking')}
                >
                  2. Chốt lịch
                </button>
                <button
                  type="button"
                  data-journey="return"
                  aria-pressed={journey === 'return'}
                  onClick={() => setJourney('return')}
                >
                  3. Chăm sóc lại
                </button>
              </div>
              <div className="ab-demo-grid">
                <div>
                  <div className="ab-section-label" id="ab-demo-eyebrow">
                    {c.eyebrow}
                  </div>
                  <h3 id="ab-demo-title">{c.heading}</h3>
                  <p id="ab-demo-copy">{c.description}</p>
                  <div className="ab-record">
                    <div className="ab-record-label">
                      <svg className="ab-icon" aria-hidden="true">
                        <use href="#ab26-shield" />
                      </svg>
                      Điểm quan trọng trong quy trình
                    </div>
                    <p id="ab-demo-expectation">{c.expectation}</p>
                  </div>
                </div>
                <div className="ab-demo-detail">
                  <div className="ab-person">
                    <span className="ab-avatar">MA</span>
                    <span>
                      <strong>Mai Anh</strong>
                      <small>Hồ sơ khách minh họa</small>
                    </span>
                  </div>
                  <dl className="ab-demo-facts">
                    <div>
                      <dt>Dịch vụ quan tâm</dt>
                      <dd>Chăm sóc da</dd>
                    </div>
                    <div>
                      <dt id="ab-demo-fact-label">{c.factLabel}</dt>
                      <dd id="ab-demo-fact-value">{c.factValue}</dd>
                    </div>
                  </dl>
                  <div className="ab-demo-state" id="ab-demo-state" aria-live="polite">
                    {demoStatus}
                  </div>
                  <label
                    className="ab-check"
                    id="ab-slot-check-wrap"
                    hidden={journey !== 'booking'}
                  >
                    <input
                      type="checkbox"
                      id="ab-slot-check"
                      checked={slotChecked}
                      onChange={(e) => setSlotChecked(e.target.checked)}
                    />
                    Đã kiểm tra khung giờ và người phụ trách cho lịch mẫu.
                  </label>
                  <button
                    className="ab-button ab-button-forest ab-button-wide"
                    type="button"
                    id="ab-demo-action"
                    onClick={demoAction}
                    disabled={demoDisabled}
                  >
                    {demoButton} <Icon name="arrow" />
                  </button>
                  <div
                    className="ab-message"
                    id="ab-message-preview"
                    hidden={journey !== 'return' || !messagePreview}
                  >
                    <strong>Tin nhắn mẫu · chưa gửi</strong>
                    <p>
                      Chào bạn, Spa có thể hỗ trợ bạn chọn thời gian phù hợp cho lần chăm sóc tiếp
                      theo. Bạn muốn được tư vấn vào lúc nào?
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="ab-actions">
            <button
              className="ab-button"
              type="button"
              data-plan="Tư vấn giải pháp"
              onClick={() => consult('Tư vấn giải pháp')}
            >
              Khám phá cho Spa của tôi{' '}
              <svg className="ab-icon" aria-hidden="true">
                <use href="#ab26-arrow" />
              </svg>
            </button>
          </div>
        </section>
        <section
          id="ab-consult"
          className="ab-inner-view ab-wrap"
          data-page="consult"
          aria-labelledby="ab-consult-heading"
          hidden={view !== 'consult'}
        >
          <button
            className="ab-back"
            type="button"
            data-view="home"
            onClick={() => navigate('home')}
          >
            <svg className="ab-icon" aria-hidden="true">
              <use href="#ab26-back" />
            </svg>
            Quay lại trang chủ
          </button>
          <div className="ab-form-layout">
            <div className="ab-form-intro">
              <div className="ab-section-label">Cùng tìm cách bắt đầu phù hợp</div>
              <h2 id="ab-consult-heading" tabIndex={-1}>
                Spa của bạn.
                <br />
                Một quy trình
                <br />
                <span className="ab-serif">vừa vặn.</span>
              </h2>
              <p>
                Chia sẻ thông tin cơ bản để chuẩn bị yêu cầu hướng dẫn. Bạn có thể gửi qua email hỗ
                trợ hoặc gọi trực tiếp để thống nhất thời gian.
              </p>
              <ol className="ab-steps">
                <li>
                  <span className="ab-step-num">01</span>
                  <div>
                    <strong>Hiểu nhu cầu của Spa</strong>
                    <p>Chọn điểm cần cải thiện trước.</p>
                  </div>
                </li>
                <li>
                  <span className="ab-step-num">02</span>
                  <div>
                    <strong>Xem quy trình phù hợp</strong>
                    <p>Nhận khách, tư vấn và theo dõi lịch.</p>
                  </div>
                </li>
                <li>
                  <span className="ab-step-num">03</span>
                  <div>
                    <strong>Chốt phạm vi và chi phí</strong>
                    <p>Rõ công việc trước khi triển khai.</p>
                  </div>
                </li>
              </ol>
            </div>
            <form className="ab-form" id="ab-consult-form" noValidate onSubmit={submitConsultation}>
              <h3>Đăng ký hướng dẫn</h3>
              <p className="ab-form-note">
                Điền thông tin, kiểm tra lại rồi chọn gửi qua email hoặc gọi hỗ trợ.
              </p>
              <div className="ab-field">
                <label htmlFor="ab-spa-name">Tên Spa</label>
                <input
                  id="ab-spa-name"
                  value={spaName}
                  maxLength={200}
                  onChange={(e) => {
                    setSpaName(e.target.value);
                    setErrors((v) => ({ ...v, spa: false }));
                  }}
                  aria-invalid={errors.spa}
                  name="spaName"
                  type="text"
                  placeholder="Ví dụ: An Nhiên Spa"
                  autoComplete="organization"
                  required
                  aria-describedby="ab-spa-error"
                />
                <span
                  id="ab-spa-error"
                  className="ab-field-error"
                  role="alert"
                  hidden={!errors.spa}
                >
                  Vui lòng nhập tên Spa từ 2 ký tự.
                </span>
              </div>
              <div className="ab-field">
                <label htmlFor="ab-phone">Số điện thoại liên hệ</label>
                <input
                  id="ab-phone"
                  value={phone}
                  maxLength={40}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrors((v) => ({ ...v, phone: false }));
                  }}
                  aria-invalid={errors.phone}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="Nhập số điện thoại"
                  autoComplete="tel"
                  required
                  aria-describedby="ab-phone-error"
                />
                <span
                  id="ab-phone-error"
                  className="ab-field-error"
                  role="alert"
                  hidden={!errors.phone}
                >
                  Vui lòng nhập số điện thoại hợp lệ từ 9–15 chữ số.
                </span>
              </div>
              <div className="ab-field">
                <label htmlFor="ab-plan-choice">Nhu cầu tìm hiểu</label>
                <select
                  id="ab-plan-choice"
                  name="plan"
                  value={plan}
                  onChange={(e) => setPlan(e.target.value)}
                >
                  <option>Tư vấn giải pháp</option>
                  <option>Spa Khởi động</option>
                  <option>Spa Tăng trưởng</option>
                </select>
              </div>
              <button className="ab-button ab-button-wide" type="submit">
                Tiếp tục liên hệ{' '}
                <svg className="ab-icon" aria-hidden="true">
                  <use href="#ab26-arrow" />
                </svg>
              </button>
              <p className="ab-form-note" style={{ margin: '13px 0 0' }}>
                Thông tin chỉ dùng để soạn email trên thiết bị của bạn, chưa gửi ở bước này.
              </p>
            </form>
          </div>
        </section>
        <section
          id="ab-confirm"
          className="ab-inner-view ab-wrap"
          data-page="confirm"
          aria-labelledby="ab-confirm-title"
          hidden={view !== 'confirm'}
        >
          <div className="ab-success">
            <div className="ab-success-icon">
              <svg className="ab-icon" aria-hidden="true">
                <use href="#ab26-check" />
              </svg>
            </div>
            <div className="ab-section-label">Yêu cầu đã sẵn sàng</div>
            <h2 id="ab-confirm-title" tabIndex={-1}>
              Một khởi đầu
              <br />
              rõ ràng hơn.
            </h2>
            <p>
              Chọn gửi qua email để mở ứng dụng thư và gửi yêu cầu cho AiBeeGo, hoặc gọi hỗ trợ.
              Lịch hướng dẫn cần được xác nhận sau khi trao đổi.
            </p>
            <dl>
              <div>
                <dt>Spa</dt>
                <dd id="ab-confirm-spa">{spaName.trim()}</dd>
              </div>
              <div>
                <dt>Nhu cầu</dt>
                <dd id="ab-confirm-plan">{plan}</dd>
              </div>
              <div>
                <dt>Điện thoại</dt>
                <dd>{phone.trim()}</dd>
              </div>
              <div>
                <dt>Trạng thái</dt>
                <dd>Chưa gửi · chờ bạn liên hệ</dd>
              </div>
            </dl>
            <div className="ab-confirm-actions">
              <a className="ab-button" href={consultationEmail} data-consult-email>
                Gửi yêu cầu qua email <Icon name="arrow" />
              </a>
              <a className="ab-button ab-button-quiet" href={supportPhone}>
                Gọi {LEGAL_ENTITY.phone}
              </a>
              <button className="ab-text-button" type="button" onClick={() => navigate('consult')}>
                Sửa thông tin
              </button>
            </div>
            <button
              className="ab-text-button"
              type="button"
              data-view="home"
              onClick={() => navigate('home')}
            >
              Về trang chủ{' '}
              <svg className="ab-icon" aria-hidden="true">
                <use href="#ab26-arrow" />
              </svg>
            </button>
          </div>
        </section>
      </main>
      <footer className="ab-footer ab-wrap">
        <div>
          <strong>aibeego</strong>
          <span style={{ display: 'block', marginTop: '4px' }}>
            Đồng hành cùng hành trình khách hàng của Spa.
          </span>
        </div>
        <div className="ab-footer-links">
          <a href="/pricing">Bảng giá dịch vụ</a>
          <button
            className="ab-text-button"
            type="button"
            data-jump="ab-faq"
            onClick={() => jump('ab-faq')}
          >
            Câu hỏi thường gặp
          </button>
          <button
            className="ab-text-button"
            type="button"
            data-plan="Tư vấn giải pháp"
            onClick={() => consult('Tư vấn giải pháp')}
          >
            Trao đổi nhu cầu
          </button>
          <a href="/login">Đăng nhập</a>
          <a href="/register">Đăng ký tài khoản</a>
        </div>
        <div className="ab-legal">
          <nav className="ab-legal-links" aria-label="Thông tin pháp lý">
            {LEGAL_LINKS.map(([href, label]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <p>
            <strong>{LEGAL_ENTITY.companyName}</strong> ({LEGAL_ENTITY.internationalName} ·{' '}
            {LEGAL_ENTITY.shortName}) · Mã số doanh nghiệp / MST:{' '}
            <strong>{LEGAL_ENTITY.taxId}</strong> · Ngày hoạt động: {LEGAL_ENTITY.operatingSince}
            {LEGAL_ENTITY.licenseIssuedDate
              ? ` · Ngày cấp GCN ĐKDN: ${LEGAL_ENTITY.licenseIssuedDate}`
              : ''}
            {LEGAL_ENTITY.licenseIssuer ? ` · Nơi cấp: ${LEGAL_ENTITY.licenseIssuer}` : ''} · Người
            đại diện theo pháp luật:{' '}
            {LEGAL_ENTITY.representativeTitle
              ? `${LEGAL_ENTITY.representative} (${LEGAL_ENTITY.representativeTitle})`
              : LEGAL_ENTITY.representative}
          </p>
          <p>
            Địa chỉ trụ sở chính: {LEGAL_ENTITY.address}
            <br />
            Điện thoại hỗ trợ: <a href={supportPhone}>{LEGAL_ENTITY.phone}</a> · Email:{' '}
            <a href={`mailto:${LEGAL_ENTITY.email}`}>{LEGAL_ENTITY.email}</a>
          </p>
          <EcommerceNoticeBadge variant="home" />
        </div>
      </footer>
    </div>
  );
}
