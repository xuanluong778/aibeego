import type { Metadata } from 'next';
import Link from 'next/link';
import { Layers, ChevronRight } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

export const metadata: Metadata = {
  title: 'Chính sách cung cấp dịch vụ, gia hạn & hủy gói | Ai Bee Go',
  description: `Quy định về phương thức cung ứng phần mềm SaaS, thời gian kích hoạt, điều kiện và giới hạn cung cấp dịch vụ (Điều 9 NĐ 248/2026/NĐ-CP), gia hạn và hủy gói của ${LEGAL_ENTITY.companyName}.`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/service-delivery-policy`,
  },
  robots: { index: true, follow: true },
};

const sections = [
  { id: '1-phuong-thuc-cung-cap', title: '1. Phương thức cung cấp dịch vụ SaaS' },
  { id: '2-thoi-han-kich-hoat', title: '2. Thời hạn bàn giao & kích hoạt tài khoản' },
  { id: '3-dieu-kien-gioi-han', title: '3. Điều kiện & giới hạn cung cấp dịch vụ' },
  { id: '4-chinh-sach-gia-han', title: '4. Chính sách gia hạn & đổi hạng gói' },
  { id: '5-chinh-sach-huy-goi', title: '5. Chính sách hủy đơn & ngừng gia hạn' },
  { id: '6-thong-tin-lien-he', title: '6. Đơn vị cung cấp & hỗ trợ kỹ thuật' },
];

export default function ServiceDeliveryPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <PublicPolicyHeader />

      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <Layers className="h-4 w-4" />
            Vận hành dịch vụ phần mềm trực tuyến (SaaS)
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách cung cấp dịch vụ, gia hạn &amp; hủy gói
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-3xl">
            Công khai phương thức cung ứng phần mềm trực tuyến, thời hạn kích hoạt quyền sử dụng,
            các điều kiện và giới hạn kỹ thuật theo Điều 9 Nghị định số 248/2026/NĐ-CP, cùng quy tắc
            gia hạn và hủy gói dịch vụ trên nền tảng{' '}
            <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (sản phẩm{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong>).
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị cung cấp: <strong className="text-white">{LEGAL_ENTITY.companyName}</strong>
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
            <section id="1-phuong-thuc-cung-cap" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Phương thức cung cấp và bàn giao dịch vụ (Không vận chuyển vật lý)
              </h2>
              <p>
                Nền tảng cung ứng dịch vụ phần mềm dưới mô hình điện toán đám mây{' '}
                <strong>SaaS (Software-as-a-Service)</strong>:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Không phát sinh giao nhận hàng hóa vật lý / Logistics:</strong> Toàn bộ
                  tính năng phần mềm và hạn mức AI Credit được cấp phát, kích hoạt và sử dụng trực
                  tiếp trên trình duyệt web thông qua tài khoản Tổ chức (Organization) mà khách hàng
                  đã đăng ký. Do đó, nền tảng không sử dụng đơn vị vận chuyển hàng hóa và phí vận
                  chuyển luôn bằng <strong>0 VNĐ</strong>.
                </li>
                <li>
                  <strong>Yêu cầu thiết bị phía khách hàng:</strong> Máy tính hoặc thiết bị di động
                  có kết nối Internet ổn định và trình duyệt web hiện đại hỗ trợ HTTPS.
                </li>
              </ul>
            </section>

            <section id="2-thoi-han-kich-hoat" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Thời hạn kích hoạt và xác nhận cung cấp dịch vụ
              </h2>
              <ol className="list-decimal pl-5 space-y-2">
                <li>
                  <strong>Kích hoạt tự động tức thì:</strong> Ngay sau khi khách hàng thanh toán
                  chuyển khoản đúng số tiền và mã nội dung đơn hàng (<code>MKTAxxxxxx</code>) theo{' '}
                  <Link href="/payment-policy" className="text-[#F97316] hover:underline">
                    Chính sách thanh toán
                  </Link>
                  , hệ thống tự động mở khóa quyền lợi gói cước hoặc cộng số dư AI Credit trong vòng{' '}
                  <strong>5–60 giây</strong>.
                </li>
                <li>
                  <strong>Xác nhận bàn giao:</strong> Giao diện màn hình hiển thị thông báo{' '}
                  <em>&ldquo;Thanh toán thành công&rdquo;</em> kèm mã đơn, tên gói và ngày hết hạn
                  mới; đồng thời hệ thống gửi email xác nhận giao dịch tới địa chỉ email đăng ký của
                  Tổ chức.
                </li>
                <li>
                  <strong>Thời hạn xử lý tối đa khi nghẽn kết nối ngân hàng:</strong> Trường hợp hệ
                  thống ngân hàng liên kết bảo trì hoặc khách hàng ghi sai nội dung chuyển khoản dẫn
                  tới trạng thái chờ đối soát (<code>REVIEW_REQUIRED</code>), thời gian kiểm tra và
                  kích hoạt thủ công tối đa không quá <strong>24 giờ làm việc</strong> (hoặc{' '}
                  <strong>1–3 ngày làm việc</strong> nếu cần tra soát sao kê liên ngân hàng) kể từ
                  khi tiếp nhận chứng từ hợp lệ của khách hàng.
                </li>
              </ol>
            </section>

            <section id="3-dieu-kien-gioi-han" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Điều kiện và giới hạn trong việc cung cấp dịch vụ (Điều 9 Nghị định
                248/2026/NĐ-CP)
              </h2>
              <p>
                Để đảm bảo tính minh bạch trước khi khách hàng đặt mua, chúng tôi công khai rõ các
                điều kiện và giới hạn áp dụng đối với dịch vụ như sau:
              </p>
              <ul className="list-disc pl-5 space-y-2.5">
                <li>
                  <strong>Giới hạn về thời gian cung cấp dịch vụ:</strong> Hệ thống phần mềm trực
                  tuyến hoạt động liên tục <strong>24/7</strong> (ngoại trừ các đợt bảo trì hạ tầng
                  định kỳ/khẩn cấp được thông báo trên hệ thống). Hoạt động hỗ trợ tư vấn, xuất hóa
                  đơn và đối soát thủ công được thực hiện theo giờ làm việc quy định của doanh
                  nghiệp.
                </li>
                <li>
                  <strong>Giới hạn về phạm vi địa lý:</strong> Dịch vụ được cung cấp trực tuyến trên
                  toàn lãnh thổ Việt Nam; giao dịch đặt hàng trực tuyến trên website niêm yết và
                  thanh toán bằng Đồng Việt Nam (VNĐ) qua hệ thống ngân hàng tại Việt Nam.
                </li>
                <li>
                  <strong>Điều kiện đối với khách hàng:</strong> Dành cho doanh nghiệp, hộ kinh
                  doanh, tổ chức hoặc cá nhân từ đủ 18 tuổi có đầy đủ năng lực hành vi dân sự theo
                  pháp luật Việt Nam, hoàn tất xác thực địa chỉ email đăng ký tài khoản và cam kết
                  không sử dụng phần mềm cho ngành nghề/nội dung bị pháp luật cấm.
                </li>
                <li>
                  <strong>Giới hạn về số lượng và hạn mức kỹ thuật theo gói:</strong> Mỗi hạng gói (
                  <strong>Basic, Pro, VIP</strong>) có định mức cụ thể về số tài khoản sử dụng gói,
                  tài khoản cộng tác công việc, số chi nhánh, số Fanpage/Zalo OA kết nối, số bài
                  Content SEO/tháng, lượng AI Credit cấp mỗi tháng và dung lượng lưu trữ tệp. Toàn
                  bộ thông số hạn mức được niêm yết công khai từng dòng tại{' '}
                  <Link href="/pricing" className="text-[#F97316] hover:underline">
                    Bảng giá &amp; Bảng so sánh quyền lợi (/pricing)
                  </Link>
                  .
                </li>
                <li>
                  <strong>Quy tắc sử dụng hạn mức theo tháng:</strong> Hạn mức AI Credit và bài viết
                  SEO đi kèm gói thuê bao được cấp mới theo từng tháng sử dụng và không cộng dồn
                  phần dư sang tháng kế tiếp (kể cả khi mua kỳ 6 hoặc 12 tháng). Riêng lượng AI
                  Credit khách hàng mua lẻ bổ sung được giữ riêng trong số dư mua thêm.
                </li>
              </ul>
            </section>

            <section id="4-chinh-sach-gia-han" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Chính sách gia hạn gói dịch vụ và thay đổi hạng gói
              </h2>
              <ul className="list-disc pl-5 space-y-2.5">
                <li>
                  <strong>Gia hạn chủ động (Không tự động trừ tiền):</strong> Trước khi gói dịch vụ
                  hết hạn (trong vòng 15 ngày cuối kỳ, hệ thống hiển thị trạng thái sắp hết hạn{' '}
                  <code>EXPIRING</code>), khách hàng chủ động truy cập trang{' '}
                  <Link href="/pricing" className="text-[#F97316] hover:underline">
                    Bảng giá
                  </Link>{' '}
                  để tạo đơn thanh toán gia hạn kỳ mới (1, 6 hoặc 12 tháng). Hệ thống không tự động
                  thu tiền nếu khách hàng không khởi tạo giao dịch mới.
                </li>
                <li>
                  <strong>Gia hạn cùng hạng gói khi còn thời hạn:</strong> Thời gian sử dụng của đơn
                  gia hạn mới (bao gồm cả tháng tặng thêm nếu có, ví dụ gói Pro/VIP kỳ 6 tháng được
                  tặng thêm 1 tháng thành 7 tháng sử dụng) sẽ được{' '}
                  <strong>cộng nối tiếp trực tiếp vào ngày hết hạn hiện tại</strong>, đảm bảo khách
                  hàng không bị mất bất kỳ ngày sử dụng nào còn lại.
                </li>
                <li>
                  <strong>Thay đổi hạng gói (Nâng/đổi hạng) khi gói cũ còn hạn:</strong> Khi khách
                  hàng thanh toán một hạng gói khác trong lúc gói trả phí hiện tại vẫn còn hiệu lực,
                  hệ thống tự động <strong>lên lịch kích hoạt nối tiếp</strong> gói mới bắt đầu ngay
                  tại thời điểm gói hiện tại kết thúc, giữ trọn vẹn thời gian và quyền lợi của kỳ đã
                  mua trước đó.
                </li>
                <li>
                  <strong>Chuyển đổi từ gói Dùng thử miễn phí (Trial 3 ngày):</strong> Khi nâng cấp
                  từ trạng thái dùng thử sang gói trả phí, thời hạn gói trả phí bắt đầu tính ngay từ
                  thời điểm thanh toán thành công (thời gian dùng thử miễn phí không cộng dồn vào kỳ
                  trả phí).
                </li>
                <li>
                  <strong>Trạng thái tài khoản sau khi hết hạn chưa gia hạn:</strong> Khi quá thời
                  điểm hết hạn mà chưa gia hạn, gói chuyển sang trạng thái <code>EXPIRED</code> và
                  tạm khóa quyền sử dụng các công cụ nghiệp vụ; tuy nhiên khách hàng vẫn đăng nhập
                  được vào trang <strong>Bảng giá (/pricing)</strong>,{' '}
                  <strong>Quản lý Credit (/credits)</strong> và <strong>Cài đặt (/settings)</strong>{' '}
                  để tra cứu thông tin hoặc kích hoạt lại bất kỳ lúc nào.
                </li>
              </ul>
            </section>

            <section id="5-chinh-sach-huy-goi" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Chính sách hủy đơn hàng và hủy / ngừng gia hạn gói dịch vụ
              </h2>
              <ul className="list-disc pl-5 space-y-2.5">
                <li>
                  <strong>
                    Hủy đơn hàng đang chờ thanh toán (<code>PENDING</code>):
                  </strong>{' '}
                  Trước khi thực hiện chuyển khoản, khách hàng có thể bấm nút{' '}
                  <strong>Hủy đơn</strong> ngay trên cửa sổ thanh toán mà không mất bất kỳ chi phí
                  nào. Ngoài ra, đơn chờ thanh toán chưa giao dịch sẽ tự động hết hiệu lực (
                  <code>EXPIRED</code>) sau <strong>30 phút</strong>, hoặc tự động hủy khi khách
                  hàng tạo một đơn chọn gói mới.
                </li>
                <li>
                  <strong>Ngừng gia hạn gói dịch vụ đang sử dụng:</strong> Khách hàng có toàn quyền
                  quyết định không tiếp tục gia hạn cho chu kỳ tiếp theo mà{' '}
                  <strong>
                    không phải thông báo trước và không chịu bất kỳ khoản phí phạt chấm dứt hợp đồng
                    nào
                  </strong>
                  . Tài khoản vẫn được duy trì đầy đủ quyền lợi của gói đã thanh toán cho tới hết
                  ngày kết thúc chu kỳ hiện tại.
                </li>
                <li>
                  <strong>Hoàn tiền khi hủy do lỗi kỹ thuật hoặc thanh toán sai sót:</strong> Đối
                  với gói đã thanh toán và kích hoạt, việc xem xét hoàn tiền thực hiện theo đúng
                  điều kiện công bố tại{' '}
                  <Link href="/refund-policy" className="text-[#F97316] hover:underline">
                    Chính sách hoàn tiền
                  </Link>
                  .
                </li>
                <li>
                  <strong>Đóng tài khoản và xóa dữ liệu trước hạn:</strong> Trường hợp khách hàng
                  muốn ngừng sử dụng hoàn toàn và yêu cầu xóa tài khoản/dữ liệu liên kết trước khi
                  hết kỳ hạn, khách hàng thực hiện theo quy trình tại{' '}
                  <Link href="/privacy" className="text-[#F97316] hover:underline">
                    Chính sách bảo mật
                  </Link>{' '}
                  và{' '}
                  <Link href="/facebook/data-deletion" className="text-[#F97316] hover:underline">
                    Hướng dẫn xóa dữ liệu
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <section id="6-thong-tin-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                6. Đơn vị cung ứng dịch vụ và hỗ trợ kỹ thuật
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
