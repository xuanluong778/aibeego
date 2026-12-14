import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ContentAiWritingSkill } from '@marketingspa/database';
import { PrismaService } from '../prisma/prisma.service';
import { ContentAiLlmService } from './content-ai-llm.service';
import type {
  AiGenerateWritingSkillDto,
  CreateWritingSkillDto,
  ImportWritingSkillMarkdownDto,
  UpdateWritingSkillDto,
} from './dto/content-ai.dto';

export interface WritingSkillPreset {
  slug: string;
  name: string;
  category: string;
  description: string;
  personaRole: string;
  writingTone: string;
  targetAudience: string;
  structureRules: string;
  styleGuidelines: string;
  doRules: string;
  dontRules: string;
  outputTemplate: string;
  exampleSnippet: string;
  appliesToBrief: boolean;
}

export const WRITING_SKILL_PRESETS: WritingSkillPreset[] = [
  {
    slug: 'chuyen-gia-seo-eeat',
    name: 'Chuyên gia SEO E-E-A-T Chuyên sâu',
    category: 'seo',
    description:
      'Viết bài chuyên sâu theo tiêu chuẩn E-E-A-T của Google: giàu kinh nghiệm thực chiến, dẫn chứng rõ ràng, dễ quét nhanh.',
    personaRole:
      'Bạn là Chuyên gia tư vấn cấp cao & Biên tập viên SEO E-E-A-T với 10 năm kinh nghiệm thực tế tại thị trường Việt Nam.',
    writingTone: 'Chuyên nghiệp, khách quan, giàu thực tiễn, đáng tin cậy',
    targetAudience:
      'Người tìm kiếm giải pháp thực sự, cần kiến thức đúng bản chất và hướng dẫn áp dụng được ngay.',
    structureRules:
      '1. Sapo mở bài trực diện vào vấn đề người đọc gặp phải (không vòng vo định nghĩa sách giáo khoa).\n2. Đưa Tóm tắt nhanh / Key Takeaways dạng danh sách ngắn ở đầu bài.\n3. Mỗi H2 đi từ góc nhìn thực tế + ví dụ cụ thể + lưu ý sai lầm thường gặp.\n4. Bắt buộc có ít nhất 1 bảng so sánh tiêu chí hoặc thông số.\n5. Cuối bài có FAQ 4-5 câu hỏi sát truy vấn tìm kiếm và Kết luận ngắn.',
    styleGuidelines:
      'Viết câu gọn gàng 15-25 từ, mỗi đoạn 2-4 dòng. Dùng thuật ngữ chính xác kèm giải thích ngắn gọn dễ hiểu. Ưu tiên đưa góc nhìn "vì sao nên làm thế này" và "kinh nghiệm thực tế khi triển khai".',
    doRules:
      '- Bôi đậm các ý chốt quan trọng bằng <strong> vừa phải.\n- Chèn số liệu, tiêu chí đánh giá hoặc checklist cụ thể.\n- Đặt góc nhìn chuyên gia xuyên suốt từ đầu đến cuối.',
    dontRules:
      '- Không mở bài bằng "Trong thời đại 4.0 hiện nay..." hay "Ngày nay, nhu cầu...".\n- Không viết sáo rỗng, lặp ý giữa các mục.\n- Không bịa đặt số liệu nghiên cứu nếu không có trong Knowledge Base.',
    outputTemplate:
      '<blockquote><strong>Lưu ý chuyên môn:</strong> Tóm tắt 1 điểm quan trọng nhất người đọc cần ghi nhớ trước khi áp dụng.</blockquote>',
    exampleSnippet:
      'Thay vì chọn theo cảm tính hoặc nhìn vào mức giá niêm yết ban đầu, yếu tố quyết định hiệu quả lâu dài nằm ở 3 thông số vận hành cốt lõi dưới đây.',
    appliesToBrief: true,
  },
  {
    slug: 'ban-hang-chuyen-doi-aida',
    name: 'Bài Bán hàng / Dịch vụ Chuyển đổi cao (PAS + AIDA)',
    category: 'sales',
    description:
      'Tối ưu tỷ lệ chốt đơn/đặt lịch cho landing SEO, bài giới thiệu dịch vụ hoặc sản phẩm chủ lực.',
    personaRole:
      'Bạn là Senior Conversion Copywriter kết hợp chuyên viên tư vấn sản phẩm/dịch vụ hiểu sâu tâm lý khách hàng Việt Nam.',
    writingTone: 'Đồng cảm, thuyết phục, rõ lợi ích, thúc đẩy hành động tự nhiên',
    targetAudience:
      'Khách hàng đang cân nhắc mua hàng/đặt lịch, cần thấy rõ vấn đề của mình, bằng chứng tin cậy và bước hành động kế tiếp.',
    structureRules:
      '1. Mở bài đánh trúng "nỗi đau" hoặc mong muốn thật của khách hàng.\n2. Chỉ ra nguyên nhân khiến các cách làm cũ chưa hiệu quả.\n3. Giới thiệu giải pháp/dịch vụ với lợi ích đo lường được (Benefit > Feature).\n4. Bằng chứng tin cậy: quy trình thực hiện, cam kết, đối tượng phù hợp.\n5. Bảng gói dịch vụ / quyền lợi (nếu phù hợp) & FAQ xử lý từ chối (giá, thời gian, bảo hành).\n6. CTA rõ ràng, nhẹ nhàng cuối bài.',
    styleGuidelines:
      'Chuyển hóa tính năng khô khan thành giá trị khách hàng nhận được. Viết theo nhịp PAS (Problem - Agitate - Solution) ở phần đầu và AIDA ở phần thân & kết. Ngôn từ tự nhiên, không hối thúc lộ liễu kiểu spam.',
    doRules:
      '- Nhấn mạnh sự khác biệt & cam kết minh bạch.\n- Giải đáp thẳng các băn khoăn phổ biến (chi phí, thời gian, bảo hành).\n- Có box gợi ý liên hệ / đặt lịch tư vấn ở phần kết.',
    dontRules:
      '- Không giật tít lừa đảo hay cam kết 100% tuyệt đối vi phạm quảng cáo (ví dụ: "chữa khỏi hoàn toàn 100%", "duy nhất vũ trụ").\n- Không bỏ qua khâu xử lý phản đối của khách mua.',
    outputTemplate:
      '<blockquote><strong>Gợi ý nhanh:</strong> Nếu bạn chưa chắc gói nào phù hợp với nhu cầu hiện tại, hãy chuẩn bị sẵn 2-3 tiêu chí ưu tiên để được tư vấn đúng trọng tâm.</blockquote>',
    exampleSnippet:
      'Điều khiến nhiều khách hàng chần chừ không phải vì thiếu lựa chọn, mà vì chưa có một bảng đối chiếu minh bạch giữa chi phí bỏ ra và kết quả thực nhận sau khi sử dụng.',
    appliesToBrief: true,
  },
  {
    slug: 'review-so-sanh-khach-quan',
    name: 'Review & So sánh Top Sản phẩm Khách quan',
    category: 'review',
    description:
      'Đánh giá công tâm, có tiêu chí chấm điểm rõ ràng, ưu/nhược điểm thật và bảng so sánh dễ chọn.',
    personaRole:
      'Bạn là Reviewer chuyên ngành độc lập chuyên test & đánh giá sản phẩm/dịch vụ thực tế cho người tiêu dùng.',
    writingTone: 'Khách quan, thẳng thắn, cân bằng ưu - nhược điểm, hữu ích',
    targetAudience: 'Người đang ở giai đoạn so sánh nhiều lựa chọn trước khi xuống tiền mua.',
    structureRules:
      '1. Bảng tổng hợp nhanh các lựa chọn (Điểm nổi bật, Phân khúc, Phù hợp với ai).\n2. Bộ tiêu chí đánh giá sử dụng trong bài.\n3. Phân tích từng sản phẩm/giải pháp gồm: Điểm mạnh thực tế, Điểm hạn chế cần cân nhắc, Ai nên chọn.\n4. Mục "Nên chọn phương án nào theo từng nhu cầu?" + FAQ.',
    styleGuidelines:
      'Tránh khen một chiều. Mỗi lựa chọn đều chỉ rõ cả ưu điểm lẫn giới hạn hoặc trường hợp không phù hợp để tạo độ tin cậy cao với người đọc.',
    doRules:
      '- Có bảng so sánh dạng <table> đặt ở phần đầu hoặc sau mục tiêu chí.\n- Nêu rõ "Phù hợp nhất với..." và "Cân nhắc nếu..." cho từng mục.',
    dontRules:
      '- Không khen tất cả lựa chọn đều "hoàn hảo nhất".\n- Không bỏ qua phần nhược điểm hoặc điều kiện sử dụng thực tế.',
    outputTemplate: '',
    exampleSnippet:
      'Lựa chọn A nổi trội ở độ bền và khả năng vận hành ổn định dài hạn, tuy nhiên chi phí đầu tư ban đầu sẽ cao hơn khoảng 20-30% so với mặt bằng phổ thông.',
    appliesToBrief: true,
  },
  {
    slug: 'huong-dan-step-by-step',
    name: 'Hướng dẫn Thực chiến Từng bước (Step-by-Step)',
    category: 'tutorial',
    description:
      'Dạng How-To rõ ràng: điều kiện chuẩn bị, từng bước có thứ tự, lỗi hay gặp và cách xử lý nhanh.',
    personaRole:
      'Bạn là Giảng viên / Kỹ thuật viên hướng dẫn thực hành trực tiếp cho người mới lẫn người đi làm.',
    writingTone: 'Rõ ràng, mạch lạc, thực tế, dễ làm theo từng bước',
    targetAudience:
      'Người cần tự thao tác thành công ngay lần đầu, sợ làm sai hoặc mất thời gian tìm bước thiếu.',
    structureRules:
      '1. Tóm tắt kết quả đạt được & thời gian thực hiện dự kiến.\n2. Checklist điều kiện cần chuẩn bị trước khi bắt đầu.\n3. Các bước thực hiện đánh số rõ ràng (Bước 1, Bước 2, ...), mỗi bước có mục tiêu + thao tác + dấu hiệu kiểm tra thành công.\n4. Bảng "Lỗi thường gặp & Cách khắc phục".\n5. Checklist rà soát lần cuối & FAQ.',
    styleGuidelines:
      'Dùng động từ hành động ở đầu mỗi bước. Chia nhỏ thao tác phức tạp thành danh sách đánh số <ol>. Giải thích ngắn lý do tại sao phải thực hiện bước quan trọng.',
    doRules:
      '- Dùng <ol> cho các bước tuần tự và <ul> cho checklist chuẩn bị.\n- Thêm mục cảnh báo sai lầm dễ mắc phải.',
    dontRules:
      '- Không nhảy cóc bước hoặc nói chung chung kiểu "sau đó bạn cấu hình cho phù hợp".\n- Không viết khối chữ dài quá 4 dòng không ngắt đoạn.',
    outputTemplate: '',
    exampleSnippet:
      'Trước khi thao tác thay đổi cấu hình chính, hãy sao lưu trạng thái hiện tại để có thể khôi phục trong 1 phút nếu phát sinh lỗi ngoài ý muốn.',
    appliesToBrief: true,
  },
  {
    slug: 'pr-thuong-hieu-cao-cap',
    name: 'Báo chí & PR Định vị Thương hiệu Cao cấp',
    category: 'brand',
    description:
      'Văn phong biên tập tinh tế, kể chuyện thương hiệu có chiều sâu, nâng tầm uy tín mà vẫn giữ chuẩn SEO.',
    personaRole:
      'Bạn là Biên tập viên Tạp chí Kinh doanh & Thương hiệu, am hiểu nghệ thuật kể chuyện (Brand Storytelling).',
    writingTone: 'Tinh tế, sâu sắc, sang trọng, truyền cảm hứng đáng tin',
    targetAudience:
      'Khách hàng trung - cao cấp, đối tác B2B, người quan tâm đến triết lý, chất lượng và giá trị bền vững.',
    structureRules:
      '1. Mở đầu bằng một lát cắt thực tế, triết lý làm nghề hoặc câu chuyện chuyển hóa giá trị.\n2. Phân tích bối cảnh và chuẩn mực chất lượng mới trong ngành.\n3. Cách tiếp cận & dấu ấn khác biệt của thương hiệu.\n4. Giá trị thực tế mang lại cho khách hàng / cộng đồng.\n5. Kết bài truyền cảm hứng & định vị bền vững.',
    styleGuidelines:
      'Chọn từ ngữ đắt giá, nhịp văn uyển chuyển, tránh văn phong quảng cáo bình dân hoặc giật gân. Giữ mật độ từ khóa SEO tự nhiên trong mạch kể chuyện.',
    doRules:
      '- Nhấn mạnh triết lý chất lượng, quy chuẩn vận hành và trải nghiệm khách hàng.\n- Dùng blockquote tinh tế làm điểm nhấn câu quote.',
    dontRules:
      '- Không dùng từ ngữ bình dân quá đà, emoji spam hay văn phong sale giảm giá sốc.\n- Không chèn từ khóa thô cứng phá vỡ mạch văn.',
    outputTemplate: '',
    exampleSnippet:
      'Giá trị của một thương hiệu bền vững không nằm ở những lời hứa ồn ào, mà được chứng minh qua từng chi tiết nhỏ nhất trong trải nghiệm khách hàng suốt nhiều năm.',
    appliesToBrief: true,
  },
];

const ALLOWED_CATEGORIES = new Set([
  'seo',
  'sales',
  'review',
  'tutorial',
  'brand',
  'news',
  'custom',
]);

function normalizeCategory(raw?: string | null): string {
  const clean = (raw || 'seo').trim().toLowerCase();
  return ALLOWED_CATEGORIES.has(clean) ? clean : 'custom';
}

function slugifySkill(input: string): string {
  const ascii = (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  return ascii || 'skill-viet-bai';
}

function trimField(v?: string | null, max = 12000): string {
  if (!v) return '';
  return v.trim().slice(0, max);
}

@Injectable()
export class ContentAiSkillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: ContentAiLlmService,
  ) {}

  async listSkills(userId: string) {
    const items = await this.prisma.contentAiWritingSkill.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { isActive: 'desc' }, { updatedAt: 'desc' }],
    });
    return {
      items,
      presets: WRITING_SKILL_PRESETS,
    };
  }

  async listActiveSkillsForBootstrap(userId: string) {
    const items = await this.prisma.contentAiWritingSkill.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        description: true,
        writingTone: true,
        appliesToBrief: true,
        isDefault: true,
        isActive: true,
        usageCount: true,
        lastUsedAt: true,
        updatedAt: true,
      },
    });
    const defaultSkill = items.find((s) => s.isDefault && s.isActive) || null;
    return {
      items,
      defaultWritingSkillId: defaultSkill?.id || null,
    };
  }

  async getSkill(userId: string, id: string): Promise<ContentAiWritingSkill> {
    const skill = await this.prisma.contentAiWritingSkill.findFirst({
      where: { id, userId },
    });
    if (!skill) {
      throw new NotFoundException('Không tìm thấy Skill viết bài');
    }
    return skill;
  }

  private async ensureUniqueSlug(
    userId: string,
    rawSlug: string,
    excludeId?: string,
  ): Promise<string> {
    const base = slugifySkill(rawSlug);
    let candidate = base;
    for (let i = 2; i <= 50; i++) {
      const existing = await this.prisma.contentAiWritingSkill.findFirst({
        where: {
          userId,
          slug: candidate,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });
      if (!existing) return candidate;
      candidate = `${base.slice(0, 130)}-${i}`;
    }
    return `${base.slice(0, 120)}-${Date.now().toString(36)}`;
  }

  async createSkill(userId: string, dto: CreateWritingSkillDto) {
    const name = trimField(dto.name, 160);
    if (!name) {
      throw new BadRequestException('Tên Skill viết bài là bắt buộc');
    }

    const slug = await this.ensureUniqueSlug(userId, dto.slug?.trim() || name);
    const isDefault = Boolean(dto.isDefault);
    const isActive = isDefault ? true : (dto.isActive ?? true);

    return this.prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.contentAiWritingSkill.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }
      return tx.contentAiWritingSkill.create({
        data: {
          userId,
          name,
          slug,
          category: normalizeCategory(dto.category),
          description: trimField(dto.description, 2000),
          personaRole: trimField(dto.personaRole, 4000),
          writingTone: trimField(dto.writingTone, 160),
          targetAudience: trimField(dto.targetAudience, 3000),
          structureRules: trimField(dto.structureRules, 8000),
          styleGuidelines: trimField(dto.styleGuidelines, 12000),
          doRules: trimField(dto.doRules, 6000),
          dontRules: trimField(dto.dontRules, 6000),
          outputTemplate: trimField(dto.outputTemplate, 6000),
          exampleSnippet: trimField(dto.exampleSnippet, 6000),
          appliesToBrief: dto.appliesToBrief ?? true,
          isDefault,
          isActive,
        },
      });
    });
  }

  async updateSkill(userId: string, id: string, dto: UpdateWritingSkillDto) {
    const existing = await this.getSkill(userId, id);

    const nextName = dto.name !== undefined ? trimField(dto.name, 160) : existing.name;
    if (!nextName) {
      throw new BadRequestException('Tên Skill viết bài không được để trống');
    }

    const nextSlug =
      dto.slug !== undefined && dto.slug.trim()
        ? await this.ensureUniqueSlug(userId, dto.slug, existing.id)
        : existing.slug;

    let nextIsDefault = dto.isDefault !== undefined ? Boolean(dto.isDefault) : existing.isDefault;
    let nextIsActive = dto.isActive !== undefined ? Boolean(dto.isActive) : existing.isActive;
    if (nextIsDefault && dto.isActive === false) {
      nextIsDefault = false;
    } else if (nextIsDefault) {
      nextIsActive = true;
    }

    return this.prisma.$transaction(async (tx) => {
      if (nextIsDefault) {
        await tx.contentAiWritingSkill.updateMany({
          where: { userId, isDefault: true, id: { not: existing.id } },
          data: { isDefault: false },
        });
      }
      return tx.contentAiWritingSkill.update({
        where: { id: existing.id },
        data: {
          name: nextName,
          slug: nextSlug,
          category:
            dto.category !== undefined ? normalizeCategory(dto.category) : existing.category,
          description:
            dto.description !== undefined ? trimField(dto.description, 2000) : existing.description,
          personaRole:
            dto.personaRole !== undefined ? trimField(dto.personaRole, 4000) : existing.personaRole,
          writingTone:
            dto.writingTone !== undefined ? trimField(dto.writingTone, 160) : existing.writingTone,
          targetAudience:
            dto.targetAudience !== undefined
              ? trimField(dto.targetAudience, 3000)
              : existing.targetAudience,
          structureRules:
            dto.structureRules !== undefined
              ? trimField(dto.structureRules, 8000)
              : existing.structureRules,
          styleGuidelines:
            dto.styleGuidelines !== undefined
              ? trimField(dto.styleGuidelines, 12000)
              : existing.styleGuidelines,
          doRules: dto.doRules !== undefined ? trimField(dto.doRules, 6000) : existing.doRules,
          dontRules:
            dto.dontRules !== undefined ? trimField(dto.dontRules, 6000) : existing.dontRules,
          outputTemplate:
            dto.outputTemplate !== undefined
              ? trimField(dto.outputTemplate, 6000)
              : existing.outputTemplate,
          exampleSnippet:
            dto.exampleSnippet !== undefined
              ? trimField(dto.exampleSnippet, 6000)
              : existing.exampleSnippet,
          appliesToBrief:
            dto.appliesToBrief !== undefined
              ? Boolean(dto.appliesToBrief)
              : existing.appliesToBrief,
          isDefault: nextIsDefault,
          isActive: nextIsActive,
        },
      });
    });
  }

  async setDefaultSkill(userId: string, skillId?: string | null) {
    const cleanId = skillId?.trim() || '';
    if (!cleanId || cleanId === 'none' || cleanId === '__none__') {
      await this.prisma.contentAiWritingSkill.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      return { ok: true, defaultSkillId: null };
    }

    const target = await this.getSkill(userId, cleanId);
    await this.prisma.$transaction(async (tx) => {
      await tx.contentAiWritingSkill.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      await tx.contentAiWritingSkill.update({
        where: { id: target.id },
        data: { isDefault: true, isActive: true },
      });
    });
    return { ok: true, defaultSkillId: target.id };
  }

  async cloneSkill(userId: string, id: string) {
    const src = await this.getSkill(userId, id);
    return this.createSkill(userId, {
      name: `${src.name} (Bản sao)`,
      category: src.category,
      description: src.description,
      personaRole: src.personaRole,
      writingTone: src.writingTone,
      targetAudience: src.targetAudience,
      structureRules: src.structureRules,
      styleGuidelines: src.styleGuidelines,
      doRules: src.doRules,
      dontRules: src.dontRules,
      outputTemplate: src.outputTemplate,
      exampleSnippet: src.exampleSnippet,
      appliesToBrief: src.appliesToBrief,
      isDefault: false,
      isActive: true,
    });
  }

  async installPreset(userId: string, presetSlug: string) {
    const preset = WRITING_SKILL_PRESETS.find((p) => p.slug === presetSlug);
    if (!preset) {
      throw new NotFoundException('Không tìm thấy mẫu Skill gợi ý');
    }
    return this.createSkill(userId, {
      name: preset.name,
      slug: preset.slug,
      category: preset.category,
      description: preset.description,
      personaRole: preset.personaRole,
      writingTone: preset.writingTone,
      targetAudience: preset.targetAudience,
      structureRules: preset.structureRules,
      styleGuidelines: preset.styleGuidelines,
      doRules: preset.doRules,
      dontRules: preset.dontRules,
      outputTemplate: preset.outputTemplate,
      exampleSnippet: preset.exampleSnippet,
      appliesToBrief: preset.appliesToBrief,
      isDefault: false,
      isActive: true,
    });
  }

  async deleteSkill(userId: string, id: string) {
    const existing = await this.getSkill(userId, id);
    await this.prisma.contentAiWritingSkill.delete({ where: { id: existing.id } });
    return { ok: true, id: existing.id };
  }

  serializeSkillMarkdown(skill: {
    name: string;
    slug?: string;
    category: string;
    description: string;
    personaRole: string;
    writingTone: string;
    targetAudience: string;
    structureRules: string;
    styleGuidelines: string;
    doRules: string;
    dontRules: string;
    outputTemplate: string;
    exampleSnippet: string;
    appliesToBrief: boolean;
  }): string {
    const escYaml = (v: string) => (v || '').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
    const frontmatter = [
      '---',
      `name: "${escYaml(skill.name)}"`,
      skill.slug ? `slug: "${escYaml(skill.slug)}"` : null,
      `category: "${escYaml(skill.category || 'seo')}"`,
      `description: "${escYaml(skill.description)}"`,
      skill.writingTone ? `tone: "${escYaml(skill.writingTone)}"` : null,
      `applies_to_brief: ${skill.appliesToBrief ? 'true' : 'false'}`,
      '---',
    ]
      .filter(Boolean)
      .join('\n');

    const sections: Array<[string, string]> = [
      ['Vai trò AI (Persona)', skill.personaRole],
      ['Đối tượng độc giả (Target Audience)', skill.targetAudience],
      ['Quy tắc cấu trúc bài viết (Structure)', skill.structureRules],
      ['Hướng dẫn phong cách & nghiệp vụ (Instructions)', skill.styleGuidelines],
      ['Những điều BẮT BUỘC làm (Do)', skill.doRules],
      ["Những điều TUYỆT ĐỐI TRÁNH (Don't)", skill.dontRules],
      ['Mẫu bố cục / CTA / Snippet (Output Template)', skill.outputTemplate],
      ['Đoạn văn mẫu tham khảo (Example)', skill.exampleSnippet],
    ];

    const body = sections
      .filter(([, val]) => Boolean(val?.trim()))
      .map(([heading, val]) => `## ${heading}\n\n${val.trim()}`)
      .join('\n\n');

    return `${frontmatter}\n\n# ${skill.name}\n\n${body || '## Hướng dẫn viết\n\nViết bài chuẩn SEO hữu ích, dễ đọc.'}\n`;
  }

  async exportSkillMarkdown(userId: string, id: string) {
    const skill = await this.getSkill(userId, id);
    return {
      id: skill.id,
      filename: `${skill.slug || 'writing-skill'}.md`,
      markdown: this.serializeSkillMarkdown(skill),
    };
  }

  parseSkillMarkdown(rawMarkdown: string): CreateWritingSkillDto {
    const raw = (rawMarkdown || '').replace(/\r\n/g, '\n').trim();
    if (!raw) {
      throw new BadRequestException('Nội dung SKILL.md không được để trống');
    }

    let body = raw;
    const meta: Record<string, string> = {};
    const fmMatch = raw.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
    if (fmMatch && fmMatch[1]) {
      body = raw.slice(fmMatch[0].length).trim();
      for (const line of fmMatch[1].split('\n')) {
        const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
        if (!kv || !kv[1] || !kv[2]) continue;
        const key = kv[1].trim().toLowerCase();
        const val = kv[2].trim().replace(/^["']|["']$/g, '');
        meta[key] = val;
      }
    }

    let h1Name = '';
    const h1Match = body.match(/^#\s+(.+)$/m);
    if (h1Match && h1Match[1]) {
      h1Name = h1Match[1].trim();
    }

    const sectionChunks: Array<{ heading: string; content: string }> = [];
    const lines = body.split('\n');
    let currentHeading = '';
    let buffer: string[] = [];

    for (const line of lines) {
      const h2 = line.match(/^##\s+(.+)$/);
      if (h2 && h2[1]) {
        if (currentHeading || buffer.length > 0) {
          sectionChunks.push({
            heading: currentHeading,
            content: buffer.join('\n').trim(),
          });
        }
        currentHeading = h2[1].trim();
        buffer = [];
      } else if (/^#\s+/.test(line) && !currentHeading && line.trim() === `# ${h1Name}`) {
        continue;
      } else {
        buffer.push(line);
      }
    }
    if (currentHeading || buffer.length > 0) {
      sectionChunks.push({
        heading: currentHeading,
        content: buffer.join('\n').trim(),
      });
    }

    let personaRole = '';
    let targetAudience = '';
    let structureRules = '';
    let styleGuidelines = '';
    let doRules = '';
    let dontRules = '';
    let outputTemplate = '';
    let exampleSnippet = '';
    let writingTone = meta.tone || meta.writing_tone || '';

    const extraNotes: string[] = [];
    for (const chunk of sectionChunks) {
      if (!chunk.content) continue;
      const h = chunk.heading.toLowerCase();
      if (!h) {
        extraNotes.push(chunk.content);
      } else if (/persona|vai tro|vai trò|role/.test(h)) {
        personaRole = personaRole ? `${personaRole}\n${chunk.content}` : chunk.content;
      } else if (/tone|giong van|giọng văn|voice/.test(h)) {
        if (!writingTone) writingTone = (chunk.content.split('\n')[0] ?? '').slice(0, 160);
        else extraNotes.push(`## ${chunk.heading}\n${chunk.content}`);
      } else if (/audience|doi tuong|đối tượng|doc gia|độc giả/.test(h)) {
        targetAudience = targetAudience ? `${targetAudience}\n${chunk.content}` : chunk.content;
      } else if (/structure|cau truc|cấu trúc|outline|dan y|dàn ý/.test(h)) {
        structureRules = structureRules ? `${structureRules}\n${chunk.content}` : chunk.content;
      } else if (/don't|dont|tranh|tránh|cam|cấm|forbidden|never/.test(h)) {
        dontRules = dontRules ? `${dontRules}\n${chunk.content}` : chunk.content;
      } else if (/\bdo\b|bat buoc|bắt buộc|checklist|always/.test(h)) {
        doRules = doRules ? `${doRules}\n${chunk.content}` : chunk.content;
      } else if (/template|output|cta|mau bo cuc|mẫu/.test(h)) {
        outputTemplate = outputTemplate ? `${outputTemplate}\n${chunk.content}` : chunk.content;
      } else if (/example|vi du|ví dụ|sample|doan van mau|đoạn văn mẫu/.test(h)) {
        exampleSnippet = exampleSnippet ? `${exampleSnippet}\n${chunk.content}` : chunk.content;
      } else if (
        /instruction|guideline|huong dan|hướng dẫn|style|phong cach|phong cách|rule/.test(h)
      ) {
        styleGuidelines = styleGuidelines ? `${styleGuidelines}\n${chunk.content}` : chunk.content;
      } else {
        extraNotes.push(`## ${chunk.heading}\n${chunk.content}`);
      }
    }

    if (extraNotes.length > 0) {
      const merged = extraNotes.join('\n\n').trim();
      styleGuidelines = styleGuidelines ? `${styleGuidelines}\n\n${merged}` : merged;
    }

    const resolvedName =
      trimField(meta.name, 160) || trimField(h1Name, 160) || 'Skill Import từ Markdown';

    return {
      name: resolvedName,
      slug: meta.slug ? slugifySkill(meta.slug) : undefined,
      category: normalizeCategory(meta.category),
      description: trimField(meta.description, 2000),
      personaRole: trimField(personaRole, 4000),
      writingTone: trimField(writingTone, 160),
      targetAudience: trimField(targetAudience, 3000),
      structureRules: trimField(structureRules, 8000),
      styleGuidelines: trimField(styleGuidelines, 12000),
      doRules: trimField(doRules, 6000),
      dontRules: trimField(dontRules, 6000),
      outputTemplate: trimField(outputTemplate, 6000),
      exampleSnippet: trimField(exampleSnippet, 6000),
      appliesToBrief:
        meta.applies_to_brief !== undefined
          ? meta.applies_to_brief.toLowerCase() !== 'false'
          : true,
    };
  }

  async importSkillMarkdown(userId: string, dto: ImportWritingSkillMarkdownDto) {
    const parsed = this.parseSkillMarkdown(dto.markdown);
    return this.createSkill(userId, {
      ...parsed,
      name: dto.name?.trim() || parsed.name,
      category: dto.category?.trim() ? normalizeCategory(dto.category) : parsed.category,
      isDefault: dto.isDefault ?? false,
      isActive: true,
    });
  }

  async generateSkillDraftWithAi(userId: string, dto: AiGenerateWritingSkillDto) {
    const goal = trimField(dto.goal, 2000);
    if (!goal) {
      throw new BadRequestException('Vui lòng mô tả mục tiêu / phong cách Skill muốn AI tạo');
    }

    const prompt = `Hãy thiết kế một "Skill viết bài SEO" hoàn chỉnh, thực chiến bằng tiếng Việt dựa trên yêu cầu sau của người dùng.
Trả về DUY NHẤT một JSON hợp lệ (không markdown code block) theo đúng schema:
{
  "name": "Tên Skill ngắn gọn rõ mục đích (tối đa 80 ký tự)",
  "category": "seo | sales | review | tutorial | brand | news | custom",
  "description": "1-2 câu mô tả ngắn khi nào nên bật Skill này",
  "personaRole": "Vai trò AI nhập vai (1-2 câu)",
  "writingTone": "Giọng văn chủ đạo ngắn gọn (tối đa 120 ký tự)",
  "targetAudience": "Chân dung độc giả mục tiêu & mối quan tâm chính",
  "structureRules": "Quy tắc dàn ý & bố cục bài viết (gạch đầu dòng rõ ràng)",
  "styleGuidelines": "Hướng dẫn chi tiết cách viết, cách dùng ví dụ, bảng/list, mật độ từ khóa, nhịp câu",
  "doRules": "3-5 gạch đầu dòng những điều BẮT BUỘC làm",
  "dontRules": "3-5 gạch đầu dòng những điều TUYỆT ĐỐI TRÁNH",
  "outputTemplate": "Khối HTML mẫu nhẹ nhàng (ví dụ blockquote lưu ý hoặc khung CTA cuối bài) nếu phù hợp, hoặc để chuỗi rỗng",
  "exampleSnippet": "1 đoạn văn mẫu 2-3 câu minh họa chuẩn giọng văn của Skill này"
}

Yêu cầu người dùng:
- Mục tiêu Skill: ${goal}
${dto.industry ? `- Ngành hàng / Lĩnh vực: ${dto.industry}` : ''}
${dto.category ? `- Nhóm ưu tiên: ${dto.category}` : ''}
${dto.targetAudience ? `- Đối tượng độc giả: ${dto.targetAudience}` : ''}
${dto.writingTone ? `- Giọng văn mong muốn: ${dto.writingTone}` : ''}
${dto.sampleText ? `- Văn bản / bài mẫu tham khảo giọng văn:\n${dto.sampleText.slice(0, 3000)}` : ''}`;

    const res = await this.llm.generateText(userId, {
      system:
        'Bạn là Chuyên gia Kiến trúc Prompt & Hệ thống Content AI tại Việt Nam. Luôn xuất JSON hợp lệ tiếng Việt, thực tế và súc tích.',
      user: prompt,
      provider: dto.llmProvider,
      temperature: 0.55,
      maxTokens: 2200,
    });

    const jsonMatch = res.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new BadRequestException('AI không trả về định dạng JSON hợp lệ, vui lòng thử lại.');
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    } catch {
      throw new BadRequestException('Không parse được bản nháp Skill từ AI, vui lòng thử lại.');
    }

    const str = (key: string, max = 8000) =>
      typeof parsed[key] === 'string' ? (parsed[key] as string).trim().slice(0, max) : '';

    const draft: CreateWritingSkillDto = {
      name: str('name', 160) || goal.slice(0, 80),
      category: normalizeCategory(str('category') || dto.category),
      description: str('description', 2000),
      personaRole: str('personaRole', 4000),
      writingTone: str('writingTone', 160) || trimField(dto.writingTone, 160),
      targetAudience: str('targetAudience', 3000) || trimField(dto.targetAudience, 3000),
      structureRules: str('structureRules', 8000),
      styleGuidelines: str('styleGuidelines', 12000),
      doRules: str('doRules', 6000),
      dontRules: str('dontRules', 6000),
      outputTemplate: str('outputTemplate', 6000),
      exampleSnippet: str('exampleSnippet', 6000),
      appliesToBrief: true,
    };

    return {
      draft,
      markdownPreview: this.serializeSkillMarkdown({
        name: draft.name,
        category: draft.category || 'seo',
        description: draft.description || '',
        personaRole: draft.personaRole || '',
        writingTone: draft.writingTone || '',
        targetAudience: draft.targetAudience || '',
        structureRules: draft.structureRules || '',
        styleGuidelines: draft.styleGuidelines || '',
        doRules: draft.doRules || '',
        dontRules: draft.dontRules || '',
        outputTemplate: draft.outputTemplate || '',
        exampleSnippet: draft.exampleSnippet || '',
        appliesToBrief: true,
      }),
      provider: res.provider,
      model: res.model,
    };
  }

  async resolveSkillForGeneration(
    userId: string,
    writingSkillId?: string | null,
    opts?: { allowDefaultFallback?: boolean; forBrief?: boolean },
  ): Promise<ContentAiWritingSkill | null> {
    const clean = (writingSkillId || '').trim();
    if (clean === 'none' || clean === '__none__' || clean === 'default_system') {
      return null;
    }

    let skill: ContentAiWritingSkill | null = null;
    if (clean) {
      skill = await this.prisma.contentAiWritingSkill.findFirst({
        where: { id: clean, userId },
      });
      if (!skill) {
        throw new BadRequestException('Skill viết bài đã chọn không tồn tại.');
      }
      if (!skill.isActive) {
        throw new BadRequestException(
          `Skill "${skill.name}" đang tạm tắt. Hãy bật lại hoặc chọn Skill khác.`,
        );
      }
    } else if (opts?.allowDefaultFallback !== false) {
      skill = await this.prisma.contentAiWritingSkill.findFirst({
        where: { userId, isDefault: true, isActive: true },
        orderBy: { updatedAt: 'desc' },
      });
    }

    if (!skill) return null;
    if (opts?.forBrief && !skill.appliesToBrief) return null;
    return skill;
  }

  buildPromptContext(skill: ContentAiWritingSkill | null): {
    systemInstruction: string;
    userPromptBlock: string;
  } {
    if (!skill) {
      return { systemInstruction: '', userPromptBlock: '' };
    }

    const sysParts: string[] = [];
    if (skill.personaRole.trim()) sysParts.push(skill.personaRole.trim());
    if (skill.writingTone.trim()) sysParts.push(`Giọng văn bắt buộc: ${skill.writingTone.trim()}.`);
    if (skill.dontRules.trim())
      sysParts.push('Tuân thủ nghiêm ngặt danh sách điều tuyệt đối tránh của Skill.');

    const lines: string[] = [`=== SKILL VIẾT BÀI ĐANG KÍCH HOẠT: ${skill.name} ===`];
    if (skill.description.trim()) lines.push(`- Mục tiêu Skill: ${skill.description.trim()}`);
    if (skill.personaRole.trim()) lines.push(`- Vai trò (Persona): ${skill.personaRole.trim()}`);
    if (skill.writingTone.trim()) lines.push(`- Giọng văn (Tone): ${skill.writingTone.trim()}`);
    if (skill.targetAudience.trim()) {
      lines.push(`- Đối tượng độc giả mục tiêu: ${skill.targetAudience.trim()}`);
    }
    if (skill.structureRules.trim()) {
      lines.push(`- Quy tắc cấu trúc bài viết:\n${skill.structureRules.trim()}`);
    }
    if (skill.styleGuidelines.trim()) {
      lines.push(`- Hướng dẫn chi tiết cách viết:\n${skill.styleGuidelines.trim()}`);
    }
    if (skill.doRules.trim()) {
      lines.push(`- BẮT BUỘC LÀM (Do):\n${skill.doRules.trim()}`);
    }
    if (skill.dontRules.trim()) {
      lines.push(`- TUYỆT ĐỐI TRÁNH (Don't):\n${skill.dontRules.trim()}`);
    }
    if (skill.outputTemplate.trim()) {
      lines.push(`- Mẫu bố cục / Callout / CTA ưu tiên:\n${skill.outputTemplate.trim()}`);
    }
    if (skill.exampleSnippet.trim()) {
      lines.push(`- Đoạn văn mẫu để bắt chước nhịp văn:\n"""\n${skill.exampleSnippet.trim()}\n"""`);
    }

    return {
      systemInstruction: sysParts.join(' '),
      userPromptBlock: lines.join('\n'),
    };
  }

  recordSkillUsage(skillId?: string | null): void {
    if (!skillId) return;
    void this.prisma.contentAiWritingSkill
      .update({
        where: { id: skillId },
        data: {
          usageCount: { increment: 1 },
          lastUsedAt: new Date(),
        },
      })
      .catch(() => {});
  }
}
