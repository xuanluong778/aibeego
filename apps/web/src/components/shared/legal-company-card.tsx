import { Building2, Clock, FileCheck2, Globe, Mail, MapPin, Phone, UserCheck } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';

export function LegalCompanyCard() {
  const repLabel = LEGAL_ENTITY.representativeTitle
    ? `${LEGAL_ENTITY.representative} (${LEGAL_ENTITY.representativeTitle})`
    : LEGAL_ENTITY.representative;

  return (
    <div
      data-legal-company-card="1"
      className="rounded-lg border border-white/10 bg-card p-5 sm:p-6 space-y-4 not-prose"
    >
      <div className="space-y-1">
        <h3 className="font-semibold text-base sm:text-lg text-white">
          {LEGAL_ENTITY.companyName}
        </h3>
        <p className="text-xs text-muted-foreground">
          {LEGAL_ENTITY.internationalName} ({LEGAL_ENTITY.shortName})
        </p>
      </div>
      <div className="space-y-2.5 text-muted-foreground text-xs leading-relaxed">
        <div className="flex items-start gap-2">
          <FileCheck2 className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Mã số doanh nghiệp / Mã số thuế (MST):{' '}
            <strong className="text-white">{LEGAL_ENTITY.taxId}</strong> · Ngày hoạt động:{' '}
            <strong className="text-white">{LEGAL_ENTITY.operatingSince}</strong>
            {LEGAL_ENTITY.licenseIssuedDate ? (
              <>
                {' '}
                · Ngày cấp GCN ĐKDN:{' '}
                <strong className="text-white">{LEGAL_ENTITY.licenseIssuedDate}</strong>
              </>
            ) : null}
            {LEGAL_ENTITY.licenseIssuer ? (
              <>
                {' '}
                · Nơi cấp: <strong className="text-white">{LEGAL_ENTITY.licenseIssuer}</strong>
              </>
            ) : null}
          </span>
        </div>
        <div className="flex items-start gap-2">
          <UserCheck className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Người đại diện theo pháp luật: <strong className="text-white">{repLabel}</strong>
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Building2 className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Cơ quan quản lý thuế:{' '}
            <strong className="text-white">{LEGAL_ENTITY.taxAuthority}</strong> (
            {LEGAL_ENTITY.businessType})
          </span>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Địa chỉ trụ sở chính: <strong className="text-white">{LEGAL_ENTITY.address}</strong>
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Phone className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Điện thoại / Hotline hỗ trợ:{' '}
            <a
              href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
              className="font-medium text-white hover:underline"
            >
              {LEGAL_ENTITY.phone}
            </a>
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Mail className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span className="break-all sm:break-normal">
            Email tiếp nhận hỗ trợ &amp; khiếu nại:{' '}
            <a
              href={`mailto:${LEGAL_ENTITY.email}`}
              className="text-[#F97316] hover:underline font-medium"
            >
              {LEGAL_ENTITY.email}
            </a>
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Clock className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Thời gian hỗ trợ: <strong className="text-white">{LEGAL_ENTITY.supportHours}</strong>
          </span>
        </div>
        <div className="flex items-start gap-2">
          <Globe className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Nền tảng vận hành:{' '}
            <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (Sản phẩm SaaS:{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong> —{' '}
            {LEGAL_ENTITY.productDomain})
          </span>
        </div>
      </div>
    </div>
  );
}
