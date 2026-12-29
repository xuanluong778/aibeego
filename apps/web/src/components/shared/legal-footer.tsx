import Link from 'next/link';
import { LEGAL_ENTITY, LEGAL_FOOTER_LINKS } from '@/config/legal';
import { EcommerceNoticeBadge } from '@/components/shared/ecommerce-notice-badge';

export function LegalFooter() {
  const repLabel = LEGAL_ENTITY.representativeTitle
    ? `${LEGAL_ENTITY.representative} (${LEGAL_ENTITY.representativeTitle})`
    : LEGAL_ENTITY.representative;

  return (
    <footer
      data-legal-footer="1"
      className="border-t border-white/10 bg-black/25 py-8 text-xs text-muted-foreground mt-16"
    >
      <div className="container mx-auto px-4 sm:px-6 space-y-5">
        <nav
          className="flex flex-wrap gap-x-5 gap-y-2 border-b border-white/10 pb-4"
          aria-label="Liên kết pháp lý và chính sách thương mại điện tử"
        >
          {LEGAL_FOOTER_LINKS.map((item) =>
            item.href === '/' ? (
              <a
                key={item.href}
                href={item.href}
                className="text-white/80 hover:text-white transition-colors font-medium"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="text-white/80 hover:text-white transition-colors font-medium"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-1.5 leading-relaxed">
            <div>
              &copy; 2026 <strong className="text-white">{LEGAL_ENTITY.companyName}</strong> (
              {LEGAL_ENTITY.internationalName} · {LEGAL_ENTITY.shortName})
            </div>
            <div>
              Mã số doanh nghiệp / MST: <strong className="text-white">{LEGAL_ENTITY.taxId}</strong>{' '}
              · Ngày hoạt động: {LEGAL_ENTITY.operatingSince}
              {LEGAL_ENTITY.licenseIssuedDate
                ? ` · Ngày cấp GCN ĐKDN: ${LEGAL_ENTITY.licenseIssuedDate}`
                : ''}
              {LEGAL_ENTITY.licenseIssuer ? ` · Nơi cấp: ${LEGAL_ENTITY.licenseIssuer}` : ''}
            </div>
            <div>
              Người đại diện theo pháp luật: <strong className="text-white">{repLabel}</strong> · ĐT
              hỗ trợ:{' '}
              <a
                href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
                className="text-white/90 hover:text-white underline-offset-2 hover:underline"
              >
                {LEGAL_ENTITY.phone}
              </a>{' '}
              · Email:{' '}
              <a
                href={`mailto:${LEGAL_ENTITY.email}`}
                className="text-white/90 hover:text-white underline-offset-2 hover:underline break-all sm:break-normal"
              >
                {LEGAL_ENTITY.email}
              </a>
            </div>
            <div>Địa chỉ trụ sở chính: {LEGAL_ENTITY.address}</div>
          </div>

          <EcommerceNoticeBadge />
        </div>
      </div>
    </footer>
  );
}
