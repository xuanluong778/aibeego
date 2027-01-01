import { createHash, randomUUID } from 'node:crypto';
import type {
  StudioAiDiagnostic,
  StudioAsset,
  StudioCheck,
  StudioFinding,
  StudioInput,
} from './studio.types';
import { STUDIO_LIMITS } from './studio.types';
import { policiesForMode, STUDIO_POLICY_LIMITATIONS, STUDIO_POLICY_VERSION } from './studio.policy';
import { studioSourceCoverage } from './studio.source';
import { routeStudioFinding } from './studio.remediation';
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
  aiDiagnostic?: StudioAiDiagnostic;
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
  const best = new Map<string, StudioFinding>();
  const rank = { review: 1, high: 2, prohibited: 3 };
  for (const f of findings) {
    const key = `${f.policyId}:${f.evidence.field}:${f.evidence.assetId || ''}:${f.evidence.startSec ?? ''}:${f.evidence.start ?? ''}:${f.evidence.quote}`;
    const previous = best.get(key);
    if (!previous || rank[f.severity] > rank[previous.severity]) best.set(key, f);
  }
  const dedupe = [...best.values()].map((f) => routeStudioFinding(input, f));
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
  const sourceCoverage = studioSourceCoverage(input.source);
  const linkedVideoMissing =
    sourceCoverage === 'provided_media' &&
    ['facebook_video', 'facebook_reel'].includes(input.source!.kind) &&
    !videos.some((a) => input.source!.mediaAssetIds.includes(a.id));
  const coverage: StudioCheck['coverage'] = {
    text: hasText ? 'complete' : 'not_provided',
    images: { done: images.filter(complete).length, total: images.length },
    videos: { done: videos.filter(complete).length, total: videos.length },
    landing: input.landingUrl ? input.landingState : input.landingText ? 'partial' : 'not_provided',
    ai: params.aiState,
    ...(sourceCoverage ? { source: linkedVideoMissing ? 'missing_media' : sourceCoverage } : {}),
  };
  const coverageComplete =
    (hasText || assets.length > 0) &&
    coverage.source !== 'missing_media' &&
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
    ...(params.aiDiagnostic ? { aiDiagnostic: params.aiDiagnostic } : {}),
    coverage,
    findings: dedupe,
    policies,
    limitations: [
      ...STUDIO_POLICY_LIMITATIONS,
      ...(coverage.source === 'missing_media'
        ? [
            'Đã lấy phần chữ. Chưa kiểm tra đầy đủ ảnh/video của bài gốc; thêm tệp hoặc chọn rõ chỉ kiểm tra phần chữ.',
          ]
        : coverage.source === 'text_only'
          ? [
              'Chỉ kiểm tra phần chữ. Kết quả này không đại diện cho hình ảnh hoặc lời nói trong video của bài gốc.',
            ]
          : coverage.source === 'provided_media'
            ? [
                'Đã kiểm tra các tệp bạn xác nhận thuộc bài gốc trong phạm vi được hiển thị; video được lấy mẫu khung hình.',
              ]
            : []),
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
    reason:
      (check.coverage.source === 'text_only' ? 'Chỉ kiểm tra phần chữ. ' : '') +
      'Bản nháp đủ điều kiện chuyển; thao tác này không đăng bài hay chạy quảng cáo.',
  };
}
