import type { GiftResolvedItem, PlanTier } from '@marketingspa/shared';
export type {
  GiftDraft,
  GiftItemInput,
  GiftDuration,
  GiftResolvedItem,
} from '@marketingspa/shared';
export type GiftCurrent = {
  planName: string;
  tier: PlanTier | 'LEGACY' | null;
  active: boolean;
  legacy: boolean;
  currentEndsAt: string | null;
  scheduledEndsAt: string;
  features: string[];
  limits: Record<string, number> | null;
  monthlyCredits: number;
  creditBalance: number;
  seoLimit: number;
  workMembers: number | null;
  projectsLimited: boolean;
};
export type GiftHistoryItem = {
  id: string;
  organizationId: string;
  createdAt: string;
  createdBy: string;
  createdByName?: string;
  reason: string;
  note: string | null;
  items: GiftResolvedItem[];
  status: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'REVOKED';
  revokedAt: string | null;
  revokedBy: string | null;
  revokeReason: string | null;
  creditRemaining?: number;
};
export type AdminGiftsBootstrap = {
  organization: { id: string; name: string; isActive: boolean };
  current: GiftCurrent;
  catalog: {
    version: number;
    plans: {
      tier: PlanTier;
      name: string;
      features: string[];
      limits: Record<string, number>;
      monthlyCredits: number;
    }[];
    features: {
      code: string;
      label: string;
      limits: Record<string, number>;
      dependencies?: string[];
    }[];
    resources: { code: string; label: string; metered: boolean; feature: string | null }[];
  };
  history: GiftHistoryItem[];
};
export type GiftRights = {
  tier: PlanTier | null;
  features: string[];
  limits: Record<string, number> | null;
  monthlyCredits: number;
  seoLimit: number;
  workMembers: number | null;
};
export type AdminGiftPreview = {
  previewId: string;
  expiresAt: string;
  items: GiftResolvedItem[];
  reason: string;
  note: string | null;
  current: GiftCurrent;
  timeline: { at: string; before: GiftRights; after: GiftRights }[];
  warnings: string[];
};
export type AdminGiftResult = {
  gift: GiftHistoryItem;
  idempotent: boolean;
  balance: { balance: number; giftBalance?: number };
};
