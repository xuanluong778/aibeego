/** Content Ads Studio v1. Additive contract; legacy FacebookPolicy endpoints are retained. */
export type StudioMode = 'meta_ads' | 'facebook_post';
export type StudioSeverity = 'review' | 'high' | 'prohibited';
export type StudioCoverageState = 'complete' | 'partial' | 'unavailable' | 'not_provided';
export type StudioAiDiagnostic = {
  code:
    | 'complete'
    | 'not_configured'
    | 'timeout'
    | 'provider_auth'
    | 'provider_rate_limit'
    | 'provider_unavailable'
    | 'billing_rejected'
    | 'invalid_response'
    | 'invalid_evidence'
    | 'partial_response';
  message: string;
  retryable: boolean;
  attempts: number;
  invalidFindings: number;
};
export type StudioSourceField =
  | 'headline'
  | 'primaryText'
  | 'description'
  | 'cta'
  | 'productService'
  | 'image'
  | 'transcript'
  | 'landing';
export type StudioGoal = 'messages' | 'appointments' | 'leads' | 'sales';
export type StudioContentSource = {
  url: string;
  finalUrl: string;
  kind: 'facebook_post' | 'facebook_video' | 'facebook_reel' | 'website';
  scope: 'full_post' | 'text_only';
  /** User explicitly associates uploaded files with the imported post. */
  mediaAssetIds: string[];
};
export type StudioOffer = {
  type: 'none' | 'discount' | 'coupon' | 'gift' | 'combo' | 'shipping';
  description: string;
  conditions: string;
  startsAt?: string;
  endsAt?: string;
  quantity?: number;
  confirmed: boolean;
};
export type StudioInput = {
  mode: StudioMode;
  headline: string;
  primaryText: string;
  description: string;
  cta: string;
  productService: string;
  brandName: string;
  audience: string;
  country: string;
  ageMin: number;
  specialAdCategory:
    'NONE' | 'HOUSING' | 'EMPLOYMENT' | 'CREDIT' | 'SOCIAL_ISSUES_ELECTIONS_POLITICS';
  goal: StudioGoal;
  tone: string;
  facts: string;
  landingUrl: string;
  landingText: string;
  landingState: StudioCoverageState;
  assetIds: string[];
  source?: StudioContentSource;
  offer: StudioOffer;
};
export type StudioEvidence = {
  field: StudioSourceField;
  quote: string;
  start?: number;
  end?: number;
  assetId?: string;
  startSec?: number;
  endSec?: number;
  box?: { x: number; y: number; w: number; h: number };
};
export type StudioFinding = {
  id: string;
  policyId: string;
  severity: StudioSeverity;
  title: string;
  reason: string;
  suggestion: string;
  evidence: StudioEvidence;
  source: 'rule' | 'ai' | 'vision';
  /** Requires destination review; replacing the quoted ad text cannot verify a website. */
  remediation?: { kind: 'landing'; message: string };
};
export type StudioPolicy = {
  id: string;
  title: string;
  scope: 'community' | 'ads';
  sourceUrl: string;
  sourceStatus: 'verified_guidance' | 'reference_requires_review';
  reviewedAt: string;
};
export type StudioAsset = {
  id: string;
  organizationId: string;
  userId: string;
  hash: string;
  filename: string;
  mime: string;
  kind: 'image' | 'video';
  state: 'queued' | 'processing' | 'complete' | 'partial' | 'failed';
  progress: number;
  createdAt: string;
  expiresAt: string;
  ocrText: string;
  transcript: string;
  visualCoverage: StudioCoverageState;
  audioCoverage: StudioCoverageState;
  findings: StudioFinding[];
  warnings: string[];
  durationSec?: number;
  sampledAt?: number[];
  samplingNote?: string;
};
export type StudioCheck = {
  id: string;
  organizationId: string;
  userId: string;
  inputHash: string;
  policyVersion: string;
  checkedAt: string;
  expiresAt: string;
  status: 'no_findings' | 'review' | 'high' | 'prohibited' | 'incomplete';
  coverageComplete: boolean;
  aiDiagnostic?: StudioAiDiagnostic;
  coverage: {
    text: StudioCoverageState;
    images: { done: number; total: number };
    videos: { done: number; total: number };
    landing: StudioCoverageState;
    ai: StudioCoverageState;
    source?: 'text_only' | 'missing_media' | 'provided_media';
  };
  findings: StudioFinding[];
  policies: StudioPolicy[];
  limitations: string[];
  assets: StudioAsset[];
};
export type StudioVariant = {
  id: string;
  label: string;
  headline: string;
  primaryText: string;
  cta: string;
};
export type StudioOptimization = {
  source: 'ai' | 'template';
  variants: StudioVariant[];
  hooks: string[];
  ctas: string[];
  changes: string[];
  warnings: string[];
  needsRecheck: true;
};

export const STUDIO_LIMITS = Object.freeze({
  assets: 6,
  text: 20000,
  fileBytes: 25 * 1024 * 1024,
  imageBytes: 10 * 1024 * 1024,
  videoSeconds: 180,
  frames: 24,
  retentionSeconds: 86400,
  concurrentMedia: 1,
});
