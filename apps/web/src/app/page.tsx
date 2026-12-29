import type { Metadata } from 'next';
import { SpaHome } from '@/components/home/spa-home';
import { LEGAL_ENTITY } from '@/config/legal';

const title = 'AiBeeGo cho Spa — Khách mới đến. Khách quen trở lại.';
const description =
  'AiBeeGo dành cho Spa: kết nối trang dịch vụ, khách hàng, tư vấn, lịch hẹn và chăm sóc quay lại trong một quy trình đơn giản.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: '/',
    siteName: 'AiBeeGo',
    title,
    description,
    images: [{ url: '/brand/logo.png', width: 400, height: 400, alt: 'AiBeeGo' }],
  },
  twitter: { card: 'summary', title, description, images: ['/brand/logo.png'] },
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Aibeego',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  inLanguage: 'vi',
  url: LEGAL_ENTITY.siteUrl,
  description: description,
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

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, '\\u003c'),
        }}
      />
      <SpaHome />
    </>
  );
}
