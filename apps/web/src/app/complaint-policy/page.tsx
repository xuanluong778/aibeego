import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageSquareWarning, ChevronRight } from 'lucide-react';
import { LEGAL_ENTITY } from '@/config/legal';
import { LegalCompanyCard } from '@/components/shared/legal-company-card';
import { LegalFooter } from '@/components/shared/legal-footer';
import { PublicPolicyHeader } from '@/components/shared/public-policy-header';

export const metadata: Metadata = {
  title: 'Chính sách tiếp nhận & giải quyết khiếu nại | Ai Bee Go',
  description: `Cơ chế tiếp nhận trực tuyến, quy trình xử lý, cam kết thời hạn phản hồi và giải quyết phản ánh, khiếu nại của ${LEGAL_ENTITY.companyName} (MST: ${LEGAL_ENTITY.taxId}).`,
  alternates: {
    canonical: `${LEGAL_ENTITY.siteUrl}/complaint-policy`,
  },
  robots: { index: true, follow: true },
};

const sections = [
  { id: '1-nguyen-tac', title: '1. Nguyên tắc tiếp nhận & giải quyết' },
  { id: '2-kenh-tiep-nhan', title: '2. Kênh tiếp nhận trực tuyến & Hồ sơ' },
  { id: '3-quy-trinh-4-buoc', title: '3. Quy trình 4 bước giải quyết khiếu nại' },
  { id: '4-thoi-han-xu-ly', title: '4. Thời hạn phản hồi & giải quyết từng vấn đề' },
  { id: '5-trach-nhiem-tranh-chap', title: '5. Phân định trách nhiệm & Cơ quan tài phán' },
  { id: '6-dau-moi-lien-he', title: '6. Đầu mối tiếp nhận chính thức' },
];

export default function ComplaintPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground scroll-smooth">
      <PublicPolicyHeader />

      <div className="border-b border-white/5 bg-gradient-to-b from-[#1A6B52]/30 to-transparent py-10 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F97316] mb-3">
            <MessageSquareWarning className="h-4 w-4" />
            Hệ thống tiếp nhận &amp; bảo vệ quyền lợi người tiêu dùng
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
            Chính sách tiếp nhận &amp; giải quyết khiếu nại
          </h1>
          <p className="mt-4 text-base text-muted-foreground max-w-3xl">
            Công khai kênh tiếp nhận trực tuyến, quy trình xác minh, thời hạn phản hồi ban đầu và
            thời hạn giải quyết dự kiến cho từng loại vấn đề phát sinh trên nền tảng{' '}
            <strong className="text-white">{LEGAL_ENTITY.ecommerceDomain}</strong> (sản phẩm{' '}
            <strong className="text-white">{LEGAL_ENTITY.brandName}</strong>) theo Luật Thương mại
            điện tử số 122/2025/QH15 và Nghị định số 248/2026/NĐ-CP.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span>
              Đơn vị chịu trách nhiệm:{' '}
              <strong className="text-white">{LEGAL_ENTITY.companyName}</strong>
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
            <section id="1-nguyen-tac" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                1. Nguyên tắc tiếp nhận và giải quyết phản ánh, khiếu nại
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Là chủ quản nền tảng thương mại điện tử kinh doanh trực tiếp,{' '}
                  <strong>{LEGAL_ENTITY.companyName}</strong> chịu trách nhiệm trực tiếp tiếp nhận,
                  xác minh và giải quyết mọi phản ánh, khiếu nại của khách hàng liên quan đến chất
                  lượng dịch vụ phần mềm, giao dịch thanh toán, kích hoạt gói, hóa đơn và bảo mật
                  thông tin cá nhân trên nền tảng.
                </li>
                <li>
                  Mọi khiếu nại được xử lý trên nguyên tắc thượng tôn pháp luật, khách quan, minh
                  bạch bằng chứng kỹ thuật (nhật ký hệ thống, lịch sử đơn hàng, sao kê ngân hàng) và
                  ưu tiên thương lượng để bảo vệ tối đa quyền lợi chính đáng của khách hàng.
                </li>
              </ul>
            </section>

            <section id="2-kenh-tiep-nhan" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                2. Các kênh tiếp nhận phản ánh, khiếu nại trực tuyến
              </h2>
              <p>
                Khách hàng có thể gửi yêu cầu hỗ trợ hoặc khiếu nại trực tuyến bất kỳ lúc nào qua
                các kênh chính thức sau:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>
                    Kênh 1 — Email tiếp nhận khiếu nại trực tuyến (ưu tiên lưu vết hồ sơ):
                  </strong>{' '}
                  Gửi tới{' '}
                  <a
                    href={`mailto:${LEGAL_ENTITY.email}?subject=${encodeURIComponent('[Khiếu nại / Hỗ trợ] Ai Bee Go - Mã đơn: ')}`}
                    className="text-[#F97316] hover:underline font-medium"
                  >
                    {LEGAL_ENTITY.email}
                  </a>{' '}
                  (kèm email tài khoản, mã đơn hàng <code>MKTAxxxxxx</code> nếu liên quan tới thanh
                  toán, mô tả sự việc và ảnh chụp màn hình/chứng từ).
                </li>
                <li>
                  <strong>Kênh 2 — Điện thoại / Hotline hỗ trợ trực tiếp:</strong> Gọi{' '}
                  <a
                    href={`tel:${LEGAL_ENTITY.phone.replace(/\s/g, '')}`}
                    className="text-white font-semibold hover:underline"
                  >
                    {LEGAL_ENTITY.phone}
                  </a>{' '}
                  để được ghi nhận khẩn cấp và hướng dẫn bổ sung chứng từ đối soát.
                </li>
                <li>
                  <strong>
                    Kênh 3 — Văn bản gửi trực tiếp hoặc qua bưu điện về trụ sở công ty:
                  </strong>{' '}
                  {LEGAL_ENTITY.companyName} — {LEGAL_ENTITY.address}.
                </li>
              </ul>
            </section>

            <section id="3-quy-trinh-4-buoc" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                3. Quy trình 4 bước giải quyết phản ánh, khiếu nại
              </h2>
              <ol className="list-decimal pl-5 space-y-2.5">
                <li>
                  <strong>Bước 1 — Tiếp nhận &amp; phản hồi xác nhận ban đầu:</strong> Bộ phận Chăm
                  sóc khách hàng ghi nhận hồ sơ, phân loại nhóm vấn đề và gửi phản hồi xác nhận đã
                  tiếp nhận yêu cầu trong vòng <strong>24 giờ làm việc</strong>.
                </li>
                <li>
                  <strong>Bước 2 — Kiểm tra &amp; xác minh dữ liệu:</strong> Phối hợp bộ phận Kỹ
                  thuật / Kế toán kiểm tra nhật ký giao dịch (Audit log), trạng thái đối soát
                  SePay/ngân hàng, lịch sử trừ/hoàn AI Credit hoặc nhật ký vận hành tính năng.
                </li>
                <li>
                  <strong>Bước 3 — Đề xuất phương án &amp; thực thi khắc phục:</strong> Thông báo rõ
                  nguyên nhân và thực hiện giải pháp khắc phục tương ứng (kích hoạt bù gói cước,
                  hoàn lại AI Credit bị trừ lỗi, cập nhật bản vá kỹ thuật, hoặc thực hiện hoàn tiền
                  theo{' '}
                  <Link href="/refund-policy" className="text-[#F97316] hover:underline">
                    Chính sách hoàn tiền
                  </Link>
                  ).
                </li>
                <li>
                  <strong>Bước 4 — Xác nhận hoàn tất &amp; lưu trữ hồ sơ:</strong> Gửi thông báo kết
                  quả xử lý cuối cùng qua email cho khách hàng và lưu hồ sơ phục vụ kiểm tra chất
                  lượng dịch vụ.
                </li>
              </ol>
            </section>

            <section id="4-thoi-han-xu-ly" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                4. Cam kết thời hạn phản hồi và giải quyết theo từng loại vấn đề
              </h2>
              <div className="overflow-x-auto rounded-lg border border-white/10 not-prose">
                <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                  <thead className="bg-white/5 text-white">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Nhóm vấn đề phát sinh</th>
                      <th className="px-4 py-3 font-semibold">Phản hồi ban đầu</th>
                      <th className="px-4 py-3 font-semibold">Thời hạn giải quyết dự kiến</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-white/85">
                    <tr>
                      <td className="px-4 py-3">
                        Đơn thanh toán VietQR chậm kích hoạt, sai nội dung CK (
                        <code>REVIEW_REQUIRED</code>)
                      </td>
                      <td className="px-4 py-3">Trong 24 giờ làm việc</td>
                      <td className="px-4 py-3 font-medium text-emerald-300">
                        1 – 3 ngày làm việc
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        Sự cố kỹ thuật tính năng gói cước, sai lệch khấu trừ AI Credit
                      </td>
                      <td className="px-4 py-3">Trong 24 giờ làm việc</td>
                      <td className="px-4 py-3 font-medium text-emerald-300">
                        3 – 7 ngày làm việc
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        Yêu cầu xóa dữ liệu liên kết kênh / khiếu nại quyền dữ liệu cá nhân
                      </td>
                      <td className="px-4 py-3">Trong 24 giờ làm việc</td>
                      <td className="px-4 py-3 font-medium text-emerald-300">
                        72 giờ làm việc (xóa liên kết) / 3 – 7 ngày làm việc (khiếu nại)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        Yêu cầu hoàn tiền giao dịch chuyển trùng, chuyển dư hoặc lỗi không kích hoạt
                        được
                      </td>
                      <td className="px-4 py-3">Trong 24 giờ làm việc</td>
                      <td className="px-4 py-3 font-medium text-emerald-300">
                        5 – 7 ngày làm việc (kể từ khi đủ thông tin TK nhận hoàn)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3">
                        Vụ việc phức tạp cần tra soát liên ngân hàng hoặc đối tác hạ tầng thứ ba
                      </td>
                      <td className="px-4 py-3">Trong 24 giờ làm việc</td>
                      <td className="px-4 py-3 font-medium text-amber-200">
                        Tối đa không quá 15 ngày làm việc (có thông báo tiến độ)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="5-trach-nhiem-tranh-chap" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                5. Phân định trách nhiệm và giải quyết tranh chấp
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Trách nhiệm của {LEGAL_ENTITY.companyName}:</strong> Đảm bảo cung cấp đúng
                  phạm vi tính năng, thời hạn gói và hạn mức niêm yết; bảo mật dữ liệu theo cam kết;
                  khắc phục lỗi kỹ thuật thuộc phần mềm và hoàn trả đầy đủ các khoản thu sai/thu
                  trùng theo chính sách công bố; phối hợp cung cấp hồ sơ, dữ liệu giao dịch khi có
                  yêu cầu từ cơ quan quản lý nhà nước có thẩm quyền.
                </li>
                <li>
                  <strong>Trách nhiệm của Khách hàng:</strong> Cung cấp trung thực thông tin tài
                  khoản và bằng chứng giao dịch khi gửi khiếu nại; bảo mật tài khoản đăng nhập và
                  tuân thủ quy định pháp luật về nội dung tiếp thị do mình xuất bản.
                </li>
                <li>
                  <strong>Thương lượng &amp; Cơ quan giải quyết tranh chấp:</strong> Trường hợp hai
                  bên không đạt được thỏa thuận sau quá trình giải quyết khiếu nại và thương lượng
                  trong vòng <strong>30 ngày</strong>, khách hàng hoặc công ty có quyền đưa vụ việc
                  ra cơ quan bảo vệ quyền lợi người tiêu dùng có thẩm quyền hoặc{' '}
                  <strong>Tòa án nhân dân có thẩm quyền tại Thành phố Hồ Chí Minh</strong> để giải
                  quyết theo pháp luật Việt Nam.
                </li>
              </ul>
            </section>

            <section id="6-dau-moi-lien-he" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold text-white border-b border-white/10 pb-2">
                6. Đầu mối tiếp nhận phản ánh và khiếu nại chính thức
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
