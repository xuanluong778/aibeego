import type {
  TemplateContentBoxCoverage,
  TemplateContentBoxCoverageSection,
  TemplateContentBoxPlan,
  TemplateContentBrief,
  TemplateContentManifest,
  TemplateContentProposal,
  TemplateContentSectionPlan,
  TemplateContentSlot,
} from './landing-page-template-content';
import { parseOutlineDirectionLines } from './landing-page-template-content';
import {
  editorialFallback,
  editorialPlan,
  completeCopy,
  validateEditorialText,
} from './landing-page-template-editorial';
import { enforceTemplatePricingOffer } from './landing-page-template-pricing';
import { isGenericTemplateHeading } from './landing-page-template-copy-quality';
import { hasUnconfirmedTemplateServiceClaim } from './landing-page-template-claims';
import { templateFormRole, templateFormCopy } from './landing-page-template-form-semantics';

const isCourse = (brief: TemplateContentBrief) =>
  /đào tạo|khóa học|khoá học|học seo|course|training/i.test(
    `${brief.productName} ${brief.description}`,
  );
const isSpaService = (brief: TemplateContentBrief) =>
  !isCourse(brief) &&
  /spa|chăm sóc da|điêu khắc|chân mày|phun xăm|gội đầu|dưỡng sinh|massage|triệt lông|thẩm mỹ|clinic|làm đẹp|skincare|facial|tắm trắng|giảm béo|nám|mụn|sẹo|trẻ hóa|beauty/i.test(
    `${brief.brandName} ${brief.productName} ${brief.description}`,
  );
const subject = (brief: TemplateContentBrief) =>
  /seo/i.test(brief.productName) ? 'SEO' : brief.productName;
const lines = (text?: string) =>
  (text || '')
    .split(/[\n;]+/)
    .map((value) => value.trim())
    .filter(Boolean);
const fit = completeCopy;

function spaIdeaPool(brief: TemplateContentBrief, blockType: string, occurrence: number): string[] {
  const name = brief.productName.toLocaleLowerCase('vi');
  if (blockType === 'Features')
    return occurrence === 0
      ? ['Dịch vụ gồm những gì?', 'Bạn được tư vấn ra sao?', 'Cần lưu ý gì khi lựa chọn?']
      : [
          'Chi phí gồm những khoản nào?',
          'Lịch tư vấn được xác nhận thế nào?',
          'Cần chuẩn bị gì trước buổi tư vấn?',
          'Thông tin nào cần trao đổi thêm?',
        ];
  if (blockType === 'Process') {
    return [
      'Chia sẻ mong muốn riêng',
      'Nêu câu hỏi của bạn',
      'Gửi nhu cầu tìm hiểu',
      'Xác nhận lựa chọn phù hợp',
    ];
  }
  if (blockType === 'Gallery') {
    return [
      'Đường nét hài hòa khuôn mặt',
      'Phong cách bạn yêu thích',
      'Cảm hứng đường nét tự nhiên',
      'Góc nhìn để trao đổi',
    ];
  }
  if (blockType === 'FAQ') {
    return [
      `${brief.productName} phù hợp với ai?`,
      'Chuyên viên tư vấn phương án hợp gương mặt thế nào?',
      'Chi phí và thời gian thực hiện được tính ra sao?',
      'Tôi đặt lịch hẹn tư vấn riêng bằng cách nào?',
      'Cần hỏi những lưu ý gì trước khi lựa chọn?',
    ];
  }
  if (occurrence > 0) {
    return [
      'Thấu hiểu nỗi lo của bạn',
      'Phong cách hợp đường nét',
      'Câu hỏi về chi phí',
      'Lưu ý bạn muốn tìm hiểu',
    ];
  }
  if (/chân mày|điêu khắc|phun mày|dáng mày/.test(name)) {
    return [
      'Dáng mày bạn mong muốn',
      'Đường nét hài hòa khuôn mặt',
      'Màu sắc bạn yêu thích',
      'Điều bạn muốn tìm hiểu',
    ];
  }
  if (/chăm sóc da|da mặt|facial|skincare|mụn|nám/.test(name)) {
    return [
      'Điều bạn quan tâm về làn da',
      'Mục tiêu chăm sóc của bạn',
      'Câu hỏi về trải nghiệm',
      'Thói quen bạn muốn chia sẻ',
    ];
  }
  if (/gội đầu|dưỡng sinh|massage|thư giãn/.test(name)) {
    return [
      'Khoảng nghỉ bạn mong muốn',
      'Vùng bạn muốn chăm sóc',
      'Cảm giác thư thái bạn tìm kiếm',
      'Thời gian phù hợp với bạn',
    ];
  }
  return [
    'Mong muốn riêng của bạn',
    'Phong cách hài hòa, tự nhiên',
    'Câu hỏi về chi phí',
    'Lưu ý bạn quan tâm',
  ];
}

function defaultBoxIdeasForSection(
  brief: TemplateContentBrief,
  blockType: string,
  occurrence: number,
): string[] {
  const course = isCourse(brief);
  const spa = isSpaService(brief);
  const topic = subject(brief);
  if (spa) return spaIdeaPool(brief, blockType, occurrence);
  if (blockType === 'Process') {
    return ['Xem thông tin', 'Ghi nhu cầu', 'Gửi yêu cầu', 'Xác nhận trước khi đăng ký'];
  }
  if (blockType === 'Gallery') {
    return [`Tìm hiểu ${topic}`, 'Góc nhìn tham khảo', 'Thông tin trực quan', 'Chi tiết thực tế'];
  }
  if (blockType === 'FAQ') {
    return course
      ? [
          'Khóa học dành cho ai?',
          'Nội dung học cần xác nhận thế nào?',
          'Lịch học được xác nhận ở đâu?',
          'Tôi gửi nhu cầu bằng cách nào?',
          'Cần làm rõ học phí và chính sách ra sao?',
        ]
      : [
          'Sản phẩm dành cho ai?',
          'Tôi tìm hiểu đặc điểm thế nào?',
          'Giá và điều kiện mua được xác nhận ra sao?',
          'Tôi gửi nhu cầu bằng cách nào?',
          'Cần làm rõ chính sách ở đâu?',
        ];
  }
  if (occurrence > 0) {
    return [
      'Mục tiêu quan tâm',
      'Câu hỏi cần làm rõ',
      'Thông tin trước khi lựa chọn',
      'Gửi yêu cầu trao đổi',
    ];
  }
  const facts = lines(brief.curriculum || (!course ? brief.description : ''));
  if (blockType === 'Features' && facts.length) return facts.map((f) => fit(f, 75));
  return ['Nhu cầu tìm hiểu', 'Kinh nghiệm hiện tại', 'Mục tiêu của bạn', 'Thông tin cần xác nhận'];
}

function buildSectionBoxesFromSlots(
  blockId: string,
  blockType: string,
  occurrence: number,
  slots: TemplateContentSlot[],
  brief: TemplateContentBrief,
  manifest?: TemplateContentManifest,
  overrideIdeas?: string[],
  approvedBoxes?: TemplateContentBoxPlan[],
): TemplateContentBoxPlan[] | undefined {
  const sectionManifest = manifest?.sections.find((s) => s.blockId === blockId);
  const blockSlots = slots.filter((s) => s.blockId === blockId && s.itemId && s.kind === 'text');
  if (!sectionManifest?.boxes.length && !blockSlots.length) return undefined;

  const pool = defaultBoxIdeasForSection(brief, blockType, occurrence);
  const rawBoxes: Array<{
    boxId: string;
    itemId: string;
    index: number;
    titleSlotId?: string;
    descriptionSlotId?: string;
    locked: boolean;
    hidden: boolean;
    maxTitleLength: number;
    maxDescriptionLength: number;
  }> = sectionManifest
    ? sectionManifest.boxes.map((b) => ({
        boxId: b.boxId,
        itemId: b.itemId,
        index: b.index,
        titleSlotId: b.titleSlotId,
        descriptionSlotId: b.descriptionSlotId,
        locked: b.locked,
        hidden: b.hidden,
        maxTitleLength: b.maxTitleLength,
        maxDescriptionLength: b.maxDescriptionLength,
      }))
    : (() => {
        const grouped = new Map<string, TemplateContentSlot[]>();
        for (const s of blockSlots) {
          if (!s.itemId || s.collection === 'fields') continue;
          grouped.set(s.itemId, [...(grouped.get(s.itemId) || []), s]);
        }
        return [...grouped.entries()].map(([itemId, itemSlots], idx) => {
          const collection = itemSlots[0]?.collection === 'plans' ? 'plans' : 'items';
          const titleSlot = itemSlots.find((s) => ['title', 'question', 'name'].includes(s.field));
          const descSlot = itemSlots.find((s) =>
            ['description', 'answer', 'price'].includes(s.field),
          );
          return {
            boxId: `${blockId}::${collection}:${itemId}`,
            itemId,
            index: itemSlots[0]?.itemIndex ?? idx,
            titleSlotId: titleSlot?.id,
            descriptionSlotId: descSlot?.id,
            locked: itemSlots.every((s) => s.locked),
            hidden: false,
            maxTitleLength: titleSlot?.maxLength ?? 80,
            maxDescriptionLength: descSlot?.maxLength ?? 260,
          };
        });
      })();

  if (!rawBoxes.length) return undefined;
  const approvedByBoxId = new Map((approvedBoxes || []).map((b) => [b.boxId, b]));
  const approvedByItemId = new Map(
    (approvedBoxes || []).filter((b) => b.itemId).map((b) => [b.itemId!, b]),
  );

  let writableCursor = 0;
  const usedIdeas = new Set<string>();
  const pickNextFallbackIdea = (idx: number): string => {
    for (let offset = 0; offset < pool.length; offset++) {
      const candidate = pool[(idx + offset) % pool.length]!;
      const key = candidate.toLocaleLowerCase('vi');
      if (!usedIdeas.has(key)) {
        usedIdeas.add(key);
        return candidate;
      }
    }
    return `Thông tin mục ${idx + 1}`;
  };

  return rawBoxes.map((box) => {
    if (box.locked || box.hidden) {
      return {
        boxId: box.boxId,
        itemId: box.itemId,
        index: box.index,
        titleSlotId: box.titleSlotId,
        descriptionSlotId: box.descriptionSlotId,
        idea: '',
        locked: box.locked,
        hidden: box.hidden,
        maxTitleLength: box.maxTitleLength,
        maxDescriptionLength: box.maxDescriptionLength,
      };
    }
    const approved = approvedByBoxId.get(box.boxId) || approvedByItemId.get(box.itemId);
    const manualLine = overrideIdeas?.[writableCursor];
    const chosenIndex = writableCursor++;
    let idea = approved?.idea?.trim() || manualLine?.trim() || '';
    if (idea) {
      usedIdeas.add(idea.toLocaleLowerCase('vi'));
    } else {
      idea = pickNextFallbackIdea(chosenIndex);
    }
    return {
      boxId: box.boxId,
      itemId: box.itemId,
      index: box.index,
      titleSlotId: box.titleSlotId,
      descriptionSlotId: box.descriptionSlotId,
      idea: fit(idea, Math.min(90, box.maxTitleLength)),
      locked: false,
      hidden: false,
      maxTitleLength: box.maxTitleLength,
      maxDescriptionLength: box.maxDescriptionLength,
    };
  });
}

/** A single page-wide outline precedes copy. Repeated section types have different editorial purposes. */
export function planTemplateContent(
  slots: TemplateContentSlot[],
  brief: TemplateContentBrief,
  manifest?: TemplateContentManifest,
): TemplateContentSectionPlan[] {
  const approvedByBlock = new Map((brief.approvedOutline || []).map((p) => [p.blockId, p]));
  const directionLines = parseOutlineDirectionLines(brief.outlineDirection);
  const primarySectionId =
    manifest?.primaryBoxSectionId ||
    slots.find(
      (s) => ['Benefits', 'Features', 'Process', 'Product'].includes(s.blockType) && s.itemId,
    )?.blockId ||
    null;

  if (brief.sourceContext) {
    return editorialPlan(slots, brief).map((section) => {
      const m = manifest?.sections.find((s) => s.blockId === section.blockId);
      const boxes = buildSectionBoxesFromSlots(
        section.blockId,
        section.blockType,
        section.occurrence,
        slots,
        brief,
        manifest,
        section.blockId === primarySectionId && directionLines.length ? directionLines : undefined,
        approvedByBlock.get(section.blockId)?.boxes,
      );
      return {
        ...section,
        ...(m ? { structureFingerprint: m.structureFingerprint } : {}),
        ...(boxes ? { boxes } : {}),
      };
    });
  }
  const course = isCourse(brief),
    spa = isSpaService(brief),
    topic = subject(brief),
    topicLower = topic.toLocaleLowerCase('vi'),
    brand = brief.brandName.trim(),
    seen = new Set<string>();
  return slots
    .filter((slot) => {
      if (seen.has(slot.blockId)) return false;
      seen.add(slot.blockId);
      return true;
    })
    .map((slot) => {
      const n = slot.occurrence || 0;
      const questions: Record<string, string[]> = course
        ? {
            SEO: ['Thông tin tìm kiếm'],
            Header: ['Thương hiệu'],
            Hero: [`Tìm hiểu đào tạo ${topic}`],
            Benefits: [
              `Ai nên tìm hiểu khóa học ${topic}?`,
              'Bạn muốn giải quyết điều gì?',
              'Điều gì phù hợp với nhu cầu của bạn?',
            ],
            Features: [
              'Học gì?',
              'Cần chuẩn bị gì trước khi đăng ký?',
              'Bạn cần xác nhận thông tin nào?',
            ],
            Product: ['Thông tin khóa học cần biết'],
            Gallery: [`Hình ảnh về đào tạo ${topic}`],
            Process: ['Đăng ký thế nào?', 'Cần xác nhận gì trước khi tham gia?'],
            LeadForm: [`Trao đổi mục tiêu học ${topic}`],
            CTA: [`Trao đổi nhu cầu học ${topic}`, 'Bạn còn câu hỏi về khóa học?'],
            Pricing: ['Học phí và thông tin đăng ký'],
            FAQ: ['Giải đáp trước khi đăng ký'],
            Guarantee: ['Chính sách đã xác nhận'],
            Testimonials: ['Ý kiến học viên đã xác nhận'],
            Countdown: ['Lịch học đã xác nhận'],
            Footer: [brand],
          }
        : spa
          ? {
              SEO: ['Thông tin tìm kiếm'],
              Header: ['Thương hiệu'],
              Hero: [
                brand
                  ? `${brief.productName} tự nhiên, hài hòa cùng ${brand}`
                  : `${brief.productName} tự nhiên, tôn đường nét riêng`,
              ],
              Benefits: [
                brand
                  ? `Vì sao khách chọn ${topicLower} tại ${brand}?`
                  : `Điểm cuốn hút của dịch vụ ${topicLower}`,
                'Giải pháp tinh tế cho nỗi băn khoăn của bạn',
                `Trải nghiệm ${topicLower} nhẹ nhàng, cá nhân hóa`,
              ],
              Features: [
                brand
                  ? `Trải nghiệm ${topicLower} chỉn chu tại ${brand}`
                  : `Quy chuẩn tư vấn ${topicLower} chỉn chu`,
                'Phương án nào hợp với mong muốn của bạn?',
                `Sự an tâm khi đồng hành cùng ${brand || 'Spa'}`,
              ],
              Product: [`Điểm nổi bật trong dịch vụ ${topicLower}`],
              Gallery: [`Góc nhìn thẩm mỹ & trải nghiệm ${topicLower}`],
              Process: ['Các bước gửi yêu cầu tư vấn', 'Các bước để gửi nhu cầu tư vấn'],
              LeadForm: [
                brand
                  ? `Gửi nhu cầu tư vấn đến ${brand}`
                  : 'Để lại thông tin nhận tư vấn riêng cho bạn',
              ],
              CTA: [
                brand
                  ? `Sẵn sàng làm mới diện mạo cùng ${brand}?`
                  : 'Đặt lịch tư vấn riêng cho bạn ngay',
                'Còn băn khoăn? Chuyên viên sẵn sàng lắng nghe bạn',
              ],
              Pricing: ['Chi phí và lựa chọn bạn quan tâm'],
              FAQ: ['Giải đáp thắc mắc thường gặp trước khi đặt hẹn'],
              Guarantee: ['Chính sách đã xác nhận'],
              Testimonials: ['Cảm nhận khách hàng đã xác nhận'],
              Countdown: [
                brief.offer
                  ? fit(brief.offer, 68, 'Gửi nhu cầu tư vấn')
                  : brand
                    ? `Gửi nhu cầu tư vấn tại ${brand}`
                    : 'Gửi nhu cầu tư vấn',
              ],
              Footer: [brand],
            }
          : {
              SEO: ['Thông tin tìm kiếm'],
              Header: ['Thương hiệu'],
              Hero: [`${brief.productName} — ${brand}`],
              Benefits: [
                'Sản phẩm phù hợp với ai?',
                'Bạn đang tìm điều gì?',
                'Lựa chọn theo nhu cầu',
              ],
              Features: [
                'Đặc điểm đã xác nhận',
                'Cần biết gì trước khi lựa chọn?',
                'Thông tin cần làm rõ',
              ],
              Product: ['Tìm hiểu sản phẩm'],
              Gallery: ['Hình ảnh sản phẩm'],
              Process: ['Gửi yêu cầu thế nào?'],
              LeadForm: ['Gửi nhu cầu của bạn'],
              CTA: ['Trao đổi trước khi lựa chọn', 'Bạn cần thêm thông tin?'],
              Pricing: ['Giá và điều kiện mua'],
              FAQ: ['Câu hỏi trước khi lựa chọn'],
              Guarantee: ['Chính sách đã xác nhận'],
              Testimonials: ['Đánh giá đã xác nhận'],
              Countdown: ['Thời gian đã xác nhận'],
              Footer: [brand],
            };
      const choices = questions[slot.blockType] || [`Tìm hiểu ${brief.productName}`];
      const approved = approvedByBlock.get(slot.blockId);
      const question = approved?.question?.trim() || choices[n % choices.length]!;
      const sectionManifest = manifest?.sections.find((s) => s.blockId === slot.blockId);
      const boxes = buildSectionBoxesFromSlots(
        slot.blockId,
        slot.blockType,
        n,
        slots,
        brief,
        manifest,
        slot.blockId === primarySectionId && directionLines.length ? directionLines : undefined,
        approved?.boxes,
      );
      const writableBoxCount = boxes ? boxes.filter((b) => !b.locked && !b.hidden).length : 0;
      return {
        blockId: slot.blockId,
        blockType: slot.blockType,
        occurrence: n,
        question,
        purpose:
          approved?.purpose?.trim() ||
          `${question} ${spa ? spaSectionMission(slot.blockType, n) + ' ' : ''}${
            slot.blockType === 'Features' && n === 0 && !spa
              ? 'Chỉ trình bày giáo trình/đặc điểm được cung cấp; thiếu thì yêu cầu bổ sung.'
              : writableBoxCount > 0
                ? `Viết đủ ${writableBoxCount} hộp nội dung theo đúng ID và ý trong danh sách boxes; mỗi hộp một ý, cùng mức độ chi tiết, không lặp tiêu đề hay nội dung các section khác.`
                : 'Viết một ý rõ ràng, không lặp tiêu đề hay nội dung các section khác.'
          }`,
        ...(sectionManifest ? { structureFingerprint: sectionManifest.structureFingerprint } : {}),
        ...(boxes ? { boxes } : {}),
      };
    });
}

/** Editorial roles are directions, never evidence for a service claim. */
function spaSectionMission(type: string, occurrence: number): string {
  const missions: Record<string, string> = {
    Hero: 'Nêu đúng dịch vụ, người quan tâm và giá trị của việc gửi yêu cầu.',
    Benefits: 'Giải thích các giá trị khác nhau với khách, không lặp lời mời ở Hero.',
    Features:
      occurrence === 0
        ? 'Làm rõ phạm vi dịch vụ và thông tin tư vấn bằng dữ kiện đã cung cấp.'
        : 'Giải quyết băn khoăn về chi phí, lịch và điều cần chuẩn bị; thiếu dữ kiện thì báo thiếu.',
    Process:
      'Chỉ mô tả các bước gửi yêu cầu và tiếp nhận tư vấn; không tự tạo quy trình thực hiện dịch vụ.',
    Gallery:
      'Mô tả đúng ảnh; phân biệt minh họa và ca thật, không tự coi ảnh là bằng chứng kết quả.',
    FAQ: 'Trả lời trực tiếp câu hỏi bằng dữ kiện; không dùng cùng một lời mời cho mọi câu trả lời.',
    Guarantee: 'Chỉ dùng chính sách và cam kết được xác nhận.',
    CTA: 'Nhắc lại mục tiêu gửi yêu cầu và bước tiếp theo, không thêm lời hứa giữ chỗ.',
    LeadForm: 'Thu đúng thông tin cần liên hệ, phân biệt dịch vụ và thời gian mong muốn.',
    Countdown: 'Chỉ nêu hạn sự kiện đã xác nhận; không tự tạo khẩn cấp.',
  };
  return missions[type] || 'Giữ đúng thương hiệu và dữ kiện của dịch vụ đang chọn.';
}

export function templateContentActionLabel(
  slot: TemplateContentSlot,
  brief: TemplateContentBrief,
): string {
  const course = isCourse(brief);
  const spa = isSpaService(brief);
  const brow = spa && /chân mày|điêu khắc|phun mày|dáng mày/i.test(brief.productName);
  if (slot.actionType === 'phone') return 'Gọi để trao đổi';
  if (slot.actionType === 'email') return 'Gửi email';
  if (slot.actionType === 'zalo') return 'Trao đổi qua Zalo';
  if (slot.actionType === 'checkout') return 'Tiếp tục thanh toán';
  // A lead request is not a reserved appointment or an instant quotation.
  if (spa && brief.goal === 'consult' && ['form', 'submit'].includes(slot.actionType || ''))
    return 'Gửi yêu cầu tư vấn';
  if (slot.actionType === 'submit')
    return brief.goal === 'booking'
      ? 'Gửi nhu cầu đặt lịch'
      : brief.goal === 'consult'
        ? spa
          ? 'Nhận tư vấn & báo giá ngay'
          : 'Gửi yêu cầu tư vấn'
        : course
          ? 'Gửi thông tin đăng ký'
          : 'Gửi thông tin đặt mua';
  if (slot.actionType === 'form')
    return brief.goal === 'booking'
      ? 'Gửi nhu cầu đặt lịch'
      : brief.goal === 'consult'
        ? course
          ? 'Nhận tư vấn khóa học'
          : spa
            ? slot.blockType === 'Countdown'
              ? 'Giữ lịch tư vấn riêng'
              : slot.blockType === 'Pricing'
                ? 'Nhận báo giá chi tiết'
                : slot.blockType === 'Hero' && brow
                  ? 'Nhận tư vấn dáng mày'
                  : slot.blockType === 'CTA' && (slot.occurrence || 0) > 0
                    ? 'Đặt hẹn tư vấn ngay'
                    : 'Nhận tư vấn riêng ngay'
            : 'Nhận tư vấn'
        : course
          ? 'Đăng ký tìm hiểu'
          : 'Gửi yêu cầu đặt mua';
  return 'Xem thông tin';
}

/** Server-owned references; never execute model-supplied paths or use Outline as factual evidence. */
export function templateContentEvidenceFacts(
  brief: TemplateContentBrief,
  slot: TemplateContentSlot,
): { id: string; text: string }[] {
  const general = [
    'productName',
    'brandName',
    'description',
    'targetCustomer',
    'price',
    'offer',
    'policy',
    'reviews',
    'curriculum',
    'schedule',
    'commitments',
    'sourceText',
  ] as const;
  type Field = (typeof general)[number];
  const fields: readonly Field[] =
    slot.role === 'price'
      ? ['price']
      : slot.role === 'review'
        ? ['reviews']
        : slot.role === 'policy'
          ? ['policy', 'commitments']
          : slot.role === 'schedule'
            ? ['schedule']
            : slot.role === 'curriculum'
              ? brief.curriculum
                ? ['curriculum']
                : !isCourse(brief)
                  ? ['brandName', 'productName', 'description']
                  : []
              : general;
  return fields
    .filter((field) => Boolean(brief[field]))
    .map((field) => ({ id: `brief.${field}`, text: brief[field]! }));
}

function factualSource(brief: TemplateContentBrief, slot: TemplateContentSlot): string {
  return templateContentEvidenceFacts(brief, slot)
    .map((fact) => fact.text)
    .join('\n');
}

/** Supports paraphrasing, while amounts, schedules, reviews and strong claims remain evidence-bound. */
export function isGroundedTemplateText(
  text: string,
  brief: TemplateContentBrief,
  slot: TemplateContentSlot,
): boolean {
  if (!text.trim() || text.length > slot.maxLength || /[<>]|https?:\/\/|```/i.test(text))
    return false;
  const source = factualSource(brief, slot).toLocaleLowerCase('vi'),
    normalized = text.trim().toLocaleLowerCase('vi');
  if (slot.role === 'cta') return text === templateContentActionLabel(slot, brief);
  if (['price', 'policy', 'review'].includes(slot.role))
    return (
      !!source &&
      (source === normalized || source.split(/[\n;|]+/).some((line) => line.trim() === normalized))
    );
  if (slot.role === 'schedule')
    return (
      !!brief.schedule &&
      (text === brief.schedule || brief.schedule.includes(text)) &&
      !/demo/i.test(text)
    );
  if (slot.role === 'curriculum' && !source.trim()) return false;
  if (hasUnconfirmedTemplateServiceClaim(text, source)) return false;
  const numberTarget = normalized;
  for (const number of numberTarget.matchAll(/\d+(?:[.,]\d+)*/g))
    if (!source.includes(number[0])) return false;
  for (const amount of numberTarget.matchAll(
    /\d+(?:[.,]\d+)*(?:\s*(?:ml|lít|giờ|ngày|tuần|tháng|năm|buổi|phút|%|đồng|vnđ|vnd|usd|triệu|₫|đ|k\b|sao\b))/g,
  ))
    if (!source.replace(/\s+/g, '').includes(amount[0].replace(/\s+/g, ''))) return false;
  const claims =
    /miễn phí|ưu đãi|khuyến mãi|khuyến mại|quà tặng|tặng kèm|giảm giá|khách hàng đánh giá cao|khách hàng hài lòng|được khách hàng tin tưởng|cam kết|đảm bảo|bảo hành|hoàn tiền|chứng nhận|chứng chỉ|hàng đầu|tốt nhất|duy nhất|giảng viên|chuyên gia hàng đầu|lên top|top google|thành thạo|nắm vững|tăng doanh thu|thực hành|dự án thực tế|học trọn đời|việc làm|đổi trả|chống nước|giữ nhiệt \d|không đau 100%|đẹp vĩnh viễn|hiệu quả ngay lập tức|trị dứt điểm|công nghệ độc quyền|chuẩn y khoa|100% tự nhiên|bác sĩ hàng đầu|ISO|FDA/gi;
  for (const match of text.matchAll(claims))
    if (!source.includes(match[0].toLocaleLowerCase('vi'))) return false;
  // A title/caption is still a factual claim. Do not smuggle unconfirmed syllabus,
  // facilities or after-course support into ordinary benefit/FAQ/gallery slots.
  if (isCourse(brief) && !/[?？]\s*$/.test(text)) {
    const courseClaims =
      /(?:khóa học|khoá học|chương trình|học seo)\s+(?:sẽ\s+)?(?:giúp|cung cấp|bao gồm)|kiến thức\s+(?:cơ bản|nền tảng|nâng cao)|kỹ thuật seo|kỹ năng phân tích|hỗ trợ[^.!?]*sau khóa học|không gian học tập|môi trường học tập|đầy đủ tiện nghi|chương trình học đa dạng|nội dung khóa học phong phú|nâng cao khả năng cạnh tranh|phát triển sự nghiệp/gi;
    for (const match of text.matchAll(courseClaims)) {
      if (!source.includes(match[0].toLocaleLowerCase('vi'))) return false;
    }
    // Even an innocuous benefit title can imply a syllabus or result. A minimal
    // brief about learning SEO does not establish advanced skills, tools or jobs.
    const learningConcepts =
      /kiến thức|kỹ năng|kỹ thuật|nghề nghiệp|tối ưu hóa|tối ưu hoá|công cụ seo|seo nâng cao|nghiên cứu từ khóa|phân tích dữ liệu|trang bị|được hướng dẫn|sẽ được|sẽ biết|sẽ nhận|hiểu rõ|tài liệu học tập|xu hướng|giảng dạy|chúng tôi sẽ/gi;
    for (const match of text.matchAll(learningConcepts))
      if (!source.includes(match[0].toLocaleLowerCase('vi'))) return false;
  }
  // Do not invert a supplied negative fact by extracting only its positive half.
  for (const negative of source.matchAll(/không\s+([^\n;.!?]+)/g)) {
    const phrase = negative[1]?.trim();
    if (phrase && normalized.includes(phrase) && !normalized.includes(`không ${phrase}`))
      return false;
  }
  if (isCourse(brief) && /SEO/i.test(brief.productName)) {
    for (const stale of [
      'chiến lược thương hiệu',
      'định vị thương hiệu',
      'hệ thống thông điệp',
      'định hướng hình ảnh',
      'studio sáng tạo',
    ])
      if (normalized.includes(stale) && !source.includes(stale)) return false;
  }
  return true;
}

/** Grounded local fallback follows the same outline and actual button destinations as AI. */
export function fallbackTemplateContent(
  slots: TemplateContentSlot[],
  brief: TemplateContentBrief,
  manifest?: TemplateContentManifest,
): TemplateContentProposal[] {
  const outline = new Map(
    planTemplateContent(slots, brief, manifest).map((section) => [section.blockId, section]),
  );
  const course = isCourse(brief),
    spa = isSpaService(brief),
    topic = subject(brief),
    topicLower = topic.toLocaleLowerCase('vi'),
    brand = brief.brandName.trim() || 'doanh nghiệp',
    facts = lines(brief.curriculum || (!course ? brief.description : ''));
  let photoIndex = 0;
  const proposals = slots.map((slot): TemplateContentProposal => {
    const missing = (reason: string): TemplateContentProposal => ({
      slotId: slot.id,
      status: 'missing',
      reason,
    });
    if (slot.locked)
      return missing('Vị trí đang khóa hoặc ẩn; giữ nguyên cho đến khi bạn mở khóa.');
    if (slot.collection === 'fields' && slot.role === 'form-label') {
      const role = slot.inputRole || templateFormRole(slot.inputName, slot.inputType);
      const text = templateFormCopy(role, slot.field, brief.productName);
      if (text === undefined)
        return {
          slotId: slot.id,
          status: 'unchanged',
          source: 'fallback',
          text: slot.current,
          reason: 'Giữ trường tùy chỉnh. Kiểm tra ý nghĩa trước khi thay nhãn hoặc gợi ý nhập.',
        };
      return {
        slotId: slot.id,
        status: 'ready',
        source: 'fallback',
        text: fit(text, slot.maxLength),
      };
    }
    if (slot.field === 'eyebrow') {
      if (!course && /khóa học|khoá học|đào tạo|học viên|\bseo\b/i.test(slot.current)) {
        const cleanEyebrow = spa
          ? slot.blockType === 'Process'
            ? 'QUY TRÌNH TRẢI NGHIỆM'
            : slot.blockType === 'Gallery'
              ? 'GÓC NHÌN THẨM MỸ'
              : slot.blockType === 'Pricing'
                ? 'CHI PHÍ MINH BẠCH'
                : slot.blockType === 'FAQ'
                  ? 'GIẢI ĐÁP THẮC MẮC'
                  : 'TƯ VẤN CÁ NHÂN HÓA'
          : 'THÔNG TIN DỊCH VỤ';
        return { slotId: slot.id, status: 'ready', text: fit(cleanEyebrow, slot.maxLength) };
      }
      return { slotId: slot.id, status: 'unchanged', text: slot.current };
    }
    if (slot.kind === 'visibility')
      return {
        slotId: slot.id,
        status: 'unchanged',
        action: 'hide',
        reason: 'Chỉ ẩn khi bạn duyệt thao tác này.',
      };
    if (slot.kind === 'image') {
      const imageId =
        slot.blockType === 'Hero' || slot.blockType === 'SEO'
          ? brief.primaryImageId || brief.imageIds[0]
          : brief.imageIds[photoIndex++ % Math.max(1, brief.imageIds.length)];
      return imageId
        ? { slotId: slot.id, status: 'ready', imageId }
        : { ...missing('Chọn ảnh từ thư viện hoặc duyệt ẩn ảnh minh họa.'), action: 'hide' };
    }
    if (
      slot.blockType === 'Countdown' &&
      slot.role === 'price' &&
      !brief.originalPrice &&
      brief.schedule
    )
      return { slotId: slot.id, status: 'unchanged', text: slot.current };
    const plan = outline.get(slot.blockId),
      index = slot.itemIndex || 0;
    if (brief.sourceText && !brief.brandName && ['Header', 'Footer'].includes(slot.blockType))
      return missing('Nguồn chưa xác định thương hiệu. Bổ sung hoặc duyệt ẩn phần minh họa.');
    const audienceClean = brief.targetCustomer.trim().replace(/[.!?]+$/, '');
    const offerClean = (brief.offer || '').trim().replace(/[.!?]+$/, '');
    let text = '';
    if (slot.blockType === 'SEO')
      text =
        slot.field === 'seo.title'
          ? [brief.productName, brief.brandName].filter(Boolean).join(' | ')
          : brief.sourceText
            ? brief.description
            : `${brief.productName} dành cho ${audienceClean}. Tìm hiểu thông tin và gửi nhu cầu ${brief.goal === 'consult' ? 'tư vấn' : 'đăng ký'} với ${brief.brandName}.`;
    else if (slot.role === 'cta') text = templateContentActionLabel(slot, brief);
    else if (slot.role === 'alt')
      text =
        `${brief.productName} — ${slot.itemId ? `hình ảnh ${index + 1}` : brief.brandName}`.replace(
          /hình ảnh \d+/,
          'ảnh minh họa',
        );
    else if (slot.role === 'schedule') {
      const schedule = brief.schedule || '';
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/.test(schedule) ||
        !Number.isFinite(Date.parse(schedule))
      )
        return missing(
          'Cần bổ sung mốc ISO có múi giờ đã xác nhận; bạn có thể duyệt ẩn countdown demo.',
        );
      text =
        slot.field === 'eventDate'
          ? schedule.slice(0, 10)
          : slot.field === 'eventTime'
            ? schedule.slice(11, 16)
            : schedule;
    } else if (slot.role === 'price') {
      if (
        slot.field === 'price' &&
        slots.filter((s) => s.blockId === slot.blockId && s.field === 'price').length === 1
      )
        text = brief.price || '';
      else
        return missing(
          'Cần bổ sung dữ liệu đúng từng gói. Không tự gán một mức giá hay giáo trình cho nhiều gói.',
        );
    } else if (slot.role === 'review') {
      const review = lines(brief.reviews)
        [index]?.split('|')
        .map((value) => value.trim());
      text =
        review?.length === 2
          ? slot.field === 'author'
            ? review[0]!
            : slot.field === 'quote'
              ? review[1]!
              : ''
          : '';
      if (!text) return missing('Cần đánh giá thật và tên người đánh giá; có thể duyệt ẩn khối.');
    } else if (slot.role === 'policy') {
      text = brief.policy || brief.commitments || '';
      if (!text) return missing('Cần chính sách / cam kết đã xác nhận hoặc duyệt ẩn khối.');
    } else if (slot.role === 'curriculum') {
      const boxPlan = plan?.boxes?.find((b) => b.itemId === slot.itemId);
      if (spa && boxPlan?.idea) {
        text =
          slot.field === 'title'
            ? boxPlan.idea
            : `Bạn quan tâm đến ${boxPlan.idea.toLocaleLowerCase('vi')}? Chia sẻ mong muốn về ${topicLower} và câu hỏi của bạn với ${brand}.`;
      } else {
        text = facts[index] || '';
        if (!text)
          return missing(
            course
              ? 'Cần bổ sung nội dung giáo trình đã xác nhận. Không suy ra giáo trình từ tên khóa học.'
              : 'Cần đặc điểm sản phẩm đã xác nhận.',
          );
      }
    } else if (slot.blockType === 'Header') text = brief.brandName;
    else if (slot.blockType === 'Footer')
      text =
        slot.field === 'headline' ? brief.brandName : `${brief.brandName} · ${brief.productName}`;
    else if (slot.blockType === 'Hero') {
      if (slot.field === 'headline')
        text =
          plan?.question ||
          (spa
            ? fit(
                `${brief.productName} tự nhiên, hài hòa cùng ${brand}`,
                slot.maxLength,
                [brief.productName, brief.brandName].filter(Boolean).join(' — '),
              )
            : [brief.productName, brief.brandName].filter(Boolean).join(' — '));
      else if (slot.field.startsWith('trustPoints.'))
        text = (
          spa
            ? ['Phong cách bạn yêu thích', 'Mong muốn riêng của bạn', 'Câu hỏi bạn quan tâm']
            : ['Mục tiêu của bạn', 'Thông tin cần tìm hiểu', 'Câu hỏi trước khi đăng ký']
        )[Number(slot.field.split('.')[1]) % 3]!;
      else if (brief.sourceText) text = brief.description;
      else if (spa)
        text = `Dành cho ${audienceClean}. ${offerClean ? `${offerClean}. ` : ''}Bạn mong muốn điều gì ở ${topicLower}? Chia sẻ phong cách yêu thích và gửi câu hỏi đến ${brand}.`;
      else
        text = `Dành cho ${audienceClean}. Chia sẻ điều bạn muốn tìm hiểu về ${topic} để trao đổi thông tin phù hợp.`;
    } else if (slot.blockType === 'LeadForm') {
      if (slot.field === 'headline') text = plan!.question;
      else if (slot.field === 'successMessage')
        text = spa
          ? `Cảm ơn bạn! Đã nhận thông tin bạn gửi đến ${brand}.`
          : 'Đã nhận thông tin bạn gửi.';
      else if (slot.field === 'footerText')
        text = spa
          ? 'Gửi nhu cầu tư vấn. Bạn chưa thực hiện thanh toán ở bước này.'
          : 'Gửi yêu cầu tư vấn. Bạn chưa thực hiện thanh toán ở bước này.';
      else if (slot.collection === 'fields') {
        const current = `${slot.inputName || ''} ${slot.current}`.toLocaleLowerCase('vi');
        if (/tên|name/.test(current))
          text = slot.field === 'label' ? 'Họ và tên' : 'Nhập tên của bạn';
        else if (/điện thoại|zalo|phone/.test(current))
          text = slot.field === 'label' ? 'Số điện thoại' : 'Số điện thoại liên hệ';
        else if (/email|e-mail/.test(current))
          text = slot.field === 'label' ? 'Email' : 'Email của bạn';
        else
          text =
            slot.field === 'label'
              ? course
                ? 'Nhu cầu tìm hiểu khóa học'
                : spa
                  ? 'Mong muốn riêng của bạn'
                  : 'Nhu cầu của bạn'
              : spa
                ? `Ví dụ: Mình muốn tư vấn ${topicLower} tự nhiên, hợp gương mặt…`
                : `Chia sẻ điều bạn muốn tìm hiểu về ${topic}`;
      } else
        text = spa
          ? `${offerClean ? `${offerClean}. ` : ''}Để lại tên, số điện thoại và điều bạn muốn tìm hiểu về ${topicLower} tại ${brand}.`
          : `Gửi câu hỏi hoặc nhu cầu của bạn về ${topic}.`;
    } else if (slot.blockType === 'FAQ') {
      const boxPlan = plan?.boxes?.find((b) => b.itemId === slot.itemId);
      const questions = course
        ? [
            'Khóa học dành cho ai?',
            'Nội dung học cần xác nhận thế nào?',
            'Lịch học được xác nhận ở đâu?',
            'Tôi gửi nhu cầu bằng cách nào?',
            'Cần làm rõ học phí và chính sách ra sao?',
          ]
        : spa
          ? [
              `Dịch vụ ${topicLower} tại ${brand} phù hợp với ai?`,
              'Chuyên viên sẽ tư vấn phương án hợp khuôn mặt tôi thế nào?',
              'Chi phí thực hiện được báo giá ra sao?',
              'Sau khi để lại SĐT, bao lâu tôi nhận được phản hồi?',
              'Tôi cần chuẩn bị hay lưu ý chăm sóc gì không?',
            ]
          : [
              'Sản phẩm dành cho ai?',
              'Tôi tìm hiểu đặc điểm thế nào?',
              'Giá và điều kiện mua được xác nhận ra sao?',
              'Tôi gửi nhu cầu bằng cách nào?',
              'Cần làm rõ chính sách ở đâu?',
            ];
      const answers = spa
        ? [
            `Dịch vụ hướng đến ${audienceClean}, đặc biệt phù hợp khi bạn ưu tiên vẻ đẹp tự nhiên và muốn được tư vấn kỹ theo đường nét riêng.`,
            `Bạn có thể chia sẻ phong cách yêu thích và điều muốn thay đổi để trao đổi về lựa chọn hài hòa với khuôn mặt.`,
            `Gửi câu hỏi về mức chi phí, hạng mục bao gồm và điều kiện áp dụng của ${topicLower} đến ${brand}.`,
            'Điền thông tin liên hệ và nhu cầu trong biểu mẫu. Bạn có thể ghi thêm thời gian thuận tiện để trao đổi.',
            `Hãy gửi câu hỏi về các lưu ý và thông tin cần chuẩn bị cho ${topicLower} trước khi lựa chọn.`,
          ]
        : [
            `Trang này hướng đến ${brief.targetCustomer}. Bạn có thể chia sẻ nhu cầu riêng trước khi lựa chọn.`,
            `Bạn có thể gửi câu hỏi cụ thể để xác nhận ${course ? 'nội dung chương trình' : 'đặc điểm sản phẩm'} trước khi quyết định.`,
            'Hãy yêu cầu thông tin đã xác nhận trước khi đăng ký; không sử dụng mốc minh họa làm lịch chính thức.',
            'Điền thông tin liên hệ và nhu cầu trong biểu mẫu, sau đó bấm gửi yêu cầu.',
            'Bạn có thể gửi câu hỏi qua biểu mẫu để xác nhận các điều kiện trước khi lựa chọn.',
          ];
      const question = boxPlan?.idea || questions[index % questions.length]!;
      const duration = brief.description.match(
        /Thời lượng dịch vụ theo danh mục:\s*\d+(?:[.,]\d+)?\s*phút\.?/i,
      )?.[0];
      const suppliedAnswer =
        spa && /chi phí|giá|thời gian thực hiện/i.test(question)
          ? [
              brief.price ? `Giá dịch vụ đã cung cấp: ${brief.price}.` : '',
              /thời gian|thời lượng/i.test(question) ? duration || '' : '',
            ]
              .filter(Boolean)
              .join(' ')
          : spa && /chính sách|điều kiện|lưu ý|chuẩn bị|chăm sóc/i.test(question)
            ? brief.policy?.trim() || ''
            : '';
      text = !slot.itemId
        ? plan!.question
        : slot.field === 'question'
          ? boxPlan?.idea || questions[index % questions.length]!
          : suppliedAnswer ||
            (boxPlan?.idea && boxPlan.idea !== questions[index % questions.length]
              ? `Bạn có thể gửi câu hỏi về ${boxPlan.idea.replace(/[?？]+$/, '').toLocaleLowerCase('vi')} qua biểu mẫu để trao đổi với ${brand}.`
              : answers[index % answers.length]!);
    } else if (slot.blockType === 'Process') {
      const boxPlan = plan?.boxes?.find((b) => b.itemId === slot.itemId);
      const titles = spa
        ? [
            'Chia sẻ mong muốn riêng',
            'Nêu câu hỏi của bạn',
            'Gửi nhu cầu tìm hiểu',
            'Xác nhận lựa chọn phù hợp',
          ]
        : ['Xem thông tin', 'Ghi nhu cầu', 'Gửi yêu cầu', 'Xác nhận trước khi đăng ký'];
      const descriptions = spa
        ? [
            `Chia sẻ mong muốn của bạn về ${topicLower} để chuyên viên ${brand} nắm rõ phong cách bạn yêu thích.`,
            'Ghi những điều bạn quan tâm về phương án, chi phí và thời gian để trao đổi rõ hơn.',
            `Kiểm tra thông tin liên hệ và gửi nhu cầu tìm hiểu ${topicLower} đến ${brand}.`,
            'Đối chiếu thông tin nhận được với mong muốn của bạn trước khi lựa chọn bước tiếp theo.',
          ]
        : [
            `Đối chiếu thông tin về ${topic} với điều bạn đang quan tâm.`,
            'Chia sẻ mục tiêu và câu hỏi bạn muốn làm rõ.',
            'Điền thông tin trong biểu mẫu và kiểm tra trước khi gửi.',
            'Rà soát các điều kiện đã được xác nhận trước khi quyết định.',
          ];
      text = !slot.itemId
        ? slot.field === 'headline'
          ? plan!.question
          : spa
            ? `Từ mong muốn về ${topicLower}, bạn có thể chủ động gửi câu hỏi đến ${brand}.`
            : 'Các bước bạn có thể chủ động thực hiện.'
        : slot.field === 'title'
          ? boxPlan?.idea || titles[index % titles.length]!
          : descriptions[index % descriptions.length]!;
    } else if (slot.blockType === 'Gallery') {
      const boxPlan = plan?.boxes?.find((b) => b.itemId === slot.itemId);
      text = !slot.itemId
        ? slot.field === 'headline'
          ? plan!.question
          : spa
            ? `Định hướng thẩm mỹ tinh tế, chú trọng sự hài hòa tự nhiên cho từng khách hàng tại ${brand}.`
            : `Hình ảnh minh họa cho ${brief.productName}.`
        : slot.field === 'title'
          ? boxPlan?.idea ||
            (spa
              ? [
                  'Đường nét tự nhiên, thanh thoát',
                  'Phong cách bạn yêu thích',
                  'Cảm hứng đường nét hài hòa',
                ]
              : [`Tìm hiểu ${topic}`, 'Góc nhìn tham khảo', 'Thông tin trực quan'])[index % 3]!
          : spa
            ? `Góc nhìn tham khảo về ${topicLower}${boxPlan?.idea ? `: ${boxPlan.idea.toLocaleLowerCase('vi')}` : ''}. Chia sẻ phong cách bạn yêu thích và điều bạn muốn tìm hiểu.`
            : `Ảnh minh họa cho chủ đề ${topic}; đối chiếu với thông tin đã xác nhận.`;
    } else if (slot.blockType === 'CTA')
      text =
        slot.field === 'headline'
          ? plan!.question
          : spa
            ? `${offerClean ? `${offerClean}. ` : ''}Bạn đang cân nhắc ${topicLower}? Để lại thông tin cùng mong muốn riêng để gửi nhu cầu đến ${brand}.`
            : `Gửi câu hỏi bạn muốn làm rõ về ${topic} qua biểu mẫu.`;
    else if (slot.blockType === 'Countdown') {
      if (slot.field === 'kicker') {
        text = spa ? 'THÔNG TIN TƯ VẤN' : 'THỜI GIAN ĐĂNG KÝ';
      } else if (slot.field === 'headline') {
        text = plan?.question || (spa ? `Gửi nhu cầu tư vấn tại ${brand}` : 'Thông tin đăng ký');
      } else if (slot.field === 'expireMessage') {
        text = spa
          ? `Thời hạn hiện tại đã khép — bạn vẫn có thể gửi nhu cầu tư vấn đến ${brand}.`
          : 'Thời hạn hiện tại đã khép — bạn vẫn có thể gửi thông tin tư vấn.';
      } else if (slot.field === 'formHeadline') {
        text = spa ? `Nhận tư vấn từ ${brand}` : 'Để lại thông tin liên hệ';
      } else {
        text = brief.offer
          ? fit(
              `${brief.offer} — để lại thông tin để chuyên viên ${brand} liên hệ xác nhận lịch cho bạn.`,
              slot.maxLength,
              brief.offer,
            )
          : spa
            ? `Để lại tên, số điện thoại và câu hỏi về ${topicLower} để gửi nhu cầu tư vấn đến ${brand}.`
            : brief.schedule || `Để lại thông tin để ${brand} hỗ trợ lịch hẹn phù hợp.`;
      }
    } else if (slot.blockType === 'Guarantee')
      text =
        slot.field === 'headline'
          ? 'Chính sách đã xác nhận'
          : brief.policy || brief.commitments || '';
    else if (slot.blockType === 'Pricing')
      text =
        slot.field === 'headline'
          ? plan!.question
          : spa
            ? `Tìm hiểu chi phí ${topicLower} tại ${brand}. Gửi câu hỏi về hạng mục bao gồm và điều kiện áp dụng.`
            : 'Rà soát giá và điều kiện đã được xác nhận trước khi lựa chọn.';
    else if (slot.blockType === 'Testimonials') text = 'Ý kiến đã được xác nhận';
    else {
      const boxPlan = plan?.boxes?.find((b) => b.itemId === slot.itemId);
      const second = (slot.occurrence || 0) > 0;
      const titles = second
        ? ['Mục tiêu quan tâm', 'Câu hỏi cần làm rõ', 'Thông tin trước khi lựa chọn']
        : ['Nhu cầu tìm hiểu', 'Kinh nghiệm hiện tại', 'Mục tiêu của bạn'];
      const descriptions = second
        ? [
            `Chia sẻ điều bạn muốn tìm hiểu về ${topic}.`,
            'Ghi những câu hỏi bạn muốn trao đổi trước khi đăng ký.',
            'Đối chiếu thông tin với nhu cầu trước khi quyết định.',
          ]
        : [
            `Phù hợp để ${brief.targetCustomer} tìm hiểu thêm thông tin.`,
            `Bạn có thể nêu kinh nghiệm hiện tại khi tìm hiểu về ${topic}.`,
            'Làm rõ điều bạn đang quan tâm để đặt câu hỏi phù hợp.',
          ];
      if (!slot.itemId) {
        text =
          slot.field === 'headline'
            ? plan!.question
            : spa
              ? `Mỗi người có phong cách và mong muốn riêng. Bạn đang tìm điều gì ở ${topicLower}?`
              : `Tìm hiểu ${topic} từ nhu cầu và mục tiêu của bạn.`;
      } else if (slot.field === 'title') {
        text = boxPlan?.idea || titles[index % titles.length]!;
      } else if (
        boxPlan?.idea &&
        (spa || brief.approvedOutline?.length || brief.outlineDirection)
      ) {
        text = spa
          ? `Bạn quan tâm đến ${boxPlan.idea.toLocaleLowerCase('vi')}? Chia sẻ mong muốn về ${topicLower} và câu hỏi của bạn với ${brand}.`
          : `Tìm hiểu ${boxPlan.idea.toLocaleLowerCase('vi')} trong dịch vụ ${topicLower} tại ${brand}. Gửi câu hỏi để trao đổi rõ thông tin trước khi lựa chọn.`;
      } else {
        text = descriptions[index % descriptions.length]!;
      }
    }
    text = fit(text, slot.maxLength);
    return isGroundedTemplateText(text, brief, slot)
      ? { slotId: slot.id, text, status: 'ready' }
      : missing('Cần bổ sung dữ liệu phù hợp vị trí; nội dung mẫu chưa được duyệt.');
  });
  // Missing confirmed data is offered as a separate, explicit hide operation, never applied by default.
  for (const slot of slots.filter((s) => s.kind === 'visibility' && !s.locked)) {
    const group = slots.filter(
      (s) =>
        s.blockId === slot.blockId &&
        (!slot.itemId || s.itemId === slot.itemId) &&
        s.kind !== 'visibility',
    );
    const requiresHide = group.some(
      (s) =>
        ['curriculum', 'price', 'review', 'policy', 'schedule'].includes(s.role) &&
        proposals.find((p) => p.slotId === s.id)?.status === 'missing',
    );
    if (requiresHide) {
      const index = proposals.findIndex((p) => p.slotId === slot.id);
      proposals[index] = {
        slotId: slot.id,
        status: 'missing',
        action: 'hide',
        reason:
          'Khối còn dữ liệu minh họa chưa được xác nhận. Duyệt ẩn để không hiển thị demo; cấu hình gốc vẫn được giữ.',
      };
    }
  }
  const result = proposals.map((proposal) => ({ ...proposal, source: 'fallback' as const }));
  return enforceTemplatePricingOffer(
    slots,
    brief,
    brief.sourceContext ? editorialFallback(slots, brief, result) : result,
  );
}

/** Unknown/duplicate IDs reject the response. Individual unsupported assertions get a visible diagnostic. */
export function validateTemplateContentProposals(
  raw: unknown,
  slots: TemplateContentSlot[],
  brief: TemplateContentBrief,
): TemplateContentProposal[] {
  const fallback = fallbackTemplateContent(slots, brief),
    entries = (raw as { proposals?: unknown[] })?.proposals;
  if (!Array.isArray(entries) || entries.length > slots.length) throw new Error('AI_SLOT_COUNT');
  const byId = new Map<string, Record<string, unknown>>();
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') throw new Error('AI_SLOT_SCHEMA');
    const proposal = entry as Record<string, unknown>;
    if (
      typeof proposal.slotId !== 'string' ||
      !slots.some((s) => s.id === proposal.slotId) ||
      byId.has(proposal.slotId)
    )
      throw new Error('AI_SLOT_ID');
    byId.set(proposal.slotId, proposal);
  }
  return slots.map((slot, index) => {
    const proposal = byId.get(slot.id),
      safe = fallback[index]!;
    if (
      slot.locked ||
      safe.priceControlled ||
      slot.kind === 'visibility' ||
      ['price', 'policy', 'review', 'schedule', 'cta'].includes(slot.role)
    )
      return safe;
    if (!proposal) return { ...safe, validationIssue: 'AI_SLOT_MISSING' };
    if (slot.kind === 'image')
      return typeof proposal.imageId === 'string' && brief.imageIds.includes(proposal.imageId)
        ? ({
            slotId: slot.id,
            source: 'ai',
            status: 'ready',
            imageId:
              slot.blockType === 'Hero'
                ? brief.primaryImageId || proposal.imageId
                : proposal.imageId,
          } as TemplateContentProposal)
        : safe;
    if (proposal.status === 'missing') return safe;
    const text = typeof proposal.text === 'string' ? proposal.text.trim() : '';
    if (slot.field === 'headline' && isGenericTemplateHeading(text))
      return { ...safe, validationIssue: 'AI_GENERIC_HEADING' };
    if (brief.sourceContext) {
      const ids = Array.isArray(proposal.factIds)
        ? proposal.factIds.filter((id): id is string => typeof id === 'string')
        : [];
      if (validateEditorialText(text, slot, brief, ids))
        return {
          slotId: slot.id,
          text,
          status: 'ready',
          source: 'ai',
          evidence: brief.sourceContext.facts.filter((f) => ids.includes(f.id)).map((f) => f.title),
        };
      return {
        ...safe,
        validationIssue: !text
          ? 'AI_TEXT_EMPTY'
          : text.length > slot.maxLength
            ? 'AI_TEXT_TOO_LONG'
            : 'AI_EDITORIAL_EVIDENCE',
      };
    }
    const facts = new Map(templateContentEvidenceFacts(brief, slot).map((f) => [f.id, f.text]));
    const hasIds = Object.prototype.hasOwnProperty.call(proposal, 'factIds');
    const ids = Array.isArray(proposal.factIds) ? proposal.factIds : [];
    const idsValid =
      !hasIds ||
      (ids.length > 0 &&
        ids.length <= facts.size &&
        new Set(ids).size === ids.length &&
        ids.every((id) => typeof id === 'string' && facts.has(id)));
    const hasQuotes = Object.prototype.hasOwnProperty.call(proposal, 'evidence');
    const quotesValid =
      !hasQuotes ||
      (Array.isArray(proposal.evidence) &&
        proposal.evidence.every((quote) => typeof quote === 'string' && quote.trim().length > 0));
    const quotes =
      quotesValid && Array.isArray(proposal.evidence) ? (proposal.evidence as string[]) : [];
    const evidence = [
      ...quotes,
      ...(hasIds && idsValid ? ids.map((id) => facts.get(id as string)!) : []),
    ];
    const source = factualSource(brief, slot);
    const evidenceValid =
      idsValid &&
      quotesValid &&
      (!brief.sourceText || evidence.some((quote) => quote.trim().length >= 8)) &&
      evidence.every((quote) => source.includes(quote));
    if (isGroundedTemplateText(text, brief, slot) && evidenceValid)
      return {
        slotId: slot.id,
        source: 'ai',
        status: 'ready',
        text,
        evidence,
      } as TemplateContentProposal;
    return {
      ...safe,
      validationIssue: !text
        ? 'AI_TEXT_EMPTY'
        : text.length > slot.maxLength
          ? 'AI_TEXT_TOO_LONG'
          : !evidenceValid
            ? 'AI_EVIDENCE_INVALID'
            : 'AI_UNSUPPORTED_ASSERTION',
    };
  });
}

/**
 * Computes exact per-section and page-wide box coverage against a template manifest.
 * A writable box is counted as filled only when all of its required text slots have valid proposals.
 */
export function summarizeTemplateBoxCoverage(
  slots: TemplateContentSlot[],
  proposals: TemplateContentProposal[],
  manifest: TemplateContentManifest,
  outline?: TemplateContentSectionPlan[],
): TemplateContentBoxCoverage {
  const bySlotId = new Map(proposals.map((p) => [p.slotId, p]));
  const outlineByBlock = new Map((outline || []).map((o) => [o.blockId, o]));
  const perBlock: TemplateContentBoxCoverageSection[] = [];
  for (const section of manifest.sections) {
    if (!section.totalBoxes) continue;
    let filledBoxes = 0;
    const missingBoxIds: string[] = [];
    for (const box of section.boxes) {
      if (box.locked || box.hidden) continue;
      const allReady =
        box.requiredSlotIds.length > 0 &&
        box.requiredSlotIds.every((slotId) => {
          const p = bySlotId.get(slotId);
          if (!p) return false;
          if (p.status === 'ready') return Boolean(p.text?.trim() || p.imageId);
          if (p.status === 'unchanged') {
            const slot = slots.find((s) => s.id === slotId);
            return Boolean(p.text?.trim() || slot?.current?.trim());
          }
          return false;
        });
      if (allReady) filledBoxes++;
      else missingBoxIds.push(box.boxId);
    }
    perBlock.push({
      blockId: section.blockId,
      blockType: section.blockType,
      heading: outlineByBlock.get(section.blockId)?.question || section.blockType,
      totalBoxes: section.totalBoxes,
      writableBoxes: section.writableBoxes,
      filledBoxes,
      lockedBoxes: section.lockedBoxes,
      hiddenBoxes: section.hiddenBoxes,
      missingBoxIds,
    });
  }
  const totalBoxes = perBlock.reduce((sum, b) => sum + b.totalBoxes, 0);
  const writableBoxes = perBlock.reduce((sum, b) => sum + b.writableBoxes, 0);
  const filledBoxes = perBlock.reduce((sum, b) => sum + b.filledBoxes, 0);
  const lockedBoxes = perBlock.reduce((sum, b) => sum + b.lockedBoxes, 0);
  const hiddenBoxes = perBlock.reduce((sum, b) => sum + b.hiddenBoxes, 0);
  return {
    totalBoxes,
    writableBoxes,
    filledBoxes,
    lockedBoxes,
    hiddenBoxes,
    missingBoxCount: Math.max(0, writableBoxes - filledBoxes),
    perBlock,
  };
}
