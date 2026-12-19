import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { LEGAL_ENTITY, MOIT_NOTICE } from '@/config/legal';

const FOOTER_LINKS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/privacy', label: 'Chính sách bảo mật' },
  { href: '/terms', label: 'Điều khoản dịch vụ' },
  { href: '/payment-policy', label: 'Chính sách thanh toán' },
  { href: '/refund-policy', label: 'Hoàn tiền & khiếu nại' },
  { href: '/facebook/data-deletion', label: 'Xóa dữ liệu người dùng' },
] as const;

export function LegalFooter() {
  return (
    <footer className="border-t border-white/10 bg-black/20 py-8 text-xs text-muted-foreground mt-16">
      <div className="container mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div>
              &copy; 2026 <strong className="text-white">{LEGAL_ENTITY.companyName}</strong> (
              {LEGAL_ENTITY.shortName}) · MST:{' '}
              <strong className="text-white">{LEGAL_ENTITY.taxId}</strong>
            </div>
            <div>
              Đại diện: {LEGAL_ENTITY.representative} · ĐT:{' '}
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
            </div>
            <div>Địa chỉ: {LEGAL_ENTITY.address}</div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Liên kết pháp lý">
              {FOOTER_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-white transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {MOIT_NOTICE.enabled && (
              <a
                href={MOIT_NOTICE.verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 shrink-0"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Đã thông báo Bộ Công Thương
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
