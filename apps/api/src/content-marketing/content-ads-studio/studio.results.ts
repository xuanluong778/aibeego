import { createHash, randomUUID } from 'node:crypto';
import type { StudioAsset, StudioCheck, StudioFinding, StudioInput } from './studio.types';
import { STUDIO_LIMITS } from './studio.types';
import { policiesForMode, STUDIO_POLICY_LIMITATIONS, STUDIO_POLICY_VERSION } from './studio.policy';
export function canonicalStudioValue(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonicalStudioValue).join(',') + ']';
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => JSON.stringify(k) + ':' + canonicalStudioValue(v))
        .join(',') +
      '}'
    );
  return JSON.stringify(value) ?? 'null';
}
export function studioInputHash(input: StudioInput, assets: StudioAsset[] = []): string {
  return createHash('sha256')
    .update(
      canonicalStudioValue({
        input,
        policyVersion: STUDIO_POLICY_VERSION,
        assets: assets.map((a) => ({
          id: a.id,
          hash: a.hash,
          state: a.state,
          visual: a.visualCoverage,
          audio: a.audioCoverage,
          ocr: a.ocrText,
          transcript: a.transcript,
          findings: a.findings,
        })),
      }),
    )
    .digest('hex');
}
export function aggregateStudioCheck(params: {
  input: StudioInput;
  assets: StudioAsset[];
  findings: StudioFinding[];
  aiState: StudioCheck['coverage']['ai'];
  warnings?: string[];
  organizationId: string;
  userId: string;
  now?: Date;
}): StudioCheck {
  const { input, assets } = params,
    now = params.now || new Date(),
    policies = policiesForMode(input.mode),
    allowed = new Set(policies.map((p) => p.id));
  const findings = [...params.findings, ...assets.flatMap((a) => a.findings)].filter((f) =>
    allowed.has(f.policyId),
  );
  const dedupe = [
    ...new Map(
      findings.map((f) => [
        `${f.policyId}:${f.evidence.field}:${f.evidence.assetId || ''}:${f.evidence.startSec ?? ''}:${f.evidence.start ?? ''}:${f.evidence.quote}`,
        f,
      ]),
    ).values(),
  ];
  const images = assets.filter((a) => a.kind === 'image'),
    videos = assets.filter((a) => a.kind === 'video');
  const complete = (a: StudioAsset) =>
    a.state === 'complete' &&
    a.visualCoverage === 'complete' &&
    ['complete', 'not_provided'].includes(a.audioCoverage);
  const hasText = [
    input.headline,
    input.primaryText,
    input.description,
    input.cta,
    input.productService,
  ].some((s) => s.trim());
  const coverage: StudioCheck['coverage'] = {
    text: hasText ? 'complete' : 'not_provided',
    images: { done: images.filter(complete).length, total: images.length },
    videos: { done: videos.filter(complete).length, total: videos.length },
    landing: input.landingUrl ? input.landingState : input.landingText ? 'partial' : 'not_provided',
    ai: params.aiState,
  };
  const coverageComplete =
    (hasText || assets.length > 0) &&
    assets.every(complete) &&
    (!input.landingUrl || coverage.landing === 'complete') &&
    coverage.landing !== 'partial' &&
    params.aiState === 'complete';
  const status = dedupe.some((f) => f.severity === 'prohibited')
    ? 'prohibited'
    : dedupe.some((f) => f.severity === 'high')
      ? 'high'
      : dedupe.length
        ? 'review'
        : coverageComplete
          ? 'no_findings'
          : 'incomplete';
  return {
    id: randomUUID(),
    organizationId: params.organizationId,
    userId: params.userId,
    inputHash: studioInputHash(input, assets),
    policyVersion: STUDIO_POLICY_VERSION,
    checkedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + STUDIO_LIMITS.retentionSeconds * 1000).toISOString(),
    status,
    coverageComplete,
    coverage,
    findings: dedupe,
    policies,
    limitations: [
      ...STUDIO_POLICY_LIMITATIONS,
      ...(params.warnings || []),
      ...assets.flatMap((a) => [...a.warnings, ...(a.samplingNote ? [a.samplingNote] : [])]),
    ],
    assets,
  };
}
export function studioHandoffDecision(
  check: StudioCheck,
  input: StudioInput,
  assets: StudioAsset[],
  target: 'ads' | 'auto_post',
  confirmed = false,
  now = new Date(),
): { ok: boolean; reason: string } {
  if (check.expiresAt <= now.toISOString())
    return { ok: false, reason: 'Kết quả đã hết hạn; hãy kiểm tra lại.' };
  if (check.inputHash !== studioInputHash(input, assets))
    return {
      ok: false,
      reason: 'Nội dung, tài sản hoặc thông tin quảng cáo đã thay đổi; cần kiểm tra lại.',
    };
  if (target === 'ads' && input.mode !== 'meta_ads')
    return { ok: false, reason: 'Hãy kiểm tra ở chế độ Quảng cáo Meta trước khi chuyển sang Ads.' };
  if (['high', 'prohibited'].includes(check.status))
    return { ok: false, reason: 'Có rủi ro nghiêm trọng cần xử lý trước khi chuyển bản nháp.' };
  if (!check.coverageComplete)
    return { ok: false, reason: 'Chưa kiểm tra đầy đủ; bổ sung dữ liệu và kiểm tra lại.' };
  if (check.status === 'review' && !confirmed)
    return { ok: false, reason: 'Cần xác nhận đã xem các cảnh báo trước khi chuyển bản nháp.' };
  return {
    ok: true,
    reason: 'Bản nháp đủ điều kiện chuyển; thao tác này không đăng bài hay chạy quảng cáo.',
  };
}
