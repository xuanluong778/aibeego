import type { StudioFinding, StudioInput } from './studio.types';

/** Derive routing from trusted input/evidence, including checks cached before this metadata existed. */
export function routeStudioFinding(input: StudioInput, finding: StudioFinding): StudioFinding {
  const { remediation: _previous, ...base } = finding;
  // Cached remediation is deliberately discarded; retain the original property-read order.
  void _previous;
  if (
    finding.policyId !== 'landing-consistency' ||
    (finding.evidence.field !== 'landing' &&
      input.landingUrl.trim() &&
      input.landingState === 'complete' &&
      input.landingText.trim() &&
      !/https?:\/\//i.test(finding.evidence.quote))
  )
    return base;
  const loaded = input.landingState === 'complete' && Boolean(input.landingText.trim());
  return {
    ...base,
    remediation: {
      kind: 'landing',
      message: loaded
        ? 'Cần đối chiếu hoặc sửa trang đích cho khớp quảng cáo. Công cụ sửa bài không thay đổi nội dung website; URL trong bài được giữ nguyên.'
        : 'Cần bổ sung URL tại “Trang đích cần kiểm tra” rồi kiểm tra lại để đối chiếu nội dung website. Sửa chữ trong bài không xác minh được trang đích; URL trong bài được giữ nguyên.',
    },
  };
}
