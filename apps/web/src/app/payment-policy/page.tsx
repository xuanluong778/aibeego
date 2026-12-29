import type { Metadata } from 'next';
import Link from 'next/link';
import { CreditCard, ChevronRight } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

export const metadata: Metadata = {
  title: 'Chính sách thanh toán | Ai Bee Go',
  description: `Chính sách giá, phương thức thanh toán chuyển khoản VietQR/SePay, đối soát giao dịch và xuất hóa đơn điện tử của ${LEGAL_ENTITY.companyName} (MST: ${LEGAL_ENTITY.taxId}).`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/payment-policy`,
  },
  robots: { index: true, follow: true },
};

const sections = [
  { id: '1-nguyen-tac-gia', title: '1. Chính sách về giá & chi phí' },
  { id: '2-hinh-thuc-thanh-toan', title: '2. Phương thức thanh toán & Tài khoản thụ hưởng' },
  { id: '3-quy-trinh-thanh-toan', title: '3. Quy trình thanh toán & Đối soát tự động' },
  { id: '4-xu-ly-giao-dich-loi', title: '4. Xử lý giao dịch chậm hoặc sai nội dung' },
  { id: '5-hoa-don-gtgt', title: '5. Hóa đơn điện tử & Chứng từ' },
  { id: '6-thong-tin-lien-he', title: '6. Đơn vị thu tiền & Hỗ trợ thanh toán' },
];

export default function PaymentPolicyPage() {
  const bank = LEGAL_ENTITY.paymentBank;

  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <PublicPolicyHeader />

      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <CreditCard className="h-4 w-4" />
            Giao dịch &amp; Thanh toán trực tuyến
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách thanh toán
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-3xl">
            Quy định minh bạch về nguyên tắc niêm yết giá, các phương thức thanh toán được chấp
            nhận, thông tin tài khoản ngân hàng doanh nghiệp, cơ chế đối soát VietQR/SePay và xuất
            hóa đơn điện tử trên nền tảng{' '}
            <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (sản phẩm{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong>).
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị thụ hưởng: <strong className="text-white">{LEGAL_ENTITY.companyName}</strong>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              MSDN / MST: <strong className="text-white">{LEGAL_ENTITY.taxId}</strong>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              Cập nhật: <strong className="text-white">{LEGAL_ENTITY.updatedDateLabel}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10 sm:px-6 md:py-12">
        <details className="mb-8 rounded-lg border border-white/10 bg-card p-4 lg:hidden">
          <summary className="cursor-pointer text-sm font-bold uppercase tracking-wider text-white">
            Mục lục điều hướng ({sections.length} mục)
          </summary>
          <nav className="mt-3 space-y-1">
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-muted-foreground hover:bg-white/5 hover:text-white"
              >
                <span>{sec.title}</span>
                <ChevronRight className="h-3 w-3 shrink-0 text-[#F97316]" />
              </a>
            ))}
          </nav>
        </details>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-4 lg:gap-12">
          <aside className="hidden lg:block lg:col-span-1 lg:sticky lg:top-24 lg:h-[fit-content] max-h-[80vh] overflow-y-auto pr-2">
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

          <main className="lg:col-span-3 space-y-12 text-sm leading-relaxed text-white/90 min-w-0">
            <section id="1-nguyen-tac-gia" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Chính sách về giá và minh bạch chi phí (Điều 8 Nghị định 248/2026/NĐ-CP)
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Đồng tiền niêm yết:</strong> Toàn bộ giá các gói dịch vụ phần mềm (Basic,
                  Pro, VIP theo kỳ hạn 1, 6, 12 tháng) và các gói bổ sung AI Credit đều được niêm
                  yết công khai bằng <strong>Đồng Việt Nam (VNĐ)</strong> tại trang{' '}
                  <Link href="/pricing" className="text-[#F97316] hover:underline">
                    Bảng giá dịch vụ (/pricing)
                  </Link>{' '}
                  mà không yêu cầu người xem phải đăng nhập trước.
                </li>
                <li>
                  <strong>Phí vận chuyển / giao hàng:</strong> <strong>0 VNĐ</strong> (Không phát
                  sinh phí vận chuyển hay phụ phí giao nhận do dịch vụ được cung ứng trực tuyến 100%
                  dưới dạng phần mềm SaaS).
                </li>
                <li>
                  <strong>Phí cổng thanh toán trên nền tảng:</strong> Chúng tôi không thu thêm phụ
                  phí xử lý giao dịch đối với khách hàng khi thanh toán qua mã VietQR (phí chuyển
                  khoản liên ngân hàng, nếu có, áp dụng theo biểu phí riêng của ngân hàng phía người
                  chuyển).
                </li>
                <li>
                  <strong>Chi phí dịch vụ bên thứ ba độc lập:</strong> Giá gói phần mềm không bao
                  gồm ngân sách chạy quảng cáo trả cho Meta/Google, phí đăng ký tên miền riêng hoặc
                  cước tin nhắn ZNS/ZBS/SMS trả cho nhà mạng/Zalo.
                </li>
                {LEGAL_ENTITY.pricingTaxNote ? (
                  <li>
                    <strong>Thuế GTGT:</strong> {LEGAL_ENTITY.pricingTaxNote}
                  </li>
                ) : (
                  <li>
                    <strong>Thuế và hóa đơn:</strong> Số tiền thanh toán hiển thị trên đơn hàng là
                    tổng số tiền khách hàng thanh toán cho gói dịch vụ đã chọn trên hệ thống; việc
                    kê khai thuế và xuất hóa đơn điện tử thực hiện theo quy định pháp luật thuế hiện
                    hành tại Mục 5 dưới đây.
                  </li>
                )}
              </ul>
            </section>

            <section id="2-hinh-thuc-thanh-toan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Phương thức thanh toán và thông tin tài khoản thụ hưởng chính thức
              </h2>
              <p>
                Nền tảng chấp nhận các phương thức thanh toán không dùng tiền mặt an toàn, minh bạch
                sau đây:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>
                    Phương thức 1 — Chuyển khoản ngân hàng qua mã VietQR động (tự động đối soát qua
                    SePay):
                  </strong>{' '}
                  Khách hàng dùng ứng dụng Mobile Banking của bất kỳ ngân hàng nào tại Việt Nam hỗ
                  trợ chuẩn Napas/VietQR để quét mã QR hiển thị trực tiếp trên đơn hàng. Đơn vị hỗ
                  trợ kết nối thông báo biến động giao dịch tự động là cổng đối soát{' '}
                  <strong>SePay</strong>; tiền thanh toán được chuyển trực tiếp vào tài khoản ngân
                  hàng doanh nghiệp của {LEGAL_ENTITY.companyName}.
                </li>
                <li>
                  <strong>
                    Phương thức 2 — Chuyển khoản ngân hàng theo hợp đồng / báo giá B2B:
                  </strong>{' '}
                  Áp dụng cho doanh nghiệp, chuỗi cơ sở ký hợp đồng dịch vụ riêng với{' '}
                  {LEGAL_ENTITY.companyName}.
                </li>
              </ul>

              <div className="rounded-lg border border-white/10 bg-card p-5 space-y-2 not-prose">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                  Tài khoản ngân hàng thụ hưởng duy nhất trên hệ thống đặt hàng trực tuyến
                </p>
                <div className="grid gap-2 text-xs sm:grid-cols-2 sm:text-sm">
                  <div>
                    <span className="text-muted-foreground">Chủ tài khoản:</span>{' '}
                    <strong className="text-white">{bank.accountName}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Ngân hàng:</span>{' '}
                    <strong className="text-white">{bank.bankName}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Số tài khoản:</span>{' '}
                    <strong className="font-mono text-white">{bank.accountNumber}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Định dạng nội dung CK:</span>{' '}
                    <strong className="font-mono text-emerald-300">{bank.orderPrefix}xxxxxx</strong>{' '}
                    <span className="text-muted-foreground">(sinh tự động theo từng đơn)</span>
                  </div>
                </div>
              </div>

              <p>
                <strong>Cam kết an toàn thẻ &amp; không tự động trừ tiền ngầm:</strong> Hệ thống{' '}
                <strong>không thu thập, không lưu trữ</strong> số thẻ tín dụng/thẻ ghi nợ quốc tế
                (CVV/CVC) của khách hàng và <strong>không tự động khấu trừ tiền định kỳ</strong> khi
                chưa có thao tác tạo đơn và xác nhận chuyển khoản chủ động từ khách hàng.
              </p>
            </section>

            <section id="3-quy-trinh-thanh-toan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Quy trình đặt mua, kiểm tra đơn hàng và đối soát kích hoạt
              </h2>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Chọn gói dịch vụ:</strong> Khách hàng chọn gói phần mềm hoặc gói AI Credit
                  tại trang{' '}
                  <Link href="/pricing" className="text-[#F97316] hover:underline">
                    Bảng giá
                  </Link>{' '}
                  hoặc trang Quản lý Credit sau khi đăng nhập tài khoản Tổ chức.
                </li>
                <li>
                  <strong>Kiểm tra thông tin trước khi thanh toán:</strong> Hệ thống khởi tạo đơn
                  hàng ở trạng thái chờ thanh toán (<code>PENDING</code>) có hiệu lực trong{' '}
                  <strong>{bank.orderTtlMinutes} phút</strong>, hiển thị rõ mã đơn, tên gói, số tiền
                  VNĐ, tài khoản thụ hưởng và mã VietQR. Ở bước này, khách hàng có toàn quyền kiểm
                  tra lại và bấm <strong>Hủy đơn</strong> ngay trên màn hình nếu muốn đổi gói khác.
                </li>
                <li>
                  <strong>Thực hiện chuyển khoản:</strong> Khách hàng quét mã VietQR hoặc chuyển
                  khoản giữ nguyên chính xác <strong>số tiền</strong> và{' '}
                  <strong>mã nội dung chuyển khoản ({bank.orderPrefix}xxxxxx)</strong>.
                </li>
                <li>
                  <strong>Đối soát &amp; kích hoạt tự động:</strong> Ngay khi ngân hàng ghi nhận
                  giao dịch thành công và đối soát khớp mã đơn, trạng thái đơn chuyển sang{' '}
                  <code>PAID</code>, hệ thống kích hoạt quyền sử dụng gói/cộng AI Credit tự động
                  (thông thường trong vòng <strong>5–60 giây</strong>) và gửi thông báo xác nhận tới
                  email tài khoản. Chi tiết về bàn giao, gia hạn và hủy gói xem tại{' '}
                  <Link href="/service-delivery-policy" className="text-[#F97316] hover:underline">
                    Chính sách cung cấp dịch vụ, gia hạn &amp; hủy gói
                  </Link>
                  .
                </li>
              </ol>
            </section>

            <section id="4-xu-ly-giao-dich-loi" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Xử lý đơn hàng chậm kích hoạt, hết hạn QR hoặc chuyển sai nội dung
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Nếu khách hàng chuyển thiếu/dư số tiền, ghi sai mã đơn hàng hoặc chuyển khoản sau
                  khi mã đơn đã quá {bank.orderTtlMinutes} phút, hệ thống tự động đánh dấu giao dịch
                  vào trạng thái cần rà soát bảo vệ (<code>REVIEW_REQUIRED</code>) để ngăn thất lạc
                  giao dịch.
                </li>
                <li>
                  Nếu sau <strong>5 phút</strong> kể từ khi tài khoản ngân hàng đã trừ tiền nhưng
                  gói dịch vụ chưa tự kích hoạt, khách hàng vui lòng gửi ảnh chụp biên lai giao dịch
                  kèm mã đơn/email đăng ký tới{' '}
                  <a
                    href={`mailto:${LEGAL_ENTITY.email}`}
                    className="text-[#F97316] hover:underline"
                  >
                    {LEGAL_ENTITY.email}
                  </a>{' '}
                  hoặc hotline <strong>{LEGAL_ENTITY.phone}</strong>.
                </li>
                <li>
                  Bộ phận kế toán &amp; kỹ thuật sẽ đối chiếu sao kê ngân hàng và hỗ trợ kích hoạt
                  bù hoặc hoàn trả khoản tiền chuyển dư/chuyển nhầm trong vòng{' '}
                  <strong>1–3 ngày làm việc</strong> (hoàn tiền thực hiện theo{' '}
                  <Link href="/refund-policy" className="text-[#F97316] hover:underline">
                    Chính sách hoàn tiền
                  </Link>
                  ).
                </li>
              </ul>
            </section>

            <section id="5-hoa-don-gtgt" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Xuất hóa đơn điện tử và chứng từ thanh toán
              </h2>
              <p>
                <strong>{LEGAL_ENTITY.companyName}</strong> (Mã số thuế:{' '}
                <strong>{LEGAL_ENTITY.taxId}</strong>) thực hiện xuất hóa đơn điện tử hợp pháp theo
                quy định của pháp luật thuế Việt Nam cho các giao dịch mua gói dịch vụ hợp lệ. Quý
                khách hàng/doanh nghiệp có nhu cầu nhận hóa đơn điện tử vui lòng gửi thông tin xuất
                hóa đơn (Tên đơn vị, Mã số thuế, Địa chỉ đăng ký kinh doanh, Mã đơn thanh toán và
                Email nhận hóa đơn) ngay trong ngày phát sinh giao dịch qua email{' '}
                <a href={`mailto:${LEGAL_ENTITY.email}`} className="text-[#F97316] hover:underline">
                  {LEGAL_ENTITY.email}
                </a>
                .
              </p>
            </section>

            <section id="6-thong-tin-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                6. Thông tin đơn vị vận hành và thu tiền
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
