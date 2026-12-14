export type PublishingCategory = {
  id: string;
  name: string;
  slug: string;
};

export type ConnectedSiteItem = {
  id: string;
  name: string;
  platform: string;
  siteUrl: string;
  siteUrlNorm: string;
  username: string | null;
  status: string;
  categoriesJson: PublishingCategory[] | null;
};

export type KnowledgeMode = 'all' | 'seo_kb' | 'rag_kb' | 'none';

export type KnowledgeConfigState = {
  knowledgeMode: KnowledgeMode;
  seoKbId: string;
  ragKbId: string;
  topicalMapId: string;
  topicalNodeId: string;
};

export type SeoKnowledgeBaseOption = {
  id: string;
  name: string;
  description: string | null;
  tone: string;
  brandVoice: string | null;
  isDefault: boolean;
  documentCount: number;
};

export type RagKnowledgeBaseOption = {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  documentCount: number;
  sourceCount: number;
};

export type TopicalNodeItem = {
  id: string;
  title: string;
  keyword: string;
  secondaryKeywords?: string;
  searchIntent?: string;
  summary?: string;
  outline?: string;
  projectId?: string | null;
  projectStatus?: string | null;
  wpPostUrl?: string | null;
  seoScore?: number | null;
};

export type TopicalClusterItem = {
  id: string;
  name: string;
  keyword: string;
  nodes: TopicalNodeItem[];
};

export type TopicalMapItem = {
  id: string;
  title: string;
  rootKeyword: string;
  targetWebsite?: string | null;
  seoKbId?: string | null;
  ragKbId?: string | null;
  pillar: TopicalNodeItem;
  clusters: TopicalClusterItem[];
  usedFallback?: boolean;
  updatedAt?: string;
};

export type KnowledgeOptionsResponse = {
  seoKnowledgeBases: SeoKnowledgeBaseOption[];
  ragKnowledgeBases: RagKnowledgeBaseOption[];
  topicalMaps: TopicalMapItem[];
};

export type KnowledgePreviewResponse = {
  contextText: string;
  tone: string | null;
  brandVoice: string | null;
  seoKbName: string | null;
  ragKbName: string | null;
  sources: Array<{
    kind: 'seo_kb' | 'rag_kb' | 'topical_map';
    id: string;
    title: string;
    snippet: string;
    url?: string | null;
    score: number;
  }>;
  relatedInternalLinks: Array<{
    keyword: string;
    title: string;
    url: string | null;
    status: string;
    projectId: string;
  }>;
};

export type ContentAiProjectItem = {
  id: string;
  title: string;
  slug: string | null;
  primaryKeyword: string;
  secondaryKeywords?: string | null;
  metaDescription?: string | null;
  tags?: string | null;
  targetWebsite: string | null;
  targetWebsiteNorm?: string;
  brandName?: string | null;
  competitorUrl?: string | null;
  outlineContent?: string | null;
  content?: string;
  targetWordCount: number;
  actualWordCount: number;
  wordCountMode?: string;
  llmProvider?: string;
  wpCategoryId?: string | null;
  wpCategoryName?: string | null;
  featuredImageUrl?: string | null;
  status: string;
  mode: string;
  seoScore: number | null;
  wpPostId?: number | null;
  wpPostUrl?: string | null;
  payloadJson?: {
    knowledgeConfig?: Partial<KnowledgeConfigState>;
    writingSkillId?: string | null;
  } | null;
  updatedAt: string;
};

export type SeoCheckItem = {
  id: string;
  label: string;
  passed: boolean;
  severity: 'critical' | 'warning' | 'good';
  points: number;
  maxPoints: number;
  detail: string;
};

export type SeoScoreResult = {
  score: number;
  grade: string;
  stats: {
    words: number;
    chars: number;
    sentences: number;
    paragraphs: number;
    h2Count: number;
    h3Count: number;
    internalLinks: number;
    images: number;
    keywordCount: number;
    keywordDensityPct: number;
  };
  checks: SeoCheckItem[];
  fixableIssues: string[];
};

export type WritingSkillCategory =
  'seo' | 'sales' | 'review' | 'tutorial' | 'brand' | 'news' | 'custom';

export type WritingSkillSummary = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  writingTone: string;
  appliesToBrief: boolean;
  isDefault: boolean;
  isActive: boolean;
  usageCount: number;
  lastUsedAt?: string | null;
  updatedAt: string;
};

export type ContentAiWritingSkillItem = WritingSkillSummary & {
  userId?: string;
  personaRole: string;
  targetAudience: string;
  structureRules: string;
  styleGuidelines: string;
  doRules: string;
  dontRules: string;
  outputTemplate: string;
  exampleSnippet: string;
  createdAt?: string;
};

export type WritingSkillPresetItem = {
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
};

export type ContentAiBootstrap = {
  user: {
    id: string;
    email: string;
    name: string | null;
    role: string;
    plan: string;
    subscriptionStatus: string;
  } | null;
  connectedSites: ConnectedSiteItem[];
  recentProjects: ContentAiProjectItem[];
  apiKeysCount: number;
  writingSkills?: WritingSkillSummary[];
  defaultWritingSkillId?: string | null;
  stats: {
    totalProjects: number;
    totalSchedules: number;
  };
};
