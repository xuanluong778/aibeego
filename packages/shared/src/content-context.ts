import { z } from 'zod';

export const CONTENT_BUYING_STAGES = [
  'AWARENESS',
  'CONSIDERATION',
  'DECISION',
  'POST_PURCHASE',
] as const;

export type ContentBuyingStage = (typeof CONTENT_BUYING_STAGES)[number];

export const CONTENT_RESOURCE_TYPES = [
  'ARTICLE',
  'AUTO_POST',
  'VIDEO_SCRIPT',
  'EMAIL',
  'LANDING_PAGE',
] as const;

export type ContentResourceType = (typeof CONTENT_RESOURCE_TYPES)[number];

export const contentContextMetadataSchema = z.object({
  productId: z.string().nullable().optional(),
  productName: z.string().nullable().optional(),
  audienceSegment: z.string().nullable().optional(),
  buyingStage: z.enum(CONTENT_BUYING_STAGES).nullable().optional(),
  goal: z.string().nullable().optional(),
  campaignId: z.string().nullable().optional(),
  campaignKey: z.string().nullable().optional(),
  campaignName: z.string().nullable().optional(),
  version: z.number().int().min(1).default(1),
  updatedAt: z.string().nullable().optional(),
  updatedById: z.string().nullable().optional(),
});

export type ContentContextMetadata = z.infer<typeof contentContextMetadataSchema>;

export function normalizeContentContextMetadata(
  raw: unknown,
  legacyDefaults?: {
    productName?: string | null;
    audienceSegment?: string | null;
    buyingStage?: ContentBuyingStage | null;
    goal?: string | null;
    campaignId?: string | null;
    campaignKey?: string | null;
    campaignName?: string | null;
  },
): ContentContextMetadata {
  const obj =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const stageRaw = typeof obj.buyingStage === 'string' ? obj.buyingStage.toUpperCase() : null;
  const buyingStage = (CONTENT_BUYING_STAGES as readonly string[]).includes(stageRaw ?? '')
    ? (stageRaw as ContentBuyingStage)
    : (legacyDefaults?.buyingStage ?? null);

  return {
    productId: typeof obj.productId === 'string' && obj.productId ? obj.productId : null,
    productName:
      typeof obj.productName === 'string' && obj.productName
        ? obj.productName
        : (legacyDefaults?.productName ?? null),
    audienceSegment:
      typeof obj.audienceSegment === 'string' && obj.audienceSegment
        ? obj.audienceSegment
        : (legacyDefaults?.audienceSegment ?? null),
    buyingStage,
    goal: typeof obj.goal === 'string' && obj.goal ? obj.goal : (legacyDefaults?.goal ?? null),
    campaignId:
      typeof obj.campaignId === 'string' && obj.campaignId
        ? obj.campaignId
        : (legacyDefaults?.campaignId ?? null),
    campaignKey:
      typeof obj.campaignKey === 'string' && obj.campaignKey
        ? obj.campaignKey
        : (legacyDefaults?.campaignKey ?? null),
    campaignName:
      typeof obj.campaignName === 'string' && obj.campaignName
        ? obj.campaignName
        : (legacyDefaults?.campaignName ?? null),
    version:
      typeof obj.version === 'number' && Number.isInteger(obj.version) && obj.version >= 1
        ? obj.version
        : 1,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : null,
    updatedById: typeof obj.updatedById === 'string' ? obj.updatedById : null,
  };
}

export function buildNextContentContextVersion(input: {
  existingRaw: unknown;
  patch: Partial<Omit<ContentContextMetadata, 'version' | 'updatedAt' | 'updatedById'>>;
  hasStoredRecord: boolean;
  actorId: string;
  nowIso?: string;
}): ContentContextMetadata {
  const existing = normalizeContentContextMetadata(input.existingRaw);
  const nextVersion = input.hasStoredRecord ? existing.version + 1 : 1;
  return {
    productId: input.patch.productId !== undefined ? input.patch.productId : existing.productId,
    productName:
      input.patch.productName !== undefined ? input.patch.productName : existing.productName,
    audienceSegment:
      input.patch.audienceSegment !== undefined
        ? input.patch.audienceSegment
        : existing.audienceSegment,
    buyingStage:
      input.patch.buyingStage !== undefined ? input.patch.buyingStage : existing.buyingStage,
    goal: input.patch.goal !== undefined ? input.patch.goal : existing.goal,
    campaignId: input.patch.campaignId !== undefined ? input.patch.campaignId : existing.campaignId,
    campaignKey:
      input.patch.campaignKey !== undefined ? input.patch.campaignKey : existing.campaignKey,
    campaignName:
      input.patch.campaignName !== undefined ? input.patch.campaignName : existing.campaignName,
    version: nextVersion,
    updatedAt: input.nowIso ?? new Date().toISOString(),
    updatedById: input.actorId,
  };
}

/**
 * Xác định tài nguyên nội dung đã được duyệt hoặc đã xuất bản để chặn tự sửa / xuất bản lại.
 */
export function isContentResourceLocked(input: {
  resourceType: ContentResourceType;
  status?: string | null;
  approvedAt?: Date | string | null;
  publishedAt?: Date | string | null;
  wpPostId?: number | null;
  facebookPostId?: string | null;
  publishedSpec?: unknown;
  inActiveApprovalSnapshot?: boolean;
}): { locked: boolean; reason: string | null } {
  if (input.inActiveApprovalSnapshot) {
    return {
      locked: true,
      reason: 'Tài nguyên đang nằm trong gói Autopilot đã phê duyệt còn hiệu lực.',
    };
  }
  const st = String(input.status ?? '').toUpperCase();
  switch (input.resourceType) {
    case 'ARTICLE': {
      if (
        st === 'PUBLISHED' ||
        st === 'APPROVED' ||
        input.wpPostId != null ||
        input.publishedAt != null
      ) {
        return {
          locked: true,
          reason: 'Bài viết đã được duyệt hoặc đã xuất bản lên website.',
        };
      }
      return { locked: false, reason: null };
    }
    case 'AUTO_POST': {
      if (
        ['APPROVED', 'SCHEDULED', 'PUBLISHING', 'PUBLISHED'].includes(st) ||
        input.approvedAt != null ||
        input.publishedAt != null ||
        input.facebookPostId != null
      ) {
        return {
          locked: true,
          reason: `Bài đăng Fanpage đang ở trạng thái ${st || 'APPROVED/PUBLISHED'}, không được tự sửa hoặc xuất bản lại.`,
        };
      }
      return { locked: false, reason: null };
    }
    case 'VIDEO_SCRIPT': {
      if (['APPROVED', 'PUBLISHED'].includes(st)) {
        return {
          locked: true,
          reason: 'Kịch bản video đã duyệt, không được tự sửa hoặc xuất bản lại.',
        };
      }
      return { locked: false, reason: null };
    }
    case 'EMAIL': {
      if (st && st !== 'DRAFT') {
        return {
          locked: true,
          reason: `Chiến dịch Email đang ở trạng thái ${st}, không được tự sửa hoặc gửi/xuất bản lại.`,
        };
      }
      return { locked: false, reason: null };
    }
    case 'LANDING_PAGE': {
      if (
        ['PUBLISHED', 'ACTIVE'].includes(st) ||
        input.publishedAt != null ||
        input.publishedSpec != null
      ) {
        return {
          locked: true,
          reason:
            'Landing page đã xuất bản hoặc đang hoạt động, không được tự sửa hoặc xuất bản lại.',
        };
      }
      return { locked: false, reason: null };
    }
    default:
      return { locked: false, reason: null };
  }
}
