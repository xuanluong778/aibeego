'use client';

import { ContentAdsStudio } from './content-ads-studio/content-ads-studio';

/**
 * Section `/content?tab=create&section=facebook-check` (alias `ads-check`).
 * Reuses CheckContentAdsPanel — no duplicated policy UI.
 */
export function AdsPolicyCheckStudio() {
  return <ContentAdsStudio />;
}

export default AdsPolicyCheckStudio;
