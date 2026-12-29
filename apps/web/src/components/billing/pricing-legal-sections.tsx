import Link from 'next/link';
import { CheckCircle2, Headphones, ShieldCheck } from 'lucide-react';
import { LEGAL_ENTITY, PUBLIC_CREDIT_PACKAGES } from '@/config/legal';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/format';

export function PublicCreditPackagesSection({ authenticated }: { authenticated: boolean }) {
  const targetHref = authenticated ? '/credits' : '/login?next=/credits';
  return (
    <section
      aria-labelledby="pricing-credit-packages-title"
      data-credit-packages-section="1"
      className="space-y-4 rounded-2xl border border-teal-400/35 bg-[#10483C] p-5 text-white sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pricing-credit-packages-title" className="text-xl font-semibold text-white">
            Gói AI Credit bổ sung (mua lẻ theo nhu cầu)
          </h2>
          <p className="mt-1 text-sm text-white/80">
            Cộng trực tiếp vào số dư AI Credit mua thêm của Tổ chức sau khi đối soát thanh toán
            VietQR/SePay; không làm thay đổi thời hạn gói thuê bao hiện có.
          </p>
        </div>
        <Button
          variant="outline"
          className="border-teal-300/40 bg-transparent text-white hover:bg-white/10"
          asChild
        >
          <Link href={targetHref}>
            {authenticated ? 'Mua thêm AI Credit' : 'Đăng nhập để mua AI Credit'}
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {PUBLIC_CREDIT_PACKAGES.map((pkg) => (
          <div
            key={pkg.code}
            data-credit-package={pkg.code}
            className="rounded-xl border border-white/15 bg-[#0A3D31] p-4 space-y-2"
          >
            <div className="text-sm font-medium text-emerald-200">{pkg.name}</div>
            <div className="text-2xl font-bold text-white tabular-nums">
              {formatCurrency(pkg.priceVnd)}
            </div>
            <div className="text-sm text-white/85">
              Bao gồm <strong className="text-white">{pkg.credits.toLocaleString('vi-VN')}</strong>{' '}
              AI Credit
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-white/75">
        AI Credit là đơn vị định mức kỹ thuật dùng cho các tác vụ AI/gửi chiến dịch trên nền tảng,
        không phải tiền điện tử, không quy đổi ngược thành tiền mặt và không chuyển nhượng giữa các
        Tổ chức.
      </p>
    </section>
  );
}

const PURCHASE_STEPS = [
  {
    step: '01',
    title: 'Chọn gói & kỳ hạn',
    desc: 'Chọn Basic, Pro hoặc VIP theo kỳ 1, 6 hoặc 12 tháng tại bảng giá công khai này.',
  },
  {
    step: '02',
    title: 'Kiểm tra đơn & VietQR',
    desc: `Hệ thống tạo đơn chờ thanh toán (PENDING, hiệu lực ${LEGAL_ENTITY.paymentBank.orderTtlMinutes} phút). Bạn có thể rà soát hoặc bấm Hủy đơn miễn phí trước khi chuyển khoản.`,
  },
  {
    step: '03',
    title: 'Chuyển khoản ngân hàng',
    desc: `Quét VietQR hoặc chuyển đúng số tiền & nội dung (${LEGAL_ENTITY.paymentBank.orderPrefix}xxxxxx) tới ${LEGAL_ENTITY.paymentBank.accountName} — ${LEGAL_ENTITY.paymentBank.bankName} (STK: ${LEGAL_ENTITY.paymentBank.accountNumber}).`,
  },
  {
    step: '04',
    title: 'Kích hoạt dịch vụ',
    desc: 'Đối soát tự động qua SePay kích hoạt quyền dùng gói trong 5–60 giây và gửi email xác nhận (nếu cần rà soát thủ công tối đa 24 giờ làm việc / 1–3 ngày làm việc).',
  },
];

export function PurchaseWorkflowAndSupportSection() {
  return (
    <div className="grid gap-6 lg:grid-cols-2" data-pricing-workflow-support="1">
      <section
        aria-labelledby="pricing-workflow-title"
        className="space-y-4 rounded-2xl border border-teal-400/35 bg-[#10483C] p-5 text-white sm:p-6"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Quy trình mua gói, thanh toán &amp; kích hoạt
        </div>
        <h2 id="pricing-workflow-title" className="text-xl font-semibold text-white">
          4 bước giao kết &amp; kích hoạt trực tuyến
        </h2>
        <ol className="space-y-3 text-sm">
          {PURCHASE_STEPS.map((item) => (
            <li
              key={item.step}
              className="flex gap-3 rounded-xl border border-white/10 bg-[#0A3D31] p-3.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-emerald-200">
                {item.step}
              </span>
              <div className="space-y-0.5">
                <div className="font-semibold text-white">{item.title}</div>
                <p className="text-xs leading-relaxed text-white/80">{item.desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#0A3D31] p-3.5 text-xs leading-relaxed text-white/85">
          <p>
            <strong className="text-white">Phí vận chuyển / giao nhận:</strong> 0 VNĐ (phần mềm SaaS
            kích hoạt trực tuyến, không giao nhận vật lý).
          </p>
          <p>
            <strong className="text-white">Gia hạn &amp; hủy gói:</strong> Không tự động trừ tiền
            định kỳ; ngừng gia hạn không mất phí phạt. Gia hạn cùng hạng được cộng nối tiếp ngày;
            đổi hạng được lên lịch nối tiếp sau kỳ đã mua.
          </p>
          <p>
            <strong className="text-white">Chi phí bên thứ ba &amp; thuế:</strong> Không bao gồm
            ngân sách quảng cáo Meta/Google, tên miền riêng hoặc cước tin nhắn ZNS/ZBS/SMS.{' '}
            {LEGAL_ENTITY.pricingTaxNote ? (
              LEGAL_ENTITY.pricingTaxNote
            ) : (
              <>
                Xem quy định hóa đơn điện tử tại{' '}
                <Link
                  href="/payment-policy#5-hoa-don-gtgt"
                  className="text-orange-300 underline underline-offset-2"
                >
                  Chính sách thanh toán
                </Link>
                .
              </>
            )}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="pricing-support-title"
        className="flex flex-col justify-between space-y-4 rounded-2xl border border-teal-400/35 bg-[#10483C] p-5 text-white sm:p-6"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200">
            <Headphones className="h-4 w-4 shrink-0" />
            Thông tin hỗ trợ khách hàng &amp; Pháp lý
          </div>
          <h2 id="pricing-support-title" className="text-xl font-semibold text-white">
            Đầu mối hỗ trợ giao dịch &amp; khiếu nại
          </h2>
          <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0A3D31] p-4 text-xs leading-relaxed text-white/85 sm:text-sm">
            <p>
              <strong className="text-white">{LEGAL_ENTITY.companyName}</strong> (MST / MSDN:{' '}
              <strong className="text-white">{LEGAL_ENTITY.taxId}</strong>)
            </p>
            <p>
              Hotline hỗ trợ &amp; đối soát:{' '}
              <a
                href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
                className="font-semibold text-white underline underline-offset-2"
              >
                {LEGAL_ENTITY.phone}
              </a>
            </p>
            <p className="break-all sm:break-normal">
              Email hỗ trợ &amp; khiếu nại:{' '}
              <a
                href={`mailto:${LEGAL_ENTITY.email}`}
                className="font-semibold text-orange-300 underline underline-offset-2"
              >
                {LEGAL_ENTITY.email}
              </a>
            </p>
            <p>
              Thời gian hỗ trợ: <strong className="text-white">{LEGAL_ENTITY.supportHours}</strong>
            </p>
            <p>
              Thời hạn xử lý: Phản hồi ban đầu trong{' '}
              <strong className="text-white">24 giờ làm việc</strong>; đối soát sai sót{' '}
              <strong className="text-white">1–3 ngày làm việc</strong>; hoàn tiền đủ điều kiện{' '}
              <strong className="text-white">5–7 ngày làm việc</strong>.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0A3D31] p-4 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
            Bộ chính sách giao dịch thương mại điện tử công khai
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            <Link href="/terms" className="text-orange-300 hover:underline">
              Điều khoản sử dụng
            </Link>
            <Link href="/privacy" className="text-orange-300 hover:underline">
              Chính sách bảo mật
            </Link>
            <Link href="/payment-policy" className="text-orange-300 hover:underline">
              Chính sách thanh toán
            </Link>
            <Link href="/service-delivery-policy" className="text-orange-300 hover:underline">
              Cung cấp, gia hạn &amp; hủy gói
            </Link>
            <Link href="/refund-policy" className="text-orange-300 hover:underline">
              Chính sách hoàn tiền
            </Link>
            <Link href="/complaint-policy" className="text-orange-300 hover:underline">
              Giải quyết khiếu nại
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PaymentOrderLegalLinks() {
  return (
    <div
      data-payment-legal-links="1"
      className="space-y-1.5 rounded-lg border border-white/15 bg-white/5 p-3 text-xs leading-relaxed text-white/85"
    >
      <p>
        Trước khi thanh toán, vui lòng kiểm tra lại đúng mã đơn và tham khảo:{' '}
        <Link
          href="/terms"
          target="_blank"
          className="text-orange-300 underline underline-offset-2"
        >
          Điều khoản &amp; Điều kiện giao dịch
        </Link>
        ,{' '}
        <Link
          href="/payment-policy"
          target="_blank"
          className="text-orange-300 underline underline-offset-2"
        >
          Chính sách thanh toán
        </Link>
        ,{' '}
        <Link
          href="/service-delivery-policy"
          target="_blank"
          className="text-orange-300 underline underline-offset-2"
        >
          Cung cấp, gia hạn &amp; hủy gói
        </Link>{' '}
        và{' '}
        <Link
          href="/refund-policy"
          target="_blank"
          className="text-orange-300 underline underline-offset-2"
        >
          Chính sách hoàn tiền
        </Link>
        .
      </p>
      <p className="text-white/75">
        Hỗ trợ &amp; đối soát ({LEGAL_ENTITY.companyName} · MST {LEGAL_ENTITY.taxId}):{' '}
        <a
          href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
          className="font-medium text-white underline underline-offset-2"
        >
          {LEGAL_ENTITY.phone}
        </a>{' '}
        ·{' '}
        <a
          href={`mailto:${LEGAL_ENTITY.email}`}
          className="font-medium text-orange-300 underline underline-offset-2"
        >
          {LEGAL_ENTITY.email}
        </a>
      </p>
    </div>
  );
}
