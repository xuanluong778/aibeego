import { Building2, FileCheck2, Mail, MapPin, Phone, UserCheck } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';

export function LegalCompanyCard() {
  return (
    <div className="rounded-lg border border-white/10 bg-card p-6 space-y-4 not-prose">
      <div className="space-y-1">
        <h3 className="font-semibold text-lg text-white">{LEGAL_ENTITY.companyName}</h3>
        <p className="text-xs text-muted-foreground">
          {LEGAL_ENTITY.internationalName} ({LEGAL_ENTITY.shortName})
        </p>
      </div>
      <div className="space-y-2 text-muted-foreground text-xs">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-[#F97316] shrink-0" />
          <span>
            Mã số thuế (MST): <strong className="text-white">{LEGAL_ENTITY.taxId}</strong> · Ngày
            hoạt động: <strong className="text-white">{LEGAL_ENTITY.operatingSince}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 text-[#F97316] shrink-0" />
          <span>
            Người đại diện pháp luật:{' '}
            <strong className="text-white">{LEGAL_ENTITY.representative}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#F97316] shrink-0" />
          <span>
            Quản lý bởi: <strong className="text-white">{LEGAL_ENTITY.taxAuthority}</strong> (
            {LEGAL_ENTITY.businessType})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#F97316] shrink-0" />
          <span>
            Email:{' '}
            <a
              href={`mailto:${LEGAL_ENTITY.email}`}
              className="text-[#F97316] hover:underline font-medium"
            >
              {LEGAL_ENTITY.email}
            </a>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-[#F97316] shrink-0" />
          <span>
            Điện thoại:{' '}
            <a
              href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
              className="font-medium text-white hover:underline"
            >
              {LEGAL_ENTITY.phone}
            </a>
          </span>
        </div>
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Địa chỉ trụ sở &amp; thuế:{' '}
            <strong className="text-white">{LEGAL_ENTITY.address}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
