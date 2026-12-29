import { ShieldCheck } from 'lucide-react';
import { ECOMMERCE_NOTICE, type EcommerceNoticeConfig } from '@/config/legal';

export function EcommerceNoticeBadge({
  notice = ECOMMERCE_NOTICE,
  variant = 'dark',
}: {
  notice?: EcommerceNoticeConfig;
  variant?: 'dark' | 'home';
}) {
  if (!notice.enabled || !notice.verifyUrl) {
    return (
      <div data-ecommerce-notice-slot="footer" data-enabled="false" hidden aria-hidden="true" />
    );
  }

  return (
    <div
      data-ecommerce-notice-slot="footer"
      data-enabled="true"
      className={variant === 'home' ? 'mt-3' : 'shrink-0'}
    >
      <a
        href={notice.verifyUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${notice.label}${notice.confirmationCode ? ` - Mã xác nhận ${notice.confirmationCode}` : ''}`}
        className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
      >
        {notice.badgeImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={notice.badgeImageUrl}
            alt={notice.label}
            className="h-9 w-auto object-contain"
          />
        ) : (
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span className="flex flex-col text-left leading-tight">
          <span>{notice.label}</span>
          {(notice.confirmationCode || notice.authorityLabel) && (
            <span className="text-[10px] font-normal text-emerald-200/80">
              {[
                notice.confirmationCode ? `Số xác nhận: ${notice.confirmationCode}` : '',
                notice.confirmedDate ? `Ngày: ${notice.confirmedDate}` : '',
                notice.authorityLabel,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
        </span>
      </a>
    </div>
  );
}
