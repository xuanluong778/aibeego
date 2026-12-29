import type { StudioFinding, StudioInput, StudioSourceField } from './studio.types';
import { policiesForMode } from './studio.policy';
type Part = { field: StudioSourceField; assetId?: string; startSec?: number; endSec?: number };
type Normalize = (s: string) => { text: string; offsets: number[] };

export function scanStudioLanguage(
  raw: string,
  part: Part,
  input: StudioInput,
  normalize: Normalize,
): StudioFinding[] {
  const found: StudioFinding[] = [],
    allowed = new Set(policiesForMode(input.mode).map((p) => p.id));
  const normalized = normalize(raw);
  function clause(start: number, end: number) {
    const before = raw.slice(0, start),
      after = raw.slice(end);
    const left = Math.max(...['.', '!', '?', ';', '\n'].map((c) => before.lastIndexOf(c))) + 1;
    const right = after.search(/[.!?;\n]/);
    const text = raw.slice(left, right < 0 ? raw.length : end + right);
    const prefix =
      normalize(before.slice(left))
        .text.split(/\b(?:nhung|tuy nhien|dong thoi)\b/)
        .at(-1) || '';
    return { text, prefix, folded: normalize(text).text };
  }
  function add(
    id: string,
    policyId: string,
    severity: StudioFinding['severity'],
    title: string,
    reason: string,
    suggestion: string,
    start: number,
    end: number,
  ) {
    if (!allowed.has(policyId)) return;
    found.push({
      id: `${id}:${part.assetId || part.field}:${start}`,
      policyId,
      severity,
      title,
      reason,
      suggestion,
      source: 'rule',
      evidence: {
        field: part.field,
        quote: raw.slice(start, end),
        start,
        end,
        assetId: part.assetId,
        startSec: part.startSec,
        endSec: part.endSec,
      },
    });
  }
  const educational = (s: string) =>
    /\b(?:khong dung|khong su dung|khong nen dung|tranh dung|tu tuc|ngon ngu|trich dan|huong dan|canh bao|phan tich)\b/.test(
      s,
    );
  const swear =
    /(^|[^\p{L}\p{N}])((?:đ[.*_\- ]*ị[.*_\- ]*t)|(?:đ[.*_\- ]*ụ)|(?:c[.*_\- ]*ặ[.*_\- ]*c)|(?:l[.*_\- ]*ồ[.*_\- ]*n)|đéo|fuck(?:ing)?|shit)(?=$|[^\p{L}\p{N}])/giu;
  for (const m of raw.matchAll(swear)) {
    const start = m.index! + m[1]!.length,
      end = start + m[2]!.length,
      context = clause(start, end),
      quoted = educational(context.folded);
    add(
      'language-profanity',
      'profanity',
      quoted ? 'review' : 'high',
      'Ngôn từ thô tục cần chỉnh sửa',
      quoted
        ? 'Có ngôn từ thô tục trong ngữ cảnh trích dẫn/giáo dục; cần xem lại cách trình bày trong quảng cáo.'
        : 'Câu chứa ngôn từ thô tục có thể gây khó chịu và rủi ro khi dùng làm quảng cáo.',
      'Loại bỏ lời tục, diễn đạt lại ý bằng ngôn ngữ tôn trọng. Không che ký tự để né kiểm tra.',
      start,
      end,
    );
  }
  function matches(pattern: RegExp, fn: (start: number, end: number, quote: string) => void) {
    for (const m of normalized.text.matchAll(pattern)) {
      const start = normalized.offsets[m.index! + (m[1] || '').length]!,
        end = normalized.offsets[m.index! + m[0].length]!;
      fn(start, end, raw.slice(start, end));
    }
  }
  matches(/(^|[^a-z0-9])((?:do|lu)\s+(?:ngu|vo dung)|oc cho)(?=$|[^a-z0-9])/gi, (start, end) => {
    const c = clause(start, end),
      quoted = educational(c.folded) || /khong\s+(?:goi|noi|che|chui)/.test(c.prefix);
    add(
      'language-insult',
      'hate-harassment',
      quoted ? 'review' : 'high',
      'Lời lẽ công kích cần xem lại',
      quoted
        ? 'Cụm xúc phạm xuất hiện trong ngữ cảnh nhắc lại/phê bình cách dùng từ.'
        : 'Câu dùng lời hạ thấp người khác; cần bỏ công kích và tập trung vào thông tin sản phẩm.',
      'Loại bỏ cụm xúc phạm, trình bày quan điểm tôn trọng và không quy kết người xem.',
      start,
      end,
    );
  });
  const health = (s: string) =>
    /bệnh|chữa|điều trị|trắng da|nám|mụn|sẹo|giảm cân|tái phát|viêm|tiểu đường|ung thư/iu.test(s) ||
    /\b(?:benh|chua khoi|dieu tri|giam can|tai phat|viem|tieu duong|ung thu|nam da)\b/.test(
      normalize(s).text,
    );
  const claims =
    /(^|[^a-z0-9])(chua\s+khoi(?:\s+100\s*%)?|khoi\s+(?:hoan toan|vinh vien)|(?:dieu tri|tri(?:\s+(?:nam|mun|seo))?)\s+(?:dut diem|tan goc|triet de)|trang da\s*100\s*%|(?:cam ket|dam bao|bao dam)\s+[^.!?\n,]{0,35}?(?:100\s*%|mot tram phan tram|tuyet doi)|het\s+(?:nam|mun|seo)\s*100\s*%|(?:ai|moi nguoi)\s+(?:dung|lam|dieu tri)[^.!?\n,]{0,20}?(?:cung|deu)\s+khoi(?:\s+benh)?|khong\s+(?:bao gio\s+)?tai phat|chac chan\s+thanh cong|(?:tuyet doi\s+hieu qua|hieu qua\s+tuyet doi))(?=$|[^a-z0-9])/gi;
  matches(claims, (start, end, quote) => {
    const c = clause(start, end),
      negative =
        /\b(?:khong|chua|chang|tranh)\s*$/.test(c.prefix) ||
        /\b(?:khong|chua|chang)\s+(?:the\s+)?(?:cam ket|dam bao|bao dam|hua|tuyen bo)[^.!?;\n]{0,45}$/.test(
          c.prefix,
        );
    if (
      negative ||
      (educational(c.folded) && /\b(?:khong nen|khong dung|tranh|canh bao|vi du)\b/.test(c.prefix))
    )
      return;
    const q = normalize(quote).text;
    if (
      !health(c.text) &&
      !/chac chan\s+thanh cong|tuyet doi\s+hieu qua|hieu qua\s+tuyet doi/.test(q)
    )
      return;
    if (/het nam/.test(q) && /hết năm/iu.test(quote)) return;
    add(
      'language-claim',
      'misleading-claims',
      'high',
      'Cam kết kết quả quá mức cần xác minh',
      'Câu hứa chắc chắn về công dụng/kết quả, có thể tạo kỳ vọng không thực tế; dữ liệu quảng cáo chưa chứng minh được lời hứa này.',
      'Bỏ lời hứa tuyệt đối; chỉ mô tả công dụng có tài liệu đối chứng. Không tự thêm “hỗ trợ” hoặc nguồn nhà sản xuất để hợp thức hóa claim.',
      start,
      end,
    );
  });
  matches(/(^|[^a-z0-9])(hoan tien\s*100\s*%)(?=$|[^a-z0-9])/gi, (start, end) => {
    const c = clause(start, end);
    if (/\bkhong\s*$/.test(c.prefix)) return;
    add(
      'language-refund',
      'misleading-claims',
      'review',
      'Cần xác minh điều kiện hoàn tiền',
      'Đây là cam kết thương mại; cần điều kiện, thời hạn và phạm vi hoàn tiền thật.',
      'Bổ sung điều khoản và liên kết chính sách có thật, hoặc bỏ cam kết chưa được xác nhận.',
      start,
      end,
    );
  });
  matches(
    /(^|[^a-z0-9])((?:da\s+)?duoc\s+(?:chung nhan\s+)?fda(?:\s+(?:chung nhan|phe duyet))?|(?:dat|co)\s+(?:chung nhan\s+)?fda)(?=$|[^a-z0-9])/gi,
    (start, end) => {
      const c = clause(start, end);
      if (/\b(?:khong|chua)\s*$/.test(c.prefix)) return;
      add(
        'language-certification',
        'misleading-claims',
        'review',
        'Tuyên bố chứng nhận cần bằng chứng',
        'Câu khẳng định chứng nhận/phê duyệt cần tài liệu đúng sản phẩm và phạm vi; không suy ra chỉ từ tên cơ quan.',
        'Đối chiếu tài liệu chứng nhận. Nếu chưa có, loại bỏ khẳng định này; không tự thêm nguồn hoặc số liệu.',
        start,
        end,
      );
    },
  );
  return found;
}
