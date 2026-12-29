import type { Metadata } from 'next';
import Link from 'next/link';
import { RotateCcw, ChevronRight } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

export const metadata: Metadata = {
  title: 'Chính sách hoàn tiền | Ai Bee Go',
  description: `Chính sách hoàn tiền, điều kiện áp dụng, phương thức và thời hạn hoàn trả giao dịch phần mềm SaaS của ${LEGAL_ENTITY.companyName} (MST: ${LEGAL_ENTITY.taxId}).`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/refund-policy`,
  },
  robots: { index: true, follow: true },
};

const sections = [
  { id: '1-nguyen-tac-chung', title: '1. Nguyên tắc chung & Hủy đơn chờ' },
  { id: '2-dieu-kien-hoan-tien', title: '2. Các trường hợp được hoàn tiền' },
  { id: '3-truong-hop-khong-hoan', title: '3. Trường hợp không áp dụng hoàn tiền' },
  { id: '4-quy-trinh-thoi-han-hoan', title: '4. Quy trình, phương thức & thời hạn hoàn tiền' },
  { id: '5-lien-he', title: '5. Khiếu nại & Đầu mối tiếp nhận' },
];

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <PublicPolicyHeader />

      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <RotateCcw className="h-4 w-4" />
            Bảo vệ quyền lợi khách hàng
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách hoàn tiền
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-3xl">
            Quy định chi tiết điều kiện áp dụng hoàn tiền, các trường hợp loại trừ, phương thức hoàn
            trả, phân định chi phí và thời hạn xử lý đối với dịch vụ phần mềm trực tuyến trên nền
            tảng <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (sản phẩm{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong>).
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị vận hành: <strong className="text-white">{LEGAL_ENTITY.companyName}</strong>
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
            <section id="1-nguyen-tac-chung" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Nguyên tắc chung (Đặc thù dịch vụ phần mềm SaaS không đổi trả hàng vật lý)
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Do sản phẩm trên nền tảng là quyền truy cập dịch vụ phần mềm trực tuyến (SaaS) và
                  hạn mức sử dụng AI Credit được kích hoạt tức thì trên tài khoản, nền tảng không áp
                  dụng hình thức <em>&ldquo;thu hồi/đổi trả hàng hóa vật lý&rdquo;</em> mà áp dụng
                  cơ chế <strong>dùng thử miễn phí trước khi mua</strong>,{' '}
                  <strong>hủy đơn chờ miễn phí</strong> và <strong>hoàn tiền qua ngân hàng</strong>{' '}
                  trong các trường hợp quy định tại Mục 2.
                </li>
                <li>
                  Khách hàng được quyền bấm <strong>Hủy đơn</strong> bất kỳ lúc nào đối với đơn đang
                  ở trạng thái chờ thanh toán (<code>PENDING</code>) và được quyền ngừng gia hạn kỳ
                  tiếp theo mà không mất phí phạt (chi tiết xem tại{' '}
                  <Link href="/service-delivery-policy" className="text-[#F97316] hover:underline">
                    Chính sách cung cấp dịch vụ, gia hạn &amp; hủy gói
                  </Link>
                  ).
                </li>
              </ul>
            </section>

            <section id="2-dieu-kien-hoan-tien" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Các trường hợp được hoàn tiền
              </h2>
              <p>
                <strong>{LEGAL_ENTITY.companyName}</strong> cam kết hoàn tiền cho khách hàng trong
                các trường hợp sau:
              </p>
              <ul className="list-disc pl-5 space-y-2.5">
                <li>
                  <strong>
                    Thanh toán trùng lặp hoặc chuyển nhầm dư tiền (Hoàn 100% khoản dư):
                  </strong>{' '}
                  Khách hàng chuyển khoản từ hai lần trở lên cho cùng một đơn hàng hoặc chuyển số
                  tiền lớn hơn giá trị đơn hàng đã niêm yết (trừ trường hợp khách hàng đề nghị bằng
                  văn bản dùng khoản dư để cấn trừ/gia hạn kỳ tiếp theo).
                </li>
                <li>
                  <strong>Đơn đã trừ tiền nhưng không thể kích hoạt dịch vụ (Hoàn 100%):</strong>{' '}
                  Tài khoản ngân hàng của khách hàng đã trừ tiền và ghi nhận vào tài khoản của{' '}
                  {LEGAL_ENTITY.companyName}, nhưng gói dịch vụ ngừng cung cấp hoặc hệ thống không
                  thể cấp quyền truy cập đúng gói đã đặt mua.
                </li>
                <li>
                  <strong>
                    Lỗi kỹ thuật nghiêm trọng từ hệ thống Ai Bee Go (Hoàn theo tỷ lệ hoặc bù thời
                    gian):
                  </strong>{' '}
                  Hệ thống bị gián đoạn kéo dài quá <strong>72 giờ liên tục</strong> do lỗi từ phía
                  chúng tôi mà không khắc phục được, khiến khách hàng không thể sử dụng các tính
                  năng cốt lõi thuộc gói đã mua. Khách hàng được quyền lựa chọn gia hạn bù thời gian
                  tương ứng hoặc nhận hoàn tiền theo tỷ lệ thời gian sử dụng còn lại chưa dùng của
                  chu kỳ đó.
                </li>
              </ul>
            </section>

            <section id="3-truong-hop-khong-hoan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Các trường hợp không áp dụng hoàn tiền
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Gói dịch vụ hoặc gói AI Credit đã được kích hoạt đúng theo đơn đặt hàng của khách
                  hàng và hệ thống vẫn vận hành bình thường, khách hàng thay đổi nhu cầu chủ quan
                  trong kỳ hạn đang sử dụng (trừ các trường hợp nêu tại Mục 2).
                </li>
                <li>
                  Số dư AI Credit chưa sử dụng hết: AI Credit là đơn vị hạn mức sử dụng tính năng
                  phần mềm nội bộ, không có giá trị quy đổi ngược thành tiền mặt.
                </li>
                <li>
                  Tài khoản Tổ chức bị tạm khóa hoặc chấm dứt do vi phạm nghiêm trọng{' '}
                  <Link href="/terms" className="text-[#F97316] hover:underline">
                    Điều khoản dịch vụ
                  </Link>{' '}
                  (spam hàng loạt trái phép, phát tán nội dung vi phạm pháp luật, lạm dụng
                  trial/affiliate, tấn công kỹ thuật vào hệ thống).
                </li>
                <li>
                  Sự cố hoặc giới hạn phát sinh từ sự thay đổi chính sách/API của nền tảng bên thứ
                  ba độc lập (Meta/Facebook, Zalo, Google, WordPress/Haravan) hoặc do tài khoản mạng
                  xã hội của khách hàng bị nền tảng bên thứ ba khóa vì vi phạm tiêu chuẩn cộng đồng
                  của họ.
                </li>
              </ul>
            </section>

            <section id="4-quy-trinh-thoi-han-hoan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Thời hạn tiếp nhận, quy trình xử lý và phân định chi phí hoàn tiền
              </h2>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Thời hạn gửi yêu cầu:</strong> Khách hàng gửi yêu cầu hoàn tiền trong vòng{' '}
                  <strong>07 ngày làm việc</strong> kể từ ngày phát sinh giao dịch chuyển nhầm/trùng
                  hoặc kể từ thời điểm ghi nhận sự cố kỹ thuật đủ điều kiện hoàn tiền.
                </li>
                <li>
                  <strong>Hồ sơ cần cung cấp:</strong> Mã đơn hàng (<code>MKTAxxxxxx</code>), email
                  đăng ký tài khoản, chứng từ/ảnh chụp ủy nhiệm chi chuyển khoản thành công và thông
                  tin tài khoản ngân hàng nhận tiền hoàn trả (ưu tiên trùng chủ tài khoản đã
                  chuyển).
                </li>
                <li>
                  <strong>Thời gian xác minh &amp; hoàn trả:</strong> Xác nhận tiếp nhận trong{' '}
                  <strong>24 giờ làm việc</strong>; đối chiếu sao kê kế toán và thực hiện chuyển
                  khoản hoàn tiền trong vòng <strong>5–7 ngày làm việc</strong> kể từ khi hai bên
                  xác nhận đầy đủ thông tin tài khoản nhận hoàn trả (nếu đã xuất hóa đơn điện tử,
                  hai bên phối hợp lập biên bản/hóa đơn điều chỉnh hoặc thu hồi theo đúng quy định
                  thuế).
                </li>
                <li>
                  <strong>Phương thức &amp; chi phí chuyển khoản hoàn tiền:</strong> Hoàn tiền 100%
                  qua chuyển khoản ngân hàng VNĐ. Trường hợp hoàn tiền do lỗi hệ thống của{' '}
                  {LEGAL_ENTITY.companyName}, chúng tôi chịu toàn bộ phí chuyển khoản ngân hàng.
                  Trường hợp hoàn tiền do khách hàng chuyển nhầm/chuyển trùng từ phía khách hàng,
                  phí chuyển khoản liên ngân hàng thực tế (nếu ngân hàng thu) được khấu trừ theo
                  biểu phí ngân hàng (thông thường miễn phí qua chuyển khoản nhanh Napas 247).
                </li>
              </ol>
            </section>

            <section id="5-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Quy trình khiếu nại &amp; Đầu mối tiếp nhận chính thức
              </h2>
              <p>
                Trường hợp khách hàng chưa đồng ý với kết quả đối soát hoặc tiến độ hoàn tiền, khách
                hàng có quyền gửi khiếu nại để được rà soát cấp quản lý theo{' '}
                <Link href="/complaint-policy" className="text-[#F97316] hover:underline">
                  Chính sách giải quyết phản ánh, khiếu nại (/complaint-policy)
                </Link>{' '}
                hoặc liên hệ trực tiếp đầu mối pháp nhân dưới đây:
              </p>
              <LegalCompanyCard />
            </section>
          </main>
        </div>
      </div>

      <LegalFooter />
    </div>
  );
}
