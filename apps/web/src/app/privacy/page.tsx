import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield, ChevronRight } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

const SITE_URL = LEGAL_ENTITY.siteUrl;
const CONTACT_EMAIL = LEGAL_ENTITY.email;

export const metadata: Metadata = {
  title: 'Chính sách bảo mật | Ai Bee Go',
  description:
    'Chính sách bảo mật thông tin cá nhân khách hàng và dữ liệu liên kết trên hệ thống Ai Bee Go - Vận hành bởi CÔNG TY TNHH THẾ GIỚI DIGI. Cam kết an toàn và minh bạch dữ liệu.',
  alternates: {
    canonical: `${SITE_URL}/privacy`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: 'Chính sách bảo mật | Ai Bee Go',
    description:
      'Chính sách bảo mật thông tin khách hàng và dữ liệu liên kết trên hệ thống Ai Bee Go - Vận hành bởi CÔNG TY TNHH THẾ GIỚI DIGI.',
    url: `${SITE_URL}/privacy`,
    siteName: 'Ai Bee Go',
    type: 'website',
    locale: 'vi_VN',
    images: [{ url: `${SITE_URL}/brand/logo.png`, width: 1024, height: 1024, alt: 'Ai Bee Go' }],
  },
};

const sections = [
  { id: '1-thu-thap-du-lieu', title: '1. Đơn vị thu thập & Dữ liệu thu thập' },
  { id: '2-su-dung-thong-tin', title: '2. Mục đích & Phạm vi sử dụng' },
  { id: '3-bao-mat-ma-hoa', title: '3. Bảo mật, Mã hóa & Thời gian lưu trữ' },
  { id: '4-tich-hop-ben-thu-ba', title: '4. Tích hợp bên thứ ba' },
  { id: '5-chia-se-du-lieu', title: '5. Phạm vi chia sẻ dữ liệu' },
  { id: '6-chinh-sach-cookie', title: '6. Chính sách Cookie' },
  { id: '7-quyen-nguoi-dung', title: '7. Quyền của chủ thể dữ liệu' },
  { id: '8-yeu-cau-xoa-du-lieu', title: '8. Yêu cầu xóa dữ liệu & Khiếu nại' },
  { id: '9-thay-doi-chinh-sach', title: '9. Thay đổi chính sách' },
  { id: '10-thong-tin-lien-he', title: '10. Đơn vị quản lý & Liên hệ' },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <PublicPolicyHeader />

      {/* Main Hero Section */}
      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <Shield className="h-4 w-4" />
            Bảo vệ thông tin cá nhân người tiêu dùng
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách bảo mật
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-3xl">
            Chính sách bảo vệ thông tin cá nhân này công bố minh bạch mục đích thu thập, phạm vi sử
            dụng, thời gian lưu trữ, biện pháp bảo vệ và quyền của khách hàng trên nền tảng{' '}
            <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (sản phẩm{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong>) theo Luật Thương mại
            điện tử số 122/2025/QH15, Nghị định số 248/2026/NĐ-CP và pháp luật bảo vệ dữ liệu cá
            nhân.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị kiểm soát dữ liệu:{' '}
              <strong className="text-white">{LEGAL_ENTITY.companyName}</strong>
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
            <section id="1-thu-thap-du-lieu" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Đơn vị thu thập và các nhóm dữ liệu chúng tôi thu thập
              </h2>
              <p>
                Đơn vị trực tiếp thu thập và quản lý dữ liệu là{' '}
                <strong>{LEGAL_ENTITY.companyName}</strong> (MST:{' '}
                <strong>{LEGAL_ENTITY.taxId}</strong>, trụ sở tại{' '}
                <strong>{LEGAL_ENTITY.address}</strong>). Để cung cấp dịch vụ quản lý và tự động hóa
                marketing trực tuyến, hệ thống thu thập các nhóm dữ liệu sau:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Thông tin đăng ký tài khoản &amp; giao dịch:</strong> Họ và tên, địa chỉ
                  email, số điện thoại (nếu cung cấp), mật khẩu đã băm bảo mật, tên doanh nghiệp/tổ
                  chức, thông tin xuất hóa đơn điện tử và lịch sử đơn hàng thanh toán gói cước.
                </li>
                <li>
                  <strong>Mã thông báo kết nối (Tokens):</strong> Mã truy cập API (Access Tokens)
                  của các kênh liên kết như Facebook Fanpage, Messenger, Zalo OA, WordPress hoặc
                  Google Ad Account được bạn chủ động tích hợp vào hệ thống. Token được mã hóa
                  AES-256-GCM khi lưu; không hiển thị trên giao diện hay URL trình duyệt.
                </li>
                <li>
                  <strong>Dữ liệu Facebook Fanpage (sau khi bạn cấp quyền):</strong> Page ID, tên
                  Fanpage, ảnh đại diện (picture URL), quyền/tasks Meta trả về, và Page Access Token
                  đã mã hóa — chỉ với các Page bạn chọn kết nối. Quyền Meta{' '}
                  <code className="text-white/80">pages_show_list</code> được dùng để liệt kê
                  Fanpage bạn quản lý (Graph <code className="text-white/80">/me/accounts</code>),
                  không dùng để tìm hoặc gắn Page bạn không quản trị.
                </li>
                <li>
                  <strong>Thông tin khách hàng &amp; Lead nghiệp vụ:</strong> Dữ liệu liên hệ khách
                  hàng, lịch hẹn, trạng thái chăm sóc (CRM) do Tổ chức của bạn tải lên hoặc đồng bộ
                  từ kênh tiếp thị thuộc quyền quản trị của Tổ chức bạn.
                </li>
                <li>
                  <strong>Dữ liệu thiết bị &amp; nhật ký an toàn:</strong> Địa chỉ IP, trình duyệt,
                  hệ điều hành, dấu vân tay thiết bị (device fingerprint) và nhật ký thao tác hệ
                  thống phục vụ bảo mật phiên đăng nhập và phòng chống gian lận.
                </li>
              </ul>
            </section>

            {/* Section 2 */}
            <section id="2-su-dung-thong-tin" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Mục đích và phạm vi sử dụng thông tin
              </h2>
              <p>
                Thông tin thu thập chỉ được sử dụng trong phạm vi nội bộ hệ thống nhằm thực hiện hợp
                đồng cung ứng dịch vụ phần mềm cho chính khách hàng, cụ thể:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Xác thực danh tính, phân quyền tài khoản và duy trì cấu hình bảo mật theo từng Tổ
                  chức (Organization).
                </li>
                <li>
                  Đối soát đơn hàng thanh toán VietQR/SePay, kích hoạt gói dịch vụ/AI Credit, gửi
                  email xác nhận giao dịch, xuất hóa đơn điện tử và hỗ trợ giải quyết khiếu nại.
                </li>
                <li>
                  Vận hành công cụ Content AI để sinh nội dung tiếp thị cá nhân hóa theo thông tin
                  doanh nghiệp và khách hàng của bạn.
                </li>
                <li>
                  Thực hiện đăng bài viết tự động lên Facebook Fanpage hoặc gửi tin nhắn chăm sóc
                  theo lịch hẹn và kịch bản tự động hóa (qua Messenger, Zalo OA, ZBS, Email) theo
                  đúng cấu hình của bạn.
                </li>
                <li>
                  Phát hiện, ngăn chặn hành vi truy cập trái phép, lạm dụng chương trình dùng thử
                  (Trial abuse) hoặc tấn công kỹ thuật phá hoại hệ thống.
                </li>
              </ul>
            </section>

            {/* Section 3 */}
            <section id="3-bao-mat-ma-hoa" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Biện pháp bảo mật, mã hóa và thời gian lưu trữ dữ liệu
              </h2>
              <p>
                Chúng tôi áp dụng các biện pháp kỹ thuật và quản trị nghiêm ngặt để bảo vệ dữ liệu
                khỏi truy cập, sửa đổi hoặc tiêu hủy trái phép:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Mã hóa lưu trữ:</strong> Toàn bộ mã thông báo kết nối API nhạy cảm của bên
                  thứ ba (Meta Access Tokens, Zalo Tokens) được mã hóa đối xứng{' '}
                  <strong>AES-256-GCM</strong> trước khi lưu vào cơ sở dữ liệu; mật khẩu tài khoản
                  được băm một chiều (bcrypt).
                </li>
                <li>
                  <strong>Mã hóa truyền tải:</strong> Mọi dữ liệu trao đổi giữa trình duyệt và máy
                  chủ bắt buộc truyền qua giao thức an toàn HTTPS (SSL/TLS).
                </li>
                <li>
                  <strong>Cô lập dữ liệu đa thuê bao:</strong> Toàn bộ bản ghi nghiệp vụ gắn mã Tổ
                  chức (Organization ID) để cách ly dữ liệu giữa các doanh nghiệp trên hệ thống.
                </li>
                <li>
                  <strong>Thời gian lưu trữ dữ liệu:</strong>
                  <ul className="list-circle pl-5 mt-1.5 space-y-1 text-white/85">
                    <li>
                      <em>Dữ liệu tài khoản &amp; không gian làm việc:</em> Lưu trữ trong suốt thời
                      gian tài khoản Tổ chức đang hoạt động để duy trì dịch vụ và cho phép khách
                      hàng tra cứu, gia hạn lại sau khi hết kỳ gói, cho đến khi khách hàng gửi yêu
                      cầu xóa tài khoản hợp lệ.
                    </li>
                    <li>
                      <em>Dữ liệu đơn hàng &amp; chứng từ thanh toán:</em> Lưu trữ tối thiểu theo
                      thời hạn quy định của pháp luật về thương mại điện tử, kế toán và thuế để phục
                      vụ tra cứu giao dịch, đối soát và nghĩa vụ pháp lý.
                    </li>
                    <li>
                      <em>Dữ liệu liên kết kênh bên thứ ba:</em> Lưu trữ trong thời gian kênh còn
                      được kết nối và xóa/vô hiệu hóa ngay khi khách hàng ngắt kết nối hoặc gửi yêu
                      cầu xóa (xử lý tối đa trong 72 giờ làm việc đối với yêu cầu thủ công).
                    </li>
                  </ul>
                </li>
              </ul>
            </section>

            {/* Section 4 */}
            <section id="4-tich-hop-ben-thu-ba" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Tích hợp và truyền nhận dữ liệu với nền tảng bên thứ ba
              </h2>
              <p>
                Ai Bee Go cung cấp các cổng kết nối đến các nền tảng lớn để tự động hóa quy trình
                làm việc. Bằng việc chủ động cấu hình kết nối, bạn cho phép chúng tôi truyền nhận dữ
                liệu với:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Meta (Facebook, Messenger):</strong> Sau Facebook Login for Business, hệ
                  thống dùng quyền <code className="text-white/80">pages_show_list</code> (và các
                  quyền liên quan trên cùng Login Configuration như{' '}
                  <code className="text-white/80">pages_read_engagement</code>,{' '}
                  <code className="text-white/80">pages_manage_posts</code>) để đọc danh sách
                  Fanpage bạn quản lý và — khi bạn chọn — đăng bài lên Feed/Photos qua API. Dữ liệu
                  Fanpage (Page ID, tên, ảnh đại diện, token mã hóa) được lưu theo Tổ chức
                  (Organization) cho đến khi bạn ngắt kết nối hoặc yêu cầu xóa. Khi bạn bật Chatbot
                  CSKH / nhắn tin hàng loạt, hệ thống có thể lưu PSID, hội thoại Messenger và lead
                  gắn với Fanpage đã kết nối để phản hồi và chăm sóc khách hàng trong phạm vi Tổ
                  chức của bạn.
                </li>
                <li>
                  <strong>Zalo (Zalo OA, Zalo Business):</strong> Gửi tin nhắn CSKH động và gửi tin
                  nhắn theo mẫu (ZBS).
                </li>
                <li>
                  <strong>Google (Ad Account):</strong> Tải dữ liệu báo cáo hiệu suất quảng cáo để
                  hiển thị biểu đồ thống kê.
                </li>
                <li>
                  <strong>WordPress &amp; Haravan:</strong> Tự động đăng tải các bài viết tiếp thị
                  từ AI lên trang blog/website của bạn bằng kết nối do bạn chủ động thiết lập.
                </li>
                <li>
                  <strong>
                    Nhà cung cấp mô hình AI, Hạ tầng Cloud &amp; Đối soát thanh toán (SePay/VietQR):
                  </strong>{' '}
                  Khi bạn kích hoạt tính năng tạo nội dung AI hoặc thực hiện thanh toán đơn hàng qua
                  mã VietQR, dữ liệu cần thiết để thực thi yêu cầu được truyền tải an toàn qua HTTPS
                  tới đối tác xử lý kỹ thuật tương ứng theo đúng phạm vi công việc của bạn.
                </li>
              </ul>
              <p>
                Chúng tôi không lưu trữ mật khẩu tài khoản bên thứ ba của bạn, chỉ lưu trữ mã token
                truy cập đã mã hóa do chính bạn cấp quyền. Bạn có quyền thu hồi quyền truy cập này
                bất cứ lúc nào từ tài khoản bên thứ ba của mình.
              </p>
            </section>

            {/* Section 5 */}
            <section id="5-chia-se-du-lieu" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Những người hoặc tổ chức có thể được tiếp cận thông tin
              </h2>
              <p>
                Chúng tôi cam kết <strong>không bán, cho thuê hoặc chia sẻ</strong> thông tin cá
                nhân của bạn, dữ liệu Facebook đã được cấp phép, hoặc dữ liệu khách hàng của doanh
                nghiệp bạn cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hoặc thương mại riêng của
                họ.
              </p>
              <p>Dữ liệu chỉ được tiếp cận giới hạn trong các trường hợp sau:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Chính khách hàng và các thành viên được chủ Tổ chức phân quyền hợp lệ trong cùng
                  không gian làm việc.
                </li>
                <li>
                  Bộ phận kỹ thuật, hỗ trợ khách hàng và kế toán có thẩm quyền của{' '}
                  {LEGAL_ENTITY.companyName} trong phạm vi cần thiết để vận hành hệ thống, đối soát
                  thanh toán, xuất hóa đơn và xử lý yêu cầu hỗ trợ.
                </li>
                <li>
                  Các đối tác hạ tầng kỹ thuật phục vụ trực tiếp cho giao dịch (máy chủ đám mây, gửi
                  email giao dịch/OTP, cổng đối soát giao dịch ngân hàng SePay) theo thỏa thuận bảo
                  mật dữ liệu, hoặc các kênh bên thứ ba do chính bạn chủ động kết nối.
                </li>
                <li>
                  Cơ quan nhà nước có thẩm quyền hoặc Tòa án khi có yêu cầu hợp pháp bằng văn bản
                  theo quy định của pháp luật Việt Nam.
                </li>
              </ul>
            </section>

            {/* Section 6 */}
            <section id="6-chinh-sach-cookie" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                6. Chính sách Cookie
              </h2>
              <p>
                Hệ thống sử dụng cookie và các công nghệ lưu trữ tương tự (LocalStorage) để duy trì
                trạng thái đăng nhập, ghi nhớ tùy chọn cá nhân và phục vụ hoạt động vận hành trang
                web:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Cookie &amp; phiên bắt buộc:</strong> Dùng để xác thực phiên hoạt động và
                  giữ cho tài khoản của bạn được đăng nhập an toàn trong suốt quá trình làm việc.
                </li>
                <li>
                  <strong>Cookie giới thiệu (Affiliate Cookie):</strong> Chúng tôi lưu trữ mã giới
                  thiệu (<code>msa_ref</code> và <code>msa_ref_js</code>) trong vòng 30 ngày để ghi
                  nhận nguồn đăng ký tài khoản từ các Cộng tác viên liên kết (Affiliate program).
                </li>
              </ul>
              <p>
                Bạn có thể tắt hoặc xóa cookie bất cứ lúc nào thông qua cài đặt của trình duyệt. Tuy
                nhiên, việc tắt cookie bắt buộc có thể khiến bạn không thể đăng nhập hoặc sử dụng
                một số tính năng của dịch vụ.
              </p>
            </section>

            {/* Section 7 */}
            <section id="7-quyen-nguoi-dung" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                7. Phương thức để người dùng tiếp cận, chỉnh sửa và kiểm soát dữ liệu cá nhân
              </h2>
              <p>
                Theo Điều 5 Nghị định 248/2026/NĐ-CP và pháp luật bảo vệ dữ liệu cá nhân, khách hàng
                được bảo đảm đầy đủ các quyền và công cụ trực tuyến sau:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Quyền truy cập, kiểm tra và cập nhật:</strong> Đăng nhập vào mục{' '}
                  <Link href="/settings" className="text-[#F97316] hover:underline">
                    Cài đặt tài khoản
                  </Link>{' '}
                  để tự xem, kiểm tra thông tin tài khoản, tổ chức, mật khẩu và quản lý các thiết bị
                  đang đăng nhập, hoặc gửi yêu cầu tới email{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#F97316] hover:underline">
                    {CONTACT_EMAIL}
                  </a>{' '}
                  để được hỗ trợ cập nhật.
                </li>
                <li>
                  <strong>Quyền thu hồi liên kết:</strong> Ngắt kết nối Fanpage tại{' '}
                  <Link href="/content?tab=channels" className="text-[#F97316] hover:underline">
                    Content &amp; Auto post → Kết nối kênh
                  </Link>{' '}
                  (<code className="text-white/70">/content?tab=channels</code>), hoặc thu hồi quyền
                  trên Facebook; đồng thời có thể ngắt Zalo và xóa token đã mã hóa khỏi hệ thống bất
                  kỳ lúc nào.
                </li>
                <li>
                  <strong>Quyền xuất dữ liệu:</strong> Xuất báo cáo dữ liệu khách hàng hoặc lịch sử
                  chiến dịch trong phạm vi Tổ chức dưới dạng file Excel/CSV.
                </li>
                <li>
                  <strong>Quyền yêu cầu hạn chế xử lý hoặc xóa dữ liệu:</strong> Yêu cầu xóa liên
                  kết kênh hoặc đóng tài khoản, xóa thông tin cá nhân lưu trữ trên hệ thống (trừ
                  phần chứng từ kế toán/giao dịch bắt buộc lưu theo luật định).
                </li>
              </ul>
            </section>

            {/* Section 8 */}
            <section id="8-yeu-cau-xoa-du-lieu" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                8. Quy trình yêu cầu xóa dữ liệu &amp; Khiếu nại về sử dụng thông tin cá nhân
              </h2>
              <p>
                Để tuân thủ quy định bảo vệ dữ liệu cá nhân tại Việt Nam và chính sách nhà phát
                triển Meta, chúng tôi cung cấp quy trình xóa dữ liệu và giải quyết khiếu nại rõ
                ràng:
              </p>
              <div className="rounded-lg border border-white/10 bg-card p-5 space-y-3">
                <p className="font-semibold text-white">Quy trình yêu cầu xóa dữ liệu:</p>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>
                    Xem chi tiết hướng dẫn tự động hóa xóa quyền truy cập ứng dụng trên Meta tại
                    trang:{' '}
                    <Link
                      href="/facebook/data-deletion"
                      className="text-[#F97316] hover:underline font-medium"
                    >
                      Hướng dẫn xóa dữ liệu Facebook
                    </Link>
                    .
                  </li>
                  <li>
                    Hoặc gửi email yêu cầu trực tiếp kèm theo thông tin định danh tài khoản đến địa
                    chỉ{' '}
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="text-[#F97316] hover:underline font-medium"
                    >
                      {CONTACT_EMAIL}
                    </a>
                    .
                  </li>
                  <li>
                    Hệ thống sẽ xác thực và tiến hành xóa toàn bộ thông tin liên quan đến{' '}
                    <strong>Page ID</strong>, <strong>tên Fanpage</strong>,{' '}
                    <strong>ảnh đại diện trang</strong>, mã Page Access Token đã mã hóa
                    (AES-256-GCM) và lịch sử đăng bài liên quan trong vòng{' '}
                    <strong>72 giờ làm việc</strong> kể từ khi tiếp nhận.
                  </li>
                </ol>
                <p className="text-sm text-muted-foreground">
                  <strong className="text-white/90">Thời gian lưu (retention):</strong> Dữ liệu
                  Fanpage và token mã hóa được giữ trong suốt thời gian Page còn kết nối với Tổ chức
                  của bạn. Khi bạn ngắt kết nối từng Page / ngắt tất cả, hoặc Meta gửi callback
                  deauthorize / data deletion, token và metadata Page liên quan được xóa hoặc vô
                  hiệu hóa theo quy trình trên (SLA xóa yêu cầu thủ công: 72 giờ làm việc).
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-card p-5 space-y-2">
                <p className="font-semibold text-white">
                  Cơ chế tiếp nhận và giải quyết khiếu nại liên quan đến dữ liệu cá nhân:
                </p>
                <p>
                  Trường hợp bạn phát hiện hoặc nghi ngờ thông tin cá nhân của mình bị thu thập, sử
                  dụng sai mục đích hoặc vượt quá phạm vi đã thông báo tại Chính sách này, vui lòng
                  gửi phản ánh ngay qua email{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#F97316] hover:underline">
                    {CONTACT_EMAIL}
                  </a>{' '}
                  hoặc hotline <strong>{LEGAL_ENTITY.phone}</strong>. Chúng tôi xác nhận tiếp nhận
                  trong vòng <strong>24 giờ làm việc</strong>, tiến hành kiểm tra nhật ký truy cập
                  hệ thống, ngăn chặn ngay hành vi sai phạm (nếu có) và phản hồi kết quả xử lý trong
                  vòng <strong>3–7 ngày làm việc</strong> theo đúng{' '}
                  <Link href="/complaint-policy" className="text-[#F97316] hover:underline">
                    Chính sách giải quyết khiếu nại
                  </Link>
                  .
                </p>
              </div>
            </section>

            {/* Section 9 */}
            <section id="9-thay-doi-chinh-sach" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                9. Thay đổi chính sách bảo mật
              </h2>
              <p>
                Chính sách bảo mật này có thể được điều chỉnh định kỳ để tuân thủ các quy định mới
                nhất của pháp luật Việt Nam và nâng cao tiêu chuẩn an toàn thông tin.
              </p>
              <p>
                Mọi thay đổi sẽ được cập nhật công khai trên trang này kèm ngày cập nhật mới nhất ở
                đầu trang. Nếu có thay đổi về mục đích thu thập hoặc phạm vi sử dụng thông tin cá
                nhân, chúng tôi sẽ thông báo rõ ràng trước khi áp dụng theo quy định pháp luật.
              </p>
            </section>

            {/* Section 10 */}
            <section id="10-thong-tin-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                10. Địa chỉ đơn vị thu thập, quản lý thông tin và liên hệ hỗ trợ
              </h2>
              <p>
                Mọi ý kiến đóng góp, thắc mắc hoặc yêu cầu thực hiện quyền đối với dữ liệu cá nhân,
                vui lòng liên hệ với CÔNG TY TNHH THẾ GIỚI DIGI theo thông tin chính thức sau:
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
