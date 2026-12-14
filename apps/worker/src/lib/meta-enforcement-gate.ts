import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname } from 'path';

/** The only Meta app MarketingAutoAZ may call. */
export const MARKETINGAUTOAZ_META_APP_ID = '1045516051171576';
export const FORBIDDEN_META_APP_IDS = ['1328676135903477', '2394051637998153'] as const;
export const VERIFIED_ISSUER_SCOPE = `issuer_app:${MARKETINGAUTOAZ_META_APP_ID}`;
export const DEFAULT_RESTRICTION_FILE = '/tmp/meta-facebook-restriction.json';

export type MetaGateState = {
  restricted: boolean;
  reason: string;
};

export function createMetaGateState(): MetaGateState {
  return { restricted: false, reason: '' };
}

/**
 * Read META_APP_ID only. FACEBOOK_APP_ID is ignored so it cannot select another app.
 * A forbidden or unexpected id throws. It is never replaced with a different id.
 */
export function resolveMarketingAutoazMetaAppId(
  getEnv: (key: string) => string | undefined,
): string {
  const appId = (getEnv('META_APP_ID') ?? '').trim();
  if (!appId) {
    throw new Error('META_APP_ID is required. FACEBOOK_APP_ID is not a fallback.');
  }
  const expected = (getEnv('META_EXPECTED_APP_ID') ?? MARKETINGAUTOAZ_META_APP_ID).trim();
  if ((FORBIDDEN_META_APP_IDS as readonly string[]).includes(appId) || appId !== expected) {
    throw new Error(
      `META_APP_ID ${appId} is not allowed (expected ${expected}). Calls stop. No other Meta app is selected.`,
    );
  }
  return appId;
}

export function noteMetaGraphFailure(
  state: MetaGateState,
  error: { code?: number; message?: string } | null | undefined,
): boolean {
  const message = (error?.message ?? '').toLowerCase();
  const code = Number(error?.code);
  // Only app-level restrictions lock the whole Meta client; per-user/page code 190 errors
  // (e.g. expired session or "This Page access token belongs to a Page that is not accessible")
  // are handled per connection/page without tripping the global kill-switch.
  const restricted =
    /application has been deleted|error validating application|application has been disabled|app is restricted|api access deactivated/.test(
      message,
    ) ||
    (code === 190 && /application|app is|api access/.test(message));
  if (!restricted) return false;
  state.restricted = true;
  state.reason = error?.message || `Meta Graph error code ${code}`;
  return true;
}

export function evaluateMetaFacebookOperation(
  getEnv: (key: string) => string | undefined,
  state: MetaGateState,
): { blocked: boolean; reason: string } {
  try {
    resolveMarketingAutoazMetaAppId(getEnv);
  } catch (error) {
    return {
      blocked: true,
      reason: error instanceof Error ? error.message : 'invalid_meta_app_id',
    };
  }
  if (state.restricted) {
    return { blocked: true, reason: `Facebook is fail-closed: ${state.reason}` };
  }
  const rawMode = (getEnv('META_FACEBOOK_OPERATIONS') ?? '').trim().toLowerCase();
  const mode = rawMode || 'verified';
  if (mode !== 'verified') {
    return {
      blocked: true,
      reason:
        'Facebook operations are fail-closed because META_FACEBOOK_OPERATIONS is not verified. No other app is used.',
    };
  }
  return { blocked: false, reason: '' };
}

export function assertMetaFacebookOperationAllowed(
  getEnv: (key: string) => string | undefined = (key) => process.env[key],
  state: MetaGateState = gateState,
): void {
  const decision = evaluateMetaFacebookOperation(getEnv, state);
  if (decision.blocked) throw new Error(decision.reason);
}

/** Stored tokens stay in the database. Unverified ones are not sent. */
export function assertStoredFacebookTokenAllowed(
  scopes: readonly string[] | null | undefined,
  getEnv: (key: string) => string | undefined,
  state: MetaGateState,
): void {
  assertMetaFacebookOperationAllowed(getEnv, state);
  const appId = resolveMarketingAutoazMetaAppId(getEnv);
  const expectedScope = `issuer_app:${appId}`;
  const list = scopes ?? [];
  if (list.includes('env_page_token')) {
    throw new Error('Server env Page token is unverified and is not used.');
  }
  const foreignIssuer = list.find((s) => s.startsWith('issuer_app:') && s !== expectedScope);
  if (foreignIssuer) {
    throw new Error(
      `Stored Facebook token belongs to ${foreignIssuer}, expected ${expectedScope}. The token is kept and not sent.`,
    );
  }
  const requireIssuerScope =
    (getEnv('META_FACEBOOK_REQUIRE_ISSUER_SCOPE') ?? '').trim().toLowerCase() === 'true';
  if (requireIssuerScope && !list.includes(expectedScope)) {
    throw new Error(
      `Stored Facebook token has no verified issuer for app ${appId}. The token is kept and not sent.`,
    );
  }
}

export function withVerifiedIssuerScope(scopes: readonly string[]): string[] {
  return scopes.includes(VERIFIED_ISSUER_SCOPE) ? [...scopes] : [...scopes, VERIFIED_ISSUER_SCOPE];
}

export function loadRestrictionState(filePath: string): MetaGateState {
  const state = createMetaGateState();
  if (!filePath || !existsSync(filePath)) return state;
  try {
    const body = JSON.parse(readFileSync(filePath, 'utf8')) as {
      restricted?: boolean;
      reason?: string;
    };
    if (body.restricted) {
      state.restricted = true;
      state.reason = body.reason || 'restriction file';
    }
  } catch {
    state.restricted = true;
    state.reason = 'restriction file is unreadable; fail-closed';
  }
  return state;
}

export function persistRestriction(filePath: string, state: MetaGateState): void {
  if (!filePath || !state.restricted) return;
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(
    filePath,
    JSON.stringify({
      restricted: true,
      reason: state.reason,
      observedAt: new Date().toISOString(),
    }),
  );
}

let installed = false;
let gateState = createMetaGateState();
let originalFetch: typeof fetch | null = null;

export function installMetaFacebookFetchGate(
  getEnv: (key: string) => string | undefined = (key) => process.env[key],
): void {
  if (installed) return;
  installed = true;
  const filePath = (getEnv('META_FACEBOOK_RESTRICTION_FILE') ?? DEFAULT_RESTRICTION_FILE).trim();
  gateState = loadRestrictionState(filePath);
  originalFetch = globalThis.fetch.bind(globalThis);
  const baseFetch = originalFetch;
  globalThis.fetch = async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const isGraph = /^https:\/\/graph(-video)?\.facebook\.com\//i.test(url);
    if (isGraph) {
      const decision = evaluateMetaFacebookOperation(getEnv, gateState);
      if (decision.blocked) throw new Error(decision.reason);
    }
    const response = await baseFetch(input, init);
    if (isGraph) {
      try {
        const body = (await response.clone().json()) as {
          error?: { code?: number; message?: string };
        };
        if (noteMetaGraphFailure(gateState, body.error)) persistRestriction(filePath, gateState);
      } catch {
        // A non-JSON Graph body does not change the latch.
      }
    }
    return response;
  };
}

export function resetMetaFacebookFetchGateForTests(): void {
  if (originalFetch) globalThis.fetch = originalFetch;
  installed = false;
  gateState = createMetaGateState();
  originalFetch = null;
}
