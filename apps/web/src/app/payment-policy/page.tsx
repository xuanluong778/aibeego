import type { Metadata } from 'next';
import Link from 'next/link';
import { CreditCard, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/brand/brand-logo';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';

export const metadata: Metadata = {
  title: 'Chính sách thanh toán & kích hoạt dịch vụ | Ai Bee Go',
  description: `Chính sách thanh toán, đối soát VietQR/SePAY, kích hoạt gói phần mềm SaaS và xuất hóa đơn GTGT của ${LEGAL_ENTITY.companyName} (MST: ${LEGAL_ENTITY.taxId}).`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/payment-policy`,
  },
  robots: { index: true, follow: true },
};

const sections = [
  { id: '1-hinh-thuc-thanh-toan', title: '1. Hình thức thanh toán' },
  { id: '2-quy-trinh-kich-hoat', title: '2. Quy trình giao nhận & kích hoạt' },
  { id: '3-xu-ly-giao-dich-loi', title: '3. Xử lý giao dịch chậm hoặc sai nội dung' },
  { id: '4-hoa-don-gtgt', title: '4. Hóa đơn điện tử & chứng từ' },
  { id: '5-thong-tin-lien-he', title: '5. Đơn vị thu tiền & hỗ trợ' },
];

export default function PaymentPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex items-center justify-between py-4 px-4 sm:px-6">
          <BrandLogo size={32} wordmark="Ai Bee Go" wordmarkClassName="text-xl" />
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-sm font-medium text-muted-foreground hover:text-white transition-colors"
            >
              Trang chủ
            </Link>
            <Button
              variant="outline"
              className="border-white/20 bg-transparent text-white hover:bg-white/10"
              asChild
            >
              <Link href="/login">Đăng nhập</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-12 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <CreditCard className="h-4 w-4" />
            Giao dịch &amp; Thanh toán SaaS
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách thanh toán &amp; kích hoạt dịch vụ
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-2xl">
            Quy định rõ quy trình thanh toán gói cước, nạp AI Credit, thời gian kích hoạt tài khoản
            tự động và xuất hóa đơn điện tử tại nền tảng Ai Bee Go.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị vận hành: <strong>{LEGAL_ENTITY.companyName}</strong>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              MST: <strong>{LEGAL_ENTITY.taxId}</strong>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              Cập nhật: <strong>{LEGAL_ENTITY.updatedDateLabel}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-4">
          <aside className="lg:col-span-1 lg:sticky lg:top-24 lg:h-[fit-content] max-h-[80vh] overflow-y-auto pr-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white mb-4">
              Mục lục điều hướng
            </h2>
            <nav className="space-y-1">
              {sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="group flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-white/5 hover:text-white transition-all duration-200"
                >
                  <span className="truncate">{sec.title}</span>
                  <ChevronRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#F97316]" />
                </a>
              ))}
            </nav>
          </aside>

          <main className="lg:col-span-3 space-y-12 text-sm leading-relaxed text-white/90">
            <section id="1-hinh-thuc-thanh-toan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Hình thức thanh toán được chấp nhận
              </h2>
              <p>
                Tất cả các gói dịch vụ phần mềm (Basic, Pro, VIP) và gói AI Credit trên Ai Bee Go
                đều được niêm yết bằng đồng Việt Nam (VNĐ) tại trang{' '}
                <Link href="/pricing" className="text-[#F97316] hover:underline">
                  Bảng giá gói cước
                </Link>
                .
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Chuyển khoản ngân hàng qua mã VietQR động (đối soát SePAY):</strong> Khách
                  hàng quét mã QR hiển thị trực tiếp trên đơn hàng và giữ nguyên số tiền, nội dung
                  chuyển khoản do hệ thống sinh tự động.
                </li>
                <li>
                  <strong>Chuyển khoản theo hợp đồng B2B:</strong> Áp dụng cho tổ chức ký hợp đồng
                  riêng hoặc gia hạn gói doanh nghiệp theo báo giá trực tiếp với{' '}
                  {LEGAL_ENTITY.companyName}.
                </li>
                <li>
                  <strong>Không tự động trừ tiền định kỳ ngoài ý muốn:</strong> Hệ thống chỉ tạo đơn
                  VietQR khi bạn chủ động bấm đăng ký/gia hạn, không lưu thông tin thẻ thanh toán
                  quốc tế để tự động trừ tiền ngầm.
                </li>
              </ul>
            </section>

            <section id="2-quy-trinh-kich-hoat" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Quy trình giao nhận &amp; kích hoạt dịch vụ (SaaS)
              </h2>
              <p>
                Vì Ai Bee Go là dịch vụ phần mềm trực tuyến (SaaS), hệ thống không giao hàng vật lý
                mà cung cấp quyền truy cập trực tiếp qua tài khoản tổ chức đã đăng ký:
              </p>
              <ol className="list-decimal pl-5 space-y-2">
                <li>Khách hàng chọn gói dịch vụ hoặc số lượng AI Credit tại khu vực tài khoản.</li>
                <li>
                  Hệ thống tạo đơn hàng trạng thái <code>PENDING</code> kèm mã VietQR và thời hạn
                  hiệu lực.
                </li>
                <li>
                  Ngay khi giao dịch chuyển khoản thành công và đối soát tự động khớp đúng số tiền,
                  nội dung thanh toán, đơn hàng chuyển sang trạng thái <code>PAID</code> và{' '}
                  <strong>kích hoạt quyền gói/credit tức thì (thông thường trong 5–60 giây)</strong>
                  .
                </li>
                <li>
                  Trường hợp nâng/đổi hạng gói khi chu kỳ cũ vẫn còn hạn, phần gói mới sẽ được ghi
                  nhận lịch kích hoạt nối tiếp rõ ràng trên tài khoản của bạn.
                </li>
              </ol>
            </section>

            <section id="3-xu-ly-giao-dich-loi" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Xử lý đơn hàng chậm kích hoạt hoặc chuyển sai nội dung
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Nếu sau <strong>5 phút</strong> kể từ khi tài khoản ngân hàng đã trừ tiền nhưng
                  đơn hàng chưa tự chuyển sang <code>PAID</code>, hoặc chuyển nhầm số tiền/thiếu nội
                  dung khiến đơn chuyển sang trạng thái chờ rà soát (<code>REVIEW_REQUIRED</code>),
                  vui lòng gửi ảnh biên lai + mã đơn về email{' '}
                  <a
                    href={`mailto:${LEGAL_ENTITY.email}`}
                    className="text-[#F97316] hover:underline"
                  >
                    {LEGAL_ENTITY.email}
                  </a>{' '}
                  hoặc hotline <strong>{LEGAL_ENTITY.phone}</strong>.
                </li>
                <li>
                  Bộ phận kỹ thuật &amp; kế toán sẽ kiểm tra sao kê ngân hàng và kích hoạt bù hoặc
                  phối hợp hoàn trả trong vòng <strong>1–3 ngày làm việc</strong>.
                </li>
              </ul>
            </section>

            <section id="4-hoa-don-gtgt" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Xuất hóa đơn điện tử &amp; chứng từ
              </h2>
              <p>
                {LEGAL_ENTITY.companyName} (MST: <strong>{LEGAL_ENTITY.taxId}</strong>) hỗ trợ xuất
                hóa đơn điện tử theo quy định thuế hiện hành cho các giao dịch thanh toán hợp lệ.
                Quý doanh nghiệp cần lấy hóa đơn vui lòng cung cấp Tên đơn vị, Mã số thuế, Địa chỉ
                và Email nhận hóa đơn trong ngày phát sinh giao dịch qua kênh hỗ trợ chính thức.
              </p>
            </section>

            <section id="5-thong-tin-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Thông tin đơn vị vận hành &amp; thu tiền
              </h2>
              <LegalCompanyCard />
            </section>
          </main>
        </div>
      </div>

      <LegalFooter />
    </div>
  );
}
