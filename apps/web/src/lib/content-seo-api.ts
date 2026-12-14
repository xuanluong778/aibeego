'use client';

import { apiClient, getApiBaseUrl } from './api-client';
import { authStorage } from './auth-storage';

/**
 * Bridge API helper for ported Content SEO & SEO Publishing Settings UI.
 * Routes all requests through aibeego's authenticated apiClient (/api/v1/*)
 * with automatic JWT refresh and tenant/session handling.
 */
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiClient<T>(path, options);
}

export function getToken(): string | null {
  return authStorage.getAccessToken();
}

export function getContentSeoApiBaseUrl(): string {
  return getApiBaseUrl();
}

export function clearSession(): void {
  authStorage.clear();
}
