import type { LandingPageSpec } from './landing-page-types';
import type {
  TemplateContentBrief,
  TemplateContentImage,
  TemplateContentProposal,
  TemplateContentSlot,
} from './landing-page-template-content';
import { isGenericTemplateHeading, templateHeadingKey } from './landing-page-template-copy-quality';
import { templateFormRole } from './landing-page-template-form-semantics';
import { isTemplateScheduleIso } from './landing-page-template-controls';
import { templateImageTopicMatch } from './landing-page-template-media-quality';

export type TemplateContentReviewIssue = {
  blockId: string;
  slotIds: string[];
  kind:
    | 'pending-hide'
    | 'pending-show'
    | 'missing-content'
    | 'unapplied-heading'
    | 'generic-heading'
    | 'duplicate-heading'
    | 'unapplied-content'
    | 'missing-proposal'
    | 'off-topic-content'
    | 'unverified-image'
    | 'duplicate-form-label'
    | 'form-field-role'
    | 'cta-expectation'
    | 'countdown-purpose'
    | 'repeated-content'
    | 'service-image-mismatch'
    | 'incomplete-faq-answer';
  message: string;
};

function normalizeTopic(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

/** Conservative mismatch checks for the Spa/course conversion, not a general semantic guarantee. */
function hasConflictingCourseCopy(text: string, brief?: TemplateContentBrief) {
  if (!brief) return false;
  const topic = normalizeTopic(`${brief.brandName} ${brief.productName} ${brief.description}`);
  if (!/\bspa\b|dieu khac|chan may|cham soc da|tham my|phun xam/.test(topic)) return false;
  const copy = normalizeTopic(text);
  const seo = /\bseo\b|\bonpage\b|\binternal link\b|\bgoogle\b.*\bentity\b/;
  if (!seo.test(topic) && seo.test(copy)) return true;
  const course = /khoa hoc|giao trinh|hoc phi|hoc vien|lo trinh hoc|phuong phap dao tao/;
  return !course.test(topic) && course.test(copy);
}

/** Inspect the actual preview, including partial selection and user edits, not just AI output. */
export function reviewTemplateContent(
  preview: LandingPageSpec,
  slots: TemplateContentSlot[],
  proposals: TemplateContentProposal[],
  options: {
    brief?: TemplateContentBrief;
    snapshot?: LandingPageSpec;
    images?: TemplateContentImage[];
  } = {},
): TemplateContentReviewIssue[] {
  const visible = new Map(
    preview.blocks.filter((b) => b.enabled !== false && !b.hidden).map((b) => [b.id, b]),
  );
  const byId = new Map(proposals.map((p) => [p.slotId, p]));
  const issues: TemplateContentReviewIssue[] = [];
  for (const block of visible.values()) {
    if (block.type === 'Countdown' && block.clockMode !== 'offer' && options.brief) {
      const brief = options.brief;
      if (
        !brief.countdownPurpose?.trim() ||
        brief.countdownConfirmed !== true ||
        !isTemplateScheduleIso(brief.schedule || '') ||
        Date.parse(brief.schedule || '') <= Date.now() ||
        Date.parse(block.endsAt || '') !== Date.parse(brief.schedule || '')
      )
        issues.push({
          blockId: block.id,
          slotIds: slots
            .filter((s) => s.blockId === block.id && s.field === 'endsAt')
            .map((s) => s.id),
          kind: 'countdown-purpose',
          message:
            'Cần xác nhận đồng hồ đếm tới sự kiện/ưu đãi nào và lịch kết thúc tương ứng. Nếu chỉ nhận tư vấn thường xuyên, có thể duyệt ẩn đồng hồ.',
        });
    }
    if (block.type !== 'LeadForm') continue;
    const labels = new Map<string, string>();
    for (const field of block.fields) {
      const slot = slots.find(
        (s) => s.blockId === block.id && s.itemId === field.id && s.field === 'label',
      );
      if (
        !slot ||
        (slot.elementId && preview.meta?.elementHidden?.[slot.elementId]) ||
        preview.meta?.elementHidden?.[`${block.id}::item:${field.id}`]
      )
        continue;
      const key = normalizeTopic(field.label || '')
        .trim()
        .replace(/\s+/g, ' ');
      const prior = labels.get(key);
      if (key && prior)
        issues.push({
          blockId: block.id,
          slotIds: [prior, slot.id],
          kind: 'duplicate-form-label',
          message:
            'Hai ô có cùng nhãn. Kiểm tra để khách phân biệt dịch vụ, thời gian và nội dung cần tư vấn.',
        });
      else if (key) labels.set(key, slot.id);
      const role = templateFormRole(field.name, field.fieldType);
      if (
        role === 'unknown' ||
        (['service', 'date', 'time'].includes(role) &&
          /mong muon rieng|nhu cau cua ban|ho va ten/.test(key))
      )
        issues.push({
          blockId: block.id,
          slotIds: [slot.id],
          kind: 'form-field-role',
          message:
            role === 'unknown'
              ? 'Trường tùy chỉnh được giữ nguyên. Kiểm tra nhãn và ví dụ đúng loại thông tin cần thu thập.'
              : 'Nhãn chưa đúng ý nghĩa trường. Ô dịch vụ và thời gian cần hướng dẫn khác nhau.',
        });
    }
  }
  const pendingHide = new Set<string>();
  const pendingItems = new Set<string>();
  for (const slot of slots) {
    const p = byId.get(slot.id);
    if (slot.kind === 'visibility' && p?.action === 'show' && !visible.has(slot.blockId))
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind: 'pending-show',
        message:
          'Khối báo giá/ưu đãi đang ẩn. Duyệt hiển thị khối để khách hàng nhìn thấy giá đã nhập.',
      });
    if (slot.itemId && pendingHide.has(slot.blockId)) continue;
    if (
      slot.kind === 'visibility' &&
      p?.action === 'hide' &&
      p.status === 'missing' &&
      visible.has(slot.blockId) &&
      !(slot.elementId && preview.meta?.elementHidden?.[slot.elementId])
    ) {
      if (slot.itemId) pendingItems.add(`${slot.blockId}:${slot.itemId}`);
      else pendingHide.add(slot.blockId);
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind: 'pending-hide',
        message: `${slot.itemId ? 'Thẻ' : 'Khối'} thiếu dữ kiện xác nhận vẫn đang hiển thị. Bổ sung nội dung hoặc duyệt ẩn.`,
      });
    }
  }
  const missing = new Map<string, string[]>();
  const headings = new Map<string, string>();
  const descriptions: Array<{ blockId: string; slotId: string; words: Set<string> }> = [];
  for (const slot of slots) {
    const p = byId.get(slot.id);
    if (
      (slot.kind !== 'text' && slot.kind !== 'image') ||
      pendingHide.has(slot.blockId) ||
      pendingItems.has(`${slot.blockId}:${slot.itemId}`)
    )
      continue;
    const block = visible.get(slot.blockId);
    if (slot.blockId !== '@page' && !block) continue;
    const hidden = preview.meta?.elementHidden || {};
    const parentId = slot.itemId ? `${slot.blockId}::item:${slot.itemId}` : '';
    if (
      (slot.elementId && hidden[slot.elementId]) ||
      hidden[slot.id] ||
      (parentId && hidden[parentId]) ||
      (slot.field === 'imageStyle.alt' &&
        hidden[`${slot.blockId}::${slot.itemId ? `itemImage:${slot.itemId}` : 'image'}`])
    )
      continue;
    let value: any = slot.blockId === '@page' ? preview : block;
    if (slot.itemId)
      value = value?.[slot.collection || 'items']?.find((item: any) => item.id === slot.itemId);
    for (const part of slot.field.split('.')) value = value?.[part];
    const current = value == null ? '' : String(value);
    if (options.brief && slot.blockType === 'FAQ' && slot.field === 'answer' && slot.itemId) {
      const item = (
        block as Extract<LandingPageSpec['blocks'][number], { type: 'FAQ' }> | undefined
      )?.items?.find((i) => i.id === slot.itemId);
      if (
        item &&
        /chi phí|giá|thời gian thực hiện/i.test(item.question || '') &&
        /để lại thông tin|gửi câu hỏi|qua biểu mẫu|liên hệ|tư vấn chi tiết/i.test(current) &&
        !/\d/.test(current)
      )
        issues.push({
          blockId: slot.blockId,
          slotIds: [slot.id],
          kind: 'incomplete-faq-answer',
          message:
            'Câu trả lời chưa có thông tin chi phí/thời lượng cụ thể. Bổ sung dữ kiện đã xác nhận hoặc duyệt cách trả lời nhận báo giá.',
        });
    }
    if (
      slot.kind === 'text' &&
      ['description', 'subheadline', 'body', 'answer'].includes(slot.field) &&
      current.length >= 120
    ) {
      const words = new Set(normalizeTopic(current).match(/[a-z0-9]+/g) || []);
      if (words.size >= 18) {
        const repeated = descriptions.find((prior) => {
          if (prior.blockId === slot.blockId) return false;
          const common = [...words].filter((word) => prior.words.has(word)).length;
          return common / (words.size + prior.words.size - common) >= 0.88;
        });
        if (repeated)
          issues.push({
            blockId: slot.blockId,
            slotIds: [slot.id],
            kind: 'repeated-content',
            message:
              'Đoạn này lặp nhiều nội dung của Section khác. Cân nhắc bổ sung thông tin riêng; hệ thống không tự xóa phần đã viết.',
          });
        descriptions.push({ blockId: slot.blockId, slotId: slot.id, words });
      }
    }
    if (
      options.brief?.goal === 'consult' &&
      slot.role === 'cta' &&
      ['form', 'submit'].includes(slot.actionType || '') &&
      /giữ (?:lịch|chỗ)|đặt hẹn|báo giá ngay|xác nhận lịch/i.test(current)
    )
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind: 'cta-expectation',
        message:
          'Nút đang gợi ý giữ chỗ/đặt hẹn hoặc báo giá ngay. Kiểm tra: thao tác hiện chỉ gửi yêu cầu tư vấn.',
      });
    if (!p && current.trim() && !['alt', 'form-label'].includes(slot.role)) {
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind: 'missing-proposal',
        message: `${slot.label} chưa có đề xuất; nội dung đang hiển thị cần được rà soát.`,
      });
    }
    if (slot.kind === 'text' && hasConflictingCourseCopy(current, options.brief)) {
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind: 'off-topic-content',
        message: `${slot.label} còn nội dung khóa học/SEO chưa phù hợp dịch vụ đang chọn${slot.locked ? ' (vị trí đang khóa)' : ''}. Kiểm tra trước khi sử dụng.`,
      });
    }
    if (slot.kind === 'image' && current && p && p.status !== 'missing') {
      const proposedImage = options.images?.find((image) => image.id === p.imageId);
      const match = options.brief
        ? templateImageTopicMatch(options.brief.productName, {
            name: proposedImage?.name,
            url: current,
          })
        : 'unknown';
      if (match === 'mismatch')
        issues.push({
          blockId: slot.blockId,
          slotIds: [slot.id],
          kind: 'service-image-mismatch',
          message:
            'Ảnh có dấu hiệu thuộc chủ đề khác dịch vụ. Chọn ảnh đúng dịch vụ; không dùng làm bằng chứng kết quả thực tế.',
        });
      else if (match === 'unknown' && p.source !== 'user')
        issues.push({
          blockId: slot.blockId,
          slotIds: [slot.id],
          kind: 'unverified-image',
          message:
            'Chưa xác định được ảnh có đúng dịch vụ không. Xem ảnh và xác nhận hoặc chọn ảnh khác.',
        });
      if (
        p.status === 'unchanged' ||
        (proposedImage && proposedImage.url !== current) ||
        (proposedImage?.url === slot.current && current === slot.current && p.source !== 'user')
      ) {
        issues.push({
          blockId: slot.blockId,
          slotIds: [slot.id],
          kind: 'unverified-image',
          message:
            'Ảnh cũ/chưa thay vẫn đang hiển thị. Xác nhận ảnh đúng dịch vụ, chọn ảnh khác hoặc duyệt ẩn.',
        });
      }
    }
    if (slot.role === 'alt' && p?.status === 'missing')
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind: 'unverified-image',
        message:
          'Cần mô tả đúng nội dung ảnh. Không tự dùng tên dịch vụ thay cho mô tả ảnh chưa xác nhận.',
      });
    if (slot.field === 'headline' && !['Header', 'Footer'].includes(slot.blockType) && current) {
      if (isGenericTemplateHeading(current))
        issues.push({
          blockId: slot.blockId,
          slotIds: [slot.id],
          kind: 'generic-heading',
          message:
            'Tiêu đề còn là nhãn mẫu. Viết rõ giá trị hoặc câu hỏi của khách hàng cho phần này.',
        });
      const key = templateHeadingKey(current);
      if (headings.has(key))
        issues.push({
          blockId: slot.blockId,
          slotIds: [slot.id],
          kind: 'duplicate-heading',
          message:
            'Tiêu đề trùng với phần khác. Mỗi phần cần trả lời một câu hỏi riêng trong hành trình mua hàng.',
        });
      else headings.set(key, slot.id);
    }
    if (
      p?.status === 'missing' &&
      !['alt', 'form-label'].includes(slot.role) &&
      (slot.kind !== 'image' || !!current)
    ) {
      missing.set(slot.blockId, [...(missing.get(slot.blockId) || []), slot.id]);
    } else if (p?.status === 'ready' && p.text && p.text !== current) {
      issues.push({
        blockId: slot.blockId,
        slotIds: [slot.id],
        kind:
          slot.field === 'headline' || slot.field === 'seo.title'
            ? 'unapplied-heading'
            : 'unapplied-content',
        message: `${slot.label} đang hiển thị chưa dùng đề xuất mới${slot.locked ? ' vì vị trí đang khóa' : ''}. Kiểm tra để tránh sót nội dung cũ.`,
      });
    }
  }
  for (const [blockId, slotIds] of missing)
    issues.push({
      blockId,
      slotIds,
      kind: 'missing-content',
      message: `${slotIds.length} vị trí chưa có đề xuất đủ dữ kiện. Nội dung hiện tại cần được kiểm tra.`,
    });
  const seenIssues = new Set<string>();
  return issues.filter((issue) => {
    const key = JSON.stringify([issue.kind, issue.blockId, [...issue.slotIds].sort()]);
    if (seenIssues.has(key)) return false;
    seenIssues.add(key);
    return true;
  });
}
