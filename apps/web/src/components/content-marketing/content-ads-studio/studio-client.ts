import { apiClient, apiUpload } from '@/lib/api-client';
import type {
  StudioInput,
  StudioAsset,
  StudioCheck,
  StudioOptimization,
} from '@/types/content-ads-studio';
export const STUDIO_API = '/content-marketing/content-ads-studio';
export const emptyStudioInput = (): StudioInput => ({
  mode: 'meta_ads',
  headline: '',
  primaryText: '',
  description: '',
  cta: '',
  productService: '',
  brandName: '',
  audience: '',
  country: 'VN',
  ageMin: 18,
  specialAdCategory: 'NONE',
  goal: 'messages',
  tone: 'Rõ ràng, gần gũi',
  facts: '',
  landingUrl: '',
  landingText: '',
  landingState: 'not_provided',
  assetIds: [],
  offer: { type: 'none', description: '', conditions: '', confirmed: false },
});
export const studioRequest = <T>(path: string, body?: unknown) =>
  apiClient<T>(STUDIO_API + path, body ? { method: 'POST', body: JSON.stringify(body) } : {});
export const studioCheck = (input: StudioInput) => studioRequest<StudioCheck>('/check', { input });
export const studioUpload = (file: File, audioConsent: boolean) => {
  const form = new FormData();
  form.append('file', file);
  form.append('audioConsent', String(audioConsent));
  return apiUpload<StudioAsset>(STUDIO_API + '/assets', form);
};
export const studioOptimize = (
  input: StudioInput,
  action: 'rewrite' | 'optimize',
  scope: 'all' | 'headline' | 'primaryText' | 'cta' | 'selected',
  findingIds?: string[],
  checkId?: string,
) =>
  studioRequest<StudioOptimization>('/optimize', {
    input,
    options: { action, scope, findingIds },
    checkId,
  });
export const STUDIO_STATUS = {
  no_findings: 'Chưa phát hiện rủi ro trong phạm vi đã quét',
  review: 'Cần xem lại',
  high: 'Rủi ro cao',
  prohibited: 'Có dấu hiệu nội dung cấm',
  incomplete: 'Chưa kiểm tra đầy đủ',
};
