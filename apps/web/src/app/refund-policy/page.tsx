import type { Metadata } from 'next';
import Link from 'next/link';
import { RotateCcw, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/brand/brand-logo';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';

export const metadata: Metadata = {
  title: 'Chính sách hủy gói, hoàn tiền & khiếu nại | Ai Bee Go',
  description: `Quy định hủy gia hạn gói SaaS, hoàn tiền do lỗi kỹ thuật/chuyển nhầm và quy trình giải quyết khiếu nại của ${LEGAL_ENTITY.companyName} (MST: ${LEGAL_ENTITY.taxId}).`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/refund-policy`,
  },
  robots: { index: true, follow: true },
};

const sections = [
  { id: '1-huy-goi-dich-vu', title: '1. Hủy gói & ngừng gia hạn' },
  { id: '2-dieu-kien-hoan-tien', title: '2. Điều kiện xem xét hoàn tiền' },
  { id: '3-truong-hop-khong-hoan', title: '3. Trường hợp không áp dụng hoàn tiền' },
  { id: '4-quy-trinh-khieu-nai', title: '4. Quy trình tiếp nhận & giải quyết khiếu nại' },
  { id: '5-lien-he', title: '5. Đầu mối tiếp nhận' },
];

export default function RefundPolicyPage() {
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
            <RotateCcw className="h-4 w-4" />
            Bảo vệ quyền lợi khách hàng
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách hủy gói, hoàn tiền &amp; khiếu nại
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-2xl">
            Minh bạch quy định ngưng sử dụng dịch vụ, các tình huống được hoàn tiền và thời hạn xử
            lý khiếu nại phát sinh trên nền tảng Ai Bee Go.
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
            <section id="1-huy-goi-dich-vu" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Quy định hủy đơn &amp; ngừng gia hạn gói dịch vụ
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Với đơn hàng ở trạng thái chờ thanh toán (<code>PENDING</code>), khách hàng có thể
                  bấm hủy đơn bất kỳ lúc nào trước khi chuyển khoản.
                </li>
                <li>
                  Khách hàng có quyền dùng thử (Trial) và chủ động ngừng tiếp tục gia hạn khi hết
                  chu kỳ sử dụng mà không phát sinh phí phạt chấm dứt hợp đồng.
                </li>
                <li>
                  Nếu cần ngừng toàn bộ tài khoản và yêu cầu xóa dữ liệu cá nhân trước khi hết hạn,
                  vui lòng gửi yêu cầu theo hướng dẫn tại{' '}
                  <Link href="/privacy" className="text-[#F97316] hover:underline">
                    Chính sách bảo mật
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <section id="2-dieu-kien-hoan-tien" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Các trường hợp được xem xét hoàn tiền
              </h2>
              <p>
                {LEGAL_ENTITY.companyName} áp dụng hoàn trả 100% số tiền dư hoặc khoản thanh toán
                sai sót qua chuyển khoản ngân hàng trong các trường hợp sau:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Thanh toán trùng lặp hoặc chuyển nhầm dư tiền:</strong> Khách hàng chuyển
                  khoản hai lần cho cùng một đơn hàng hoặc chuyển dư so với giá trị đơn hàng đã niêm
                  yết.
                </li>
                <li>
                  <strong>Lỗi kỹ thuật nghiêm trọng từ hệ thống Ai Bee Go:</strong> Hệ thống bị gián
                  đoạn kéo dài quá 72 giờ liên tục mà chúng tôi không khắc phục được khiến khách
                  hàng không thể sử dụng tính năng chính trong gói đã mua (hoàn theo tỷ lệ thời gian
                  còn lại hoặc gia hạn bù tương ứng theo thỏa thuận).
                </li>
                <li>
                  <strong>Đơn đã trừ tiền nhưng dịch vụ không thể kích hoạt</strong> do sai lệch dữ
                  liệu đối soát ngân hàng hoặc sản phẩm ngừng cung cấp.
                </li>
              </ul>
              <p className="text-xs text-muted-foreground">
                Thời gian thực hiện hoàn tiền: trong vòng <strong>5–7 ngày làm việc</strong> kể từ
                khi hai bên xác nhận đầy đủ chứng từ chuyển khoản và tài khoản nhận hoàn trả.
              </p>
            </section>

            <section id="3-truong-hop-khong-hoan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Trường hợp không áp dụng hoàn tiền
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Gói cước hoặc lượng AI Credit đã được kích hoạt và tiêu dùng hợp lệ một phần/toàn
                  bộ theo lựa chọn của khách hàng, trừ trường hợp lỗi hệ thống nêu tại Mục 2.
                </li>
                <li>
                  Tài khoản bị tạm khóa hoặc chấm dứt do vi phạm nghiêm trọng{' '}
                  <Link href="/terms" className="text-[#F97316] hover:underline">
                    Điều khoản dịch vụ
                  </Link>{' '}
                  (spam hàng loạt trái phép, giả mạo danh tính, lạm dụng trial/affiliate, tấn công
                  hệ thống).
                </li>
                <li>
                  Gián đoạn phát sinh do chính sách hoặc sự cố từ nền tảng thứ ba (Meta/Facebook,
                  Zalo, Google, WordPress/Haravan) hoặc tài khoản của khách hàng bị nền tảng thứ ba
                  thu hồi quyền do vi phạm quy định riêng của họ.
                </li>
              </ul>
            </section>

            <section id="4-quy-trinh-khieu-nai" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Quy trình tiếp nhận &amp; giải quyết khiếu nại
              </h2>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Bước 1 — Gửi phản ánh:</strong> Khách hàng gửi mã đơn hàng, email đăng ký
                  và mô tả/ảnh chụp vấn đề về email{' '}
                  <a
                    href={`mailto:${LEGAL_ENTITY.email}`}
                    className="text-[#F97316] hover:underline"
                  >
                    {LEGAL_ENTITY.email}
                  </a>{' '}
                  hoặc gọi <strong>{LEGAL_ENTITY.phone}</strong>.
                </li>
                <li>
                  <strong>Bước 2 — Tiếp nhận &amp; xác minh:</strong> Bộ phận hỗ trợ phản hồi xác
                  nhận tiếp nhận trong vòng <strong>24 giờ làm việc</strong>.
                </li>
                <li>
                  <strong>Bước 3 — Xử lý &amp; phản hồi kết quả:</strong> Giải quyết dứt điểm và
                  thông báo phương án xử lý/hoàn tiền trong <strong>3–7 ngày làm việc</strong>.
                  Trường hợp không đạt thỏa thuận, tranh chấp được giải quyết theo pháp luật Việt
                  Nam tại Tòa án có thẩm quyền tại TP. Hồ Chí Minh.
                </li>
              </ol>
            </section>

            <section id="5-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Đầu mối tiếp nhận hỗ trợ &amp; khiếu nại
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
