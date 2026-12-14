export type ApiKeyItem = {
  id: string;
  name: string;
  provider: string;
  keyMasked: string;
  dailyLimit: number | null;
  priority: number;
  enabled: boolean;
  status: string;
  lastVerifiedAt: string | null;
  lastVerifyMessage: string | null;
  createdAt: string;
};

export type PublishingCategory = {
  id: string;
  name: string;
  slug: string;
};

export type PublishingSiteItem = {
  id: string;
  name: string;
  platform: string;
  siteUrl: string;
  siteUrlNorm: string;
  username: string | null;
  status: string;
  categoriesJson: PublishingCategory[] | null;
  lastTestedAt: string | null;
  lastTestMessage: string | null;
  updatedAt: string;
  pluginInstalled?: boolean;
  pluginState?:
    'active' | 'legacy' | 'not_detected' | 'unverifiable' | 'unchecked' | 'stale' | 'paired';
  pluginVersion?: string | null;
  seoAdapter?: string | null;
  pluginCheckedAt?: string | null;
};

export type KnowledgeBaseItem = {
  id: string;
  name: string;
  description: string | null;
  tone: string;
  brandVoice: string | null;
  isDefault: boolean;
  updatedAt: string;
  _count?: { documents: number };
};

export type KnowledgeDocumentItem = {
  id: string;
  kbId: string;
  title: string;
  sourceType: string;
  contentText: string;
  wordCount: number;
  createdAt: string;
};

export type SeoSettingsBootstrap = {
  articleQuota?: {
    plan: string;
    allowed: boolean;
    admin: boolean;
    used: number;
    limit: number | null;
    remaining: number | null;
    resetsAt: string;
  };
  user: {
    id: string;
    email: string;
    name: string | null;
    role: string;
    plan: string;
    subscriptionStatus: string;
    subscriptionEndsAt: string | null;
    trialEndsAt: string | null;
  } | null;
  canManageApiKeys: boolean;
  apiKeys: ApiKeyItem[];
  providerPref: {
    pipelineMultiModel: boolean;
    defaultProvider: string;
  };
  envProviders: {
    geminiConfigured: boolean;
    openaiConfigured: boolean;
    anthropicConfigured: boolean;
    deepseekConfigured: boolean;
  };
  publishingSites: PublishingSiteItem[];
  knowledgeBases: KnowledgeBaseItem[];
  wpPluginPackage?: {
    version: string;
    filename: string;
    downloadUrl: string;
    apiDownloadUrl: string;
  };
  userSetting: {
    emailNotifyEnabled: boolean;
    emailNotifyAddress: string | null;
    emailNotifyDelaySeconds: number;
    systemSettingsJson: Record<string, unknown> | null;
    searchConsoleJson: Record<string, unknown> | null;
    wpPluginConfigJson: Record<string, unknown> | null;
  };
};
