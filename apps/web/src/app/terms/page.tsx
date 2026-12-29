import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, ChevronRight } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

const SITE_URL = LEGAL_ENTITY.siteUrl;

export const metadata: Metadata = {
  title: 'Điều khoản dịch vụ & Điều kiện giao dịch chung | Ai Bee Go',
  description:
    'Điều khoản sử dụng, điều kiện giao dịch chung và quy trình giao kết hợp đồng trực tuyến trên nền tảng Ai Bee Go / MarketingAutoAZ - Vận hành bởi CÔNG TY TNHH THẾ GIỚI DIGI.',
  alternates: {
    canonical: `${SITE_URL}/terms`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'Điều khoản dịch vụ | Ai Bee Go',
    description:
      'Điều khoản dịch vụ và điều kiện giao dịch chung trên nền tảng Ai Bee Go - Vận hành bởi CÔNG TY TNHH THẾ GIỚI DIGI.',
    url: `${SITE_URL}/terms`,
    siteName: 'Ai Bee Go',
    type: 'website',
    locale: 'vi_VN',
    images: [{ url: `${SITE_URL}/brand/logo.png`, width: 1024, height: 1024, alt: 'Ai Bee Go' }],
  },
};

const sections = [
  { id: '1-chap-nhan-dieu-khoan', title: '1. Phạm vi & Chấp nhận điều khoản' },
  { id: '2-tai-khoan-bao-mat', title: '2. Tài khoản & Bảo mật' },
  { id: '3-goi-dich-vu-thanh-toan', title: '3. Gói dịch vụ, Giao kết & Thanh toán' },
  { id: '4-trach-nhiem-content-ai', title: '4. Trách nhiệm nội dung AI' },
  { id: '5-ket-noi-ben-thu-ba', title: '5. Kết nối bên thứ ba' },
  { id: '6-dang-bai-chong-spam', title: '6. Đăng bài & Chống Spam' },
  { id: '7-hanh-vi-bi-cam-lam-dung', title: '7. Hành vi bị cấm & Lạm dụng' },
  { id: '8-so-huu-tri-tue', title: '8. Quyền sở hữu trí tuệ' },
  { id: '9-du-lieu-quyen-rieng-tu', title: '9. Dữ liệu & Lưu trữ giao dịch' },
  { id: '10-tam-khoa-cham-dut', title: '10. Tạm khóa & Chấm dứt' },
  { id: '11-gioi-han-trach-nhiem', title: '11. Giới hạn trách nhiệm' },
  { id: '12-thay-doi-dieu-khoan', title: '12. Thay đổi điều khoản' },
  { id: '13-phap-luat-tranh-chap', title: '13. Luật áp dụng & Tranh chấp' },
  { id: '14-thong-tin-lien-he', title: '14. Thông tin liên hệ' },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <PublicPolicyHeader />

      {/* Main Hero Section */}
      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <FileText className="h-4 w-4" />
            Văn bản pháp lý &amp; Điều kiện giao dịch chung
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Điều khoản dịch vụ
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-3xl">
            Văn bản này quy định điều khoản sử dụng và điều kiện giao dịch chung áp dụng cho khách
            hàng truy cập, đăng ký tài khoản và đặt mua gói phần mềm trực tuyến trên nền tảng{' '}
            <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (sản phẩm{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong>).
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị chủ quản: <strong className="text-white">{LEGAL_ENTITY.companyName}</strong>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              MSDN / MST: <strong className="text-white">{LEGAL_ENTITY.taxId}</strong>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              Cập nhật gần nhất:{' '}
              <strong className="text-white">{LEGAL_ENTITY.updatedDateLabel}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Content Section */}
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
          {/* Sidebar - Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-1 lg:sticky lg:top-24 lg:h-[fit-content] max-h-[80vh] overflow-y-auto pr-2 scrollbar-thin">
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

          {/* Document Content */}
          <main className="lg:col-span-3 space-y-12 text-sm leading-relaxed text-white/90 min-w-0">
            {/* Section 1 */}
            <section id="1-chap-nhan-dieu-khoan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Mô hình nền tảng, phạm vi áp dụng và chấp nhận điều khoản
              </h2>
              <p>
                Website <strong>{LEGAL_ENTITY.ecommerceDomain}</strong> (cùng hệ thống ứng dụng sản
                phẩm <strong>{LEGAL_ENTITY.brandName}</strong> tại{' '}
                <strong>{LEGAL_ENTITY.productDomain}</strong>) là{' '}
                <strong>nền tảng thương mại điện tử kinh doanh trực tiếp</strong> thuộc sở hữu và
                vận hành trực tiếp bởi <strong>{LEGAL_ENTITY.companyName}</strong> (Mã số doanh
                nghiệp / MST: <strong>{LEGAL_ENTITY.taxId}</strong>). Nền tảng chỉ cung ứng trực
                tiếp các gói phần mềm SaaS và gói hạn mức AI Credit của chính{' '}
                {LEGAL_ENTITY.companyName}, không phải sàn giao dịch thương mại điện tử trung gian
                và không cho phép thương nhân, tổ chức, cá nhân thứ ba mở gian hàng kinh doanh trên
                hệ thống.
              </p>
              <p>
                Bằng việc đăng ký tài khoản, truy cập hoặc đặt mua bất kỳ gói dịch vụ nào trên nền
                tảng, bạn xác nhận đã đọc, hiểu và đồng ý chịu sự ràng buộc bởi Điều khoản dịch vụ
                này cùng bộ chính sách giao dịch công khai gồm:{' '}
                <Link href="/privacy" className="text-[#F97316] hover:underline">
                  Chính sách bảo mật
                </Link>
                ,{' '}
                <Link href="/service-delivery-policy" className="text-[#F97316] hover:underline">
                  Chính sách cung cấp dịch vụ, gia hạn &amp; hủy gói
                </Link>
                ,{' '}
                <Link href="/payment-policy" className="text-[#F97316] hover:underline">
                  Chính sách thanh toán
                </Link>
                ,{' '}
                <Link href="/refund-policy" className="text-[#F97316] hover:underline">
                  Chính sách hoàn tiền
                </Link>{' '}
                và{' '}
                <Link href="/complaint-policy" className="text-[#F97316] hover:underline">
                  Chính sách giải quyết khiếu nại
                </Link>
                .
              </p>
              <p>
                Nếu bạn không đồng ý với bất kỳ phần nào trong các điều khoản này, vui lòng không
                đăng ký hoặc ngừng sử dụng dịch vụ ngay lập tức.
              </p>
            </section>

            {/* Section 2 */}
            <section id="2-tai-khoan-bao-mat" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Tài khoản, tổ chức (organization) và bảo mật đăng nhập
              </h2>
              <p>
                Khách hàng đăng ký sử dụng dịch vụ là tổ chức, doanh nghiệp, hộ kinh doanh hoặc cá
                nhân có đầy đủ năng lực hành vi dân sự theo quy định của pháp luật Việt Nam. Mỗi tài
                khoản quản trị được gắn với một Tổ chức (Organization) đóng vai trò là không gian
                làm việc độc lập, được cách ly dữ liệu theo mã định danh tổ chức.
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Bạn cam kết cung cấp thông tin đăng ký trung thực, chính xác, đầy đủ (họ tên,
                  email xác thực OTP, tên doanh nghiệp/tổ chức) và cập nhật kịp thời khi thay đổi.
                </li>
                <li>
                  Bạn tự chịu trách nhiệm bảo mật thông tin đăng nhập, mật khẩu, phiên thiết bị và
                  các mã kết nối tích hợp trong phạm vi Tổ chức của mình.
                </li>
                <li>
                  Bạn chịu hoàn toàn trách nhiệm pháp lý đối với tất cả các hoạt động diễn ra dưới
                  tài khoản hoặc trong không gian Tổ chức của bạn.
                </li>
                <li>
                  Trường hợp phát hiện dấu hiệu truy cập trái phép, bạn có thể thu hồi phiên đăng
                  nhập trong mục <strong>Cài đặt → Bảo mật &amp; phiên đăng nhập</strong> và thông
                  báo ngay cho bộ phận hỗ trợ của chúng tôi.
                </li>
              </ul>
            </section>

            {/* Section 3 */}
            <section id="3-goi-dich-vu-thanh-toan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Gói dịch vụ, quy trình giao kết hợp đồng trực tuyến, dùng thử và AI Credit
              </h2>
              <p>
                Ai Bee Go cung cấp các gói phần mềm trả phí theo kỳ hạn cố định (1 tháng, 6 tháng,
                12 tháng) và các gói bổ sung hạn mức AI Credit, được công khai giá bằng Đồng Việt
                Nam (VNĐ) tại trang{' '}
                <Link href="/pricing" className="text-[#F97316] hover:underline">
                  Bảng giá dịch vụ
                </Link>
                .
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Minh bạch hiển thị dịch vụ:</strong> Các gói dịch vụ trên nền tảng luôn
                  được hiển thị cố định, đầy đủ theo thứ tự hạng gói (Basic → Pro → VIP) và kỳ hạn
                  thanh toán (1 / 6 / 12 tháng). Nền tảng không sử dụng thuật toán cá nhân hóa ẩn để
                  hạn chế hiển thị hoặc phân biệt mức giá niêm yết giữa các khách hàng.
                </li>
                <li>
                  <strong>Quy trình giao kết hợp đồng điện tử trực tuyến:</strong> (1) Khách hàng
                  xem công khai tính năng, hạn mức, giá niêm yết và điều kiện giao dịch tại{' '}
                  <Link href="/pricing" className="text-[#F97316] hover:underline">
                    /pricing
                  </Link>
                  ; (2) Đăng nhập tài khoản Tổ chức và chọn gói/kỳ hạn mong muốn; (3) Hệ thống hiển
                  thị hộp thoại chi tiết đơn hàng chờ thanh toán (<code>PENDING</code>) để khách
                  hàng kiểm tra lại tên gói, số tiền, mã đơn, thông tin thụ hưởng hoặc bấm{' '}
                  <strong>Hủy đơn</strong> nếu muốn thay đổi trước khi thanh toán; (4) Khách hàng
                  chủ động quét mã VietQR chuyển khoản đúng nội dung đơn hàng; (5) Hệ thống đối soát
                  tự động, kích hoạt quyền sử dụng gói ngay trên tài khoản và gửi thông báo xác nhận
                  thanh toán.
                </li>
                <li>
                  <strong>Chương trình dùng thử (Trial):</strong> Chúng tôi có thể cung cấp gói dùng
                  thử miễn phí 3 ngày với phạm vi tính năng giới hạn (mỗi email/thiết bị/tổ chức
                  được kích hoạt 01 lần). {LEGAL_ENTITY.companyName} có quyền điều chỉnh hoặc tạm
                  ngưng chương trình dùng thử theo chính sách vận hành từng thời kỳ mà không ảnh
                  hưởng tới các gói trả phí đang còn hiệu lực.
                </li>
                <li>
                  <strong>Bản chất đơn vị AI Credit:</strong> AI Credit là đơn vị định mức kỹ thuật
                  nội bộ dùng để đo lường lượt sử dụng các tác vụ trí tuệ nhân tạo/gửi chiến dịch
                  trên hệ thống. AI Credit không phải là tiền điện tử, không phải ví thanh toán,
                  không có giá trị quy đổi thành tiền mặt và không chuyển nhượng giữa các Tổ chức.
                </li>
                <li>
                  <strong>Chi tiết thanh toán, gia hạn, hủy gói &amp; hoàn tiền:</strong> Xem cụ thể
                  tại{' '}
                  <Link href="/payment-policy" className="text-[#F97316] hover:underline">
                    Chính sách thanh toán
                  </Link>
                  ,{' '}
                  <Link href="/service-delivery-policy" className="text-[#F97316] hover:underline">
                    Chính sách cung cấp dịch vụ, gia hạn &amp; hủy gói
                  </Link>{' '}
                  và{' '}
                  <Link href="/refund-policy" className="text-[#F97316] hover:underline">
                    Chính sách hoàn tiền
                  </Link>
                  .
                </li>
              </ul>
            </section>

            {/* Section 4 */}
            <section id="4-trach-nhiem-content-ai" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Trách nhiệm kiểm tra nội dung do trí tuệ nhân tạo (AI) tạo ra
              </h2>
              <p>
                Dịch vụ Content AI của Ai Bee Go sử dụng các mô hình ngôn ngữ lớn (LLM) để hỗ trợ
                người dùng tạo ra nội dung tiếp thị, bài viết mạng xã hội hoặc trả lời tin nhắn tự
                động.
              </p>
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 text-amber-200">
                <p className="font-semibold mb-1">Cảnh báo quan trọng:</p>
                <p>
                  Nội dung do trí tuệ nhân tạo tạo ra chỉ mang tính chất tham khảo và gợi ý. Khách
                  hàng bắt buộc phải tự rà soát, chỉnh sửa và xác thực độ chính xác, tính chuẩn mực,
                  tính hợp pháp và quyền sở hữu trí tuệ của nội dung trước khi xuất bản hoặc gửi cho
                  khách hàng cuối.
                </p>
              </div>
              <p>
                CÔNG TY TNHH THẾ GIỚI DIGI không chịu bất kỳ trách nhiệm pháp lý hoặc bồi thường
                thiệt hại nào đối với các vấn đề liên quan đến thông tin sai lệch, vi phạm thuần
                phong mỹ tục, bản quyền hoặc vi phạm pháp luật phát sinh từ nội dung được tạo ra bởi
                tính năng AI của hệ thống.
              </p>
            </section>

            {/* Section 5 */}
            <section id="5-ket-noi-ben-thu-ba" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Kết nối Facebook, Google, Zalo, WordPress và nền tảng bên thứ ba
              </h2>
              <p>
                Hệ thống của chúng tôi cho phép tích hợp với các dịch vụ của bên thứ ba qua các giao
                thức API chính thức để hỗ trợ đồng bộ dữ liệu, đăng tải bài viết và quản lý tin nhắn
                chăm sóc khách hàng.
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Khi sử dụng các tính năng liên kết này, bạn đồng ý tuân thủ toàn bộ các chính
                  sách, điều khoản dịch vụ riêng biệt của từng bên thứ ba đó (ví dụ: Chính sách nền
                  tảng Meta/Facebook, Chính sách nhà phát triển Zalo, Điều khoản dịch vụ Google
                  API).
                </li>
                <li>
                  Chúng tôi không kiểm soát và không chịu trách nhiệm trong trường hợp bên thứ ba
                  thay đổi chính sách, cơ chế API, tạm dừng dịch vụ hoặc thu hồi mã token truy cập,
                  làm gián đoạn tính năng liên kết của Ai Bee Go.
                </li>
                <li>
                  Bạn có quyền ngắt kết nối với các ứng dụng bên thứ ba này bất kỳ lúc nào thông qua
                  phần cấu hình kênh tiếp thị trong tài khoản của bạn.
                </li>
              </ul>
            </section>

            {/* Section 6 */}
            <section id="6-dang-bai-chong-spam" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                6. Quy định đăng bài, gửi tin nhắn hàng loạt và chống spam
              </h2>
              <p>
                Để bảo vệ uy tín của hệ thống và tránh tài khoản của người dùng bị các nền tảng mạng
                xã hội khóa, chúng tôi áp dụng quy tắc nghiêm ngặt về phòng chống thư rác (spam):
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Nghiêm cấm gửi tin nhắn quảng cáo hàng loạt đến những người dùng chưa thực hiện
                  đăng ký nhận tin (Opt-in) hoặc ngoài khung giờ tương tác cho phép của nền tảng (ví
                  dụ: quy tắc 24h đối với Facebook Messenger).
                </li>
                <li>
                  Không sử dụng tính năng đăng bài tự động để spam các nội dung giống hệt nhau liên
                  tục trên nhiều trang hoặc group trong thời gian ngắn.
                </li>
                <li>
                  Chúng tôi thiết lập các giới hạn kỹ thuật (Rate limits) về số lượng tin nhắn gửi
                  đi và bài đăng theo giờ/ngày. Mọi hành vi tìm cách vượt qua các giới hạn này sẽ bị
                  coi là vi phạm nghiêm trọng Điều khoản dịch vụ.
                </li>
              </ul>
            </section>

            {/* Section 7 */}
            <section id="7-hanh-vi-bi-cam-lam-dung" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                7. Các hành vi bị nghiêm cấm, gian lận và lạm dụng
              </h2>
              <p>Người dùng dịch vụ không được phép thực hiện các hành vi sau:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Tạo nhiều tài khoản ảo nhằm lạm dụng chương trình dùng thử miễn phí (Trial abuse)
                  hoặc trục lợi các tài nguyên miễn phí khác của hệ thống.
                </li>
                <li>
                  Lạm dụng chương trình Cộng tác viên (Affiliate), bao gồm việc tự giới thiệu bản
                  thân thông qua mã liên kết của mình để hưởng hoa hồng (Self-referral), sử dụng các
                  thủ thuật quảng cáo sai sự thật hoặc phát tán spam liên kết để lôi kéo người dùng.
                </li>
                <li>
                  Sử dụng dịch vụ để truyền tải các tài liệu vi phạm pháp luật, hàng hóa/dịch vụ cấm
                  kinh doanh theo quy định pháp luật thương mại điện tử, đe dọa, xúc phạm danh dự
                  người khác, nội dung khiêu dâm, bạo lực hoặc trái chuẩn mực đạo đức xã hội.
                </li>
                <li>
                  Thực hiện các hành vi phá hoại kỹ thuật như: đảo ngược mã nguồn (reverse
                  engineering), tấn công từ chối dịch vụ (DDoS), phát tán mã độc hoặc khai thác lỗ
                  hổng hệ thống.
                </li>
              </ul>
            </section>

            {/* Section 8 */}
            <section id="8-so-huu-tri-tue" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                8. Quyền sở hữu trí tuệ
              </h2>
              <p>
                Toàn bộ nền tảng Ai Bee Go, bao gồm giao diện người dùng, logo thương hiệu, mã nguồn
                ứng dụng, tài liệu hướng dẫn, hình ảnh đồ họa và cấu trúc cơ sở dữ liệu đều thuộc sở
                hữu độc quyền của <strong>CÔNG TY TNHH THẾ GIỚI DIGI</strong> hoặc các đối tác được
                cấp phép. Bạn không được quyền sao chép, sửa đổi, phân phối hoặc sử dụng cho mục
                đích thương mại riêng mà không có sự đồng ý bằng văn bản của chúng tôi.
              </p>
              <p>
                Đối với dữ liệu, nội dung do bạn đăng tải lên hoặc tạo ra thông qua các công cụ của
                chúng tôi, bạn giữ quyền sở hữu trí tuệ hợp pháp của mình và cấp cho chúng tôi quyền
                sử dụng phi độc quyền, có giới hạn để phục vụ cho việc truyền tải, lưu trữ dữ liệu
                và xử lý các tính năng trong hệ thống.
              </p>
            </section>

            {/* Section 9 */}
            <section id="9-du-lieu-quyen-rieng-tu" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                9. Bảo vệ dữ liệu cá nhân và lưu trữ, tra cứu thông tin giao dịch
              </h2>
              <p>
                Việc thu thập, lưu trữ, xử lý và bảo mật thông tin cá nhân, dữ liệu doanh nghiệp
                được thực hiện theo{' '}
                <Link href="/privacy" className="text-[#F97316] hover:underline">
                  Chính sách bảo mật
                </Link>{' '}
                của chúng tôi và quy định pháp luật hiện hành về bảo vệ dữ liệu cá nhân, thương mại
                điện tử.
              </p>
              <p>
                Theo Điều 16 Luật Thương mại điện tử số 122/2025/QH15, hệ thống lưu trữ đầy đủ thông
                tin đơn hàng, thời điểm thanh toán, gói dịch vụ đã kích hoạt và nhật ký giao dịch AI
                Credit theo thời hạn pháp luật quy định. Khách hàng có thể đăng nhập tài khoản để
                tra cứu trực tuyến trạng thái gói cước, lịch sử đơn hàng và số dư Credit bất kỳ lúc
                nào.
              </p>
            </section>

            {/* Section 10 */}
            <section id="10-tam-khoa-cham-dut" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                10. Tạm khóa hoặc chấm dứt tài khoản sử dụng
              </h2>
              <p>
                CÔNG TY TNHH THẾ GIỚI DIGI có toàn quyền đơn phương đình chỉ tạm thời hoặc chấm dứt
                vĩnh viễn tài khoản và quyền truy cập hệ thống của người dùng hoặc Tổ chức
                (Organization) trong các trường hợp:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Vi phạm bất kỳ điều khoản nào quy định trong văn bản này.</li>
                <li>
                  Không hoàn tất thanh toán chi phí gia hạn gói dịch vụ khi hết kỳ hạn sử dụng.
                </li>
                <li>Có dấu hiệu thực hiện hành vi lừa đảo, trục lợi hoặc phá hoại hệ thống.</li>
                <li>Theo yêu cầu bằng văn bản từ cơ quan nhà nước có thẩm quyền.</li>
              </ul>
              <p>
                Khi gói dịch vụ hết hạn mà chưa gia hạn, các tính năng nghiệp vụ sẽ tạm khóa nhưng
                khách hàng vẫn có thể đăng nhập khu vực tài khoản, trang Bảng giá và Cài đặt để tra
                cứu hoặc gia hạn lại.
              </p>
            </section>

            {/* Section 11 */}
            <section id="11-gioi-han-trach-nhiem" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                11. Giới hạn trách nhiệm pháp lý
              </h2>
              <p>
                Dịch vụ Ai Bee Go được cung cấp trên cơ sở nguyên trạng &ldquo;như hiện có&rdquo; và
                &ldquo;sẵn có&rdquo;. Chúng tôi không đưa ra bảo đảm rằng mọi kết quả tiếp thị từ
                việc sử dụng phần mềm đều đạt mức doanh thu kỳ vọng cụ thể của từng khách hàng.
              </p>
              <p>
                Trong phạm vi pháp luật Việt Nam cho phép, tổng trách nhiệm bồi thường thiệt hại
                trực tiếp của CÔNG TY TNHH THẾ GIỚI DIGI đối với các khiếu nại phát sinh từ việc sử
                dụng dịch vụ sẽ không vượt quá tổng số tiền mà bạn đã thực tế thanh toán cho chúng
                tôi để mua gói dịch vụ trong vòng <strong>01 tháng gần nhất</strong> trước thời điểm
                phát sinh sự việc khiếu nại (không làm giảm trừ quyền được hoàn tiền giao dịch
                chuyển trùng/dư hoặc lỗi kích hoạt quy định tại{' '}
                <Link href="/refund-policy" className="text-[#F97316] hover:underline">
                  Chính sách hoàn tiền
                </Link>
                ).
              </p>
            </section>

            {/* Section 12 */}
            <section id="12-thay-doi-dieu-khoan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                12. Thay đổi dịch vụ và điều khoản dịch vụ
              </h2>
              <p>
                Chúng tôi liên tục cải tiến hệ thống và có quyền nâng cấp tính năng, cập nhật điều
                kiện giao dịch chung để phù hợp với quy định pháp luật mới và sự phát triển công
                nghệ.
              </p>
              <p>
                Các thay đổi đối với Điều khoản dịch vụ sẽ được công bố công khai trên trang này kèm
                ngày cập nhật hiệu lực mới nhất và không áp dụng hồi tố làm giảm quyền lợi gói dịch
                vụ mà khách hàng đã thanh toán trong kỳ hạn đang còn hiệu lực.
              </p>
            </section>

            {/* Section 13 */}
            <section id="13-phap-luat-tranh-chap" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                13. Áp dụng pháp luật Việt Nam và giải quyết tranh chấp
              </h2>
              <p>
                Các Điều khoản dịch vụ này được giải thích và điều chỉnh theo quy định của pháp luật
                nước Cộng hòa Xã hội Chủ nghĩa Việt Nam (bao gồm Luật Thương mại điện tử số
                122/2025/QH15, Nghị định số 248/2026/NĐ-CP và pháp luật có liên quan).
              </p>
              <p>
                Mọi phản ánh, khiếu nại hoặc tranh chấp phát sinh trước hết được tiếp nhận và xử lý
                theo quy trình công khai tại{' '}
                <Link href="/complaint-policy" className="text-[#F97316] hover:underline">
                  Chính sách giải quyết khiếu nại
                </Link>
                . Trường hợp các bên không thể thương lượng hòa giải trong vòng 30 ngày kể từ ngày
                phát sinh tranh chấp, vụ việc sẽ được đưa ra giải quyết tại Tòa án nhân dân có thẩm
                quyền tại Thành phố Hồ Chí Minh.
              </p>
            </section>

            {/* Section 14 */}
            <section id="14-thong-tin-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                14. Thông tin liên hệ chủ quản nền tảng
              </h2>
              <p>
                Mọi câu hỏi liên quan đến Điều khoản dịch vụ, hỗ trợ kỹ thuật hoặc giao dịch thanh
                toán, vui lòng liên hệ đơn vị chủ quản nền tảng theo thông tin chính thức dưới đây:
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
