export type AiTextProvider = 'deepseek' | 'openai';

export type AiEnvReader =
  | { get<T = string>(key: string): T | undefined }
  | Record<string, string | undefined>;

export interface ResolvedAiEndpoint {
  provider: AiTextProvider;
  label: 'DeepSeek' | 'OpenAI';
  apiKey: string;
  baseUrl: string;
  defaultModel: string;
}

function readEnv(env: AiEnvReader, key: string): string {
  if (typeof (env as { get?: unknown }).get === 'function') {
    const val = (env as { get(k: string): unknown }).get(key);
    return typeof val === 'string' ? val.trim() : '';
  }
  const val = (env as Record<string, string | undefined>)[key];
  return typeof val === 'string' ? val.trim() : '';
}

/**
 * Normalizes an OpenAI-compatible base URL by stripping trailing slashes and an
 * accidental `/chat/completions` suffix so callers can append `/chat/completions` or `/models`.
 */
export function normalizeAiBaseUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim();
  const base = (trimmed || fallback).replace(/\/chat\/completions\/?$/i, '').replace(/\/+$/, '');
  return base || fallback;
}

export function getDeepSeekBaseUrl(env: AiEnvReader): string {
  return normalizeAiBaseUrl(readEnv(env, 'DEEPSEEK_BASE_URL'), 'https://api.deepseek.com/v1');
}

export function getOpenAiBaseUrl(env: AiEnvReader): string {
  return normalizeAiBaseUrl(readEnv(env, 'OPENAI_BASE_URL'), 'https://api.openai.com/v1');
}

export function getDeepSeekDefaultModel(env: AiEnvReader): string {
  return readEnv(env, 'DEEPSEEK_MODEL') || 'deepseek-chat';
}

export function getOpenAiDefaultModel(env: AiEnvReader): string {
  return readEnv(env, 'OPENAI_MODEL') || 'gpt-4o-mini';
}

/**
 * Returns preferred text LLM provider order based on `AI_PROVIDER` (`deepseek` | `openai` | `auto`).
 */
export function getPreferredAiProvider(env: AiEnvReader): AiTextProvider | 'auto' {
  const raw = readEnv(env, 'AI_PROVIDER').toLowerCase();
  if (raw === 'deepseek') return 'deepseek';
  if (raw === 'openai') return 'openai';
  return 'auto';
}

/**
 * Resolves the active OpenAI-compatible text endpoint (`deepseek` or `openai`).
 * When `AI_PROVIDER=deepseek` (or `auto` with only `DEEPSEEK_API_KEY` set), uses DeepSeek
 * once `DEEPSEEK_API_KEY` is populated; falls back to `OPENAI_API_KEY` if `DEEPSEEK_API_KEY` is empty.
 */
export function resolveAiTextEndpoint(env: AiEnvReader): ResolvedAiEndpoint | null {
  const deepseekKey = readEnv(env, 'DEEPSEEK_API_KEY');
  const openaiKey = readEnv(env, 'OPENAI_API_KEY');
  const preferred = getPreferredAiProvider(env);

  const deepseekEndpoint: ResolvedAiEndpoint | null = deepseekKey
    ? {
        provider: 'deepseek',
        label: 'DeepSeek',
        apiKey: deepseekKey,
        baseUrl: getDeepSeekBaseUrl(env),
        defaultModel: getDeepSeekDefaultModel(env),
      }
    : null;

  const openaiEndpoint: ResolvedAiEndpoint | null = openaiKey
    ? {
        provider: 'openai',
        label: 'OpenAI',
        apiKey: openaiKey,
        baseUrl: getOpenAiBaseUrl(env),
        defaultModel: getOpenAiDefaultModel(env),
      }
    : null;

  if (preferred === 'openai') {
    return openaiEndpoint ?? deepseekEndpoint;
  }
  if (preferred === 'deepseek') {
    return deepseekEndpoint ?? openaiEndpoint;
  }
  return openaiEndpoint ?? deepseekEndpoint;
}

/**
 * Ensures callers with legacy hardcoded `gpt-*` model defaults automatically map
 * to `DEEPSEEK_MODEL` when DeepSeek is the active endpoint (and vice versa).
 */
export function resolveAiTextModel(
  endpoint: Pick<ResolvedAiEndpoint, 'provider' | 'defaultModel'>,
  requestedModel?: string,
): string {
  const req = (requestedModel || '').trim();
  if (!req) return endpoint.defaultModel;
  if (endpoint.provider === 'deepseek') {
    return /^deepseek/i.test(req) ? req : endpoint.defaultModel;
  }
  return /^deepseek/i.test(req) ? endpoint.defaultModel : req;
}

/** Vision (`image_url` parts) and Whisper audio transcription remain OpenAI-only. */
export function resolveAiOpenAiOnlyEndpoint(env: AiEnvReader): ResolvedAiEndpoint | null {
  const openaiKey = readEnv(env, 'OPENAI_API_KEY');
  if (!openaiKey) return null;
  return {
    provider: 'openai',
    label: 'OpenAI',
    apiKey: openaiKey,
    baseUrl: getOpenAiBaseUrl(env),
    defaultModel: getOpenAiDefaultModel(env),
  };
}
