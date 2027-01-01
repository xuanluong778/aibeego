import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProviders } from '@/providers/app-providers';

const inter = { className: 'font-sans' };

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://aibeego.com'),
  title: 'Aibeego - Nền tảng Marketing Automation cho Doanh nghiệp vừa và nhỏ',
  description:
    'Nền tảng Marketing Automation đa ngành giúp doanh nghiệp vừa và nhỏ thu lead, chăm sóc và chốt khách tự động trên Fanpage, Zalo OA, Email và CRM.',
  icons: {
    icon: [{ url: '/favicon.png', type: 'image/png' }],
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
  openGraph: {
    title: 'Aibeego',
    description: 'Nền tảng theo sát khách từ lúc hỏi giá đến lúc mua và quay lại.',
    images: [{ url: '/brand/logo.png', width: 1024, height: 1024, alt: 'Aibeego' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={inter.className}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
