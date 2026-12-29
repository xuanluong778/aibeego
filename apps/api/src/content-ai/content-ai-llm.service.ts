import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  getDeepSeekBaseUrl,
  getDeepSeekDefaultModel,
  getOpenAiBaseUrl,
  getOpenAiDefaultModel,
  getPreferredAiProvider,
} from '@marketingspa/shared';
import { PrismaService } from '../prisma/prisma.service';
import { decryptSecret } from '../seo-settings/seo-crypto.util';

export type ResolvedLlmKey = {
  provider: 'openai' | 'google_gemini' | 'anthropic' | 'deepseek' | 'openrouter';
  apiKey: string;
  model: string;
  source: string;
  keyId?: string;
  dailyLimit?: number | null;
};

const DAILY_USAGE = new Map<string, number>();

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function dailyUsageKey(keyId: string): string {
  return `${todayStamp()}:${keyId}`;
}

function getDailyUsed(keyId: string): number {
  return DAILY_USAGE.get(dailyUsageKey(keyId)) ?? 0;
}

function incrementDailyUsed(keyId: string): void {
  const k = dailyUsageKey(keyId);
  DAILY_USAGE.set(k, (DAILY_USAGE.get(k) ?? 0) + 1);
  if (DAILY_USAGE.size > 2000) {
    const prefix = `${todayStamp()}:`;
    for (const existingKey of DAILY_USAGE.keys()) {
      if (!existingKey.startsWith(prefix)) DAILY_USAGE.delete(existingKey);
    }
  }
}

@Injectable()
export class ContentAiLlmService {
  private readonly logger = new Logger(ContentAiLlmService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private normalizeProviderName(raw?: string): string {
    const reqNorm = (raw || 'auto').trim().toLowerCase();
    return reqNorm === 'gemini' ? 'google_gemini' : reqNorm;
  }

  private async resolveCandidates(
    userId: string,
    requestedProvider?: string,
  ): Promise<ResolvedLlmKey[]> {
    const pref = await this.prisma.seoAiProviderPref
      .findUnique({ where: { userId } })
      .catch(() => null);

    let effectiveReq = this.normalizeProviderName(requestedProvider);
    if (effectiveReq === 'auto' && pref?.defaultProvider && pref.defaultProvider !== 'auto') {
      effectiveReq = this.normalizeProviderName(pref.defaultProvider);
    }

    const allowMultiFallback = effectiveReq === 'auto' || Boolean(pref?.pipelineMultiModel);
    const savedKeys = await this.prisma.seoUserApiKey.findMany({
      where: { userId, enabled: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    });

    const preferredEnv = getPreferredAiProvider(this.config);
    const defaultProviders: Array<ResolvedLlmKey['provider']> =
      preferredEnv === 'deepseek'
        ? ['deepseek', 'openai', 'google_gemini', 'anthropic', 'openrouter']
        : ['openai', 'google_gemini', 'anthropic', 'deepseek', 'openrouter'];

    const providerOrder: Array<ResolvedLlmKey['provider']> =
      effectiveReq !== 'auto' &&
      defaultProviders.includes(effectiveReq as ResolvedLlmKey['provider'])
        ? allowMultiFallback
          ? [
              effectiveReq as ResolvedLlmKey['provider'],
              ...defaultProviders.filter((p) => p !== effectiveReq),
            ]
          : [effectiveReq as ResolvedLlmKey['provider']]
        : defaultProviders;

    const candidates: ResolvedLlmKey[] = [];
    let skippedByDailyLimit = 0;

    for (const targetProvider of providerOrder) {
      const matchingUser = savedKeys.filter((k) => {
        const p = this.normalizeProviderName(k.provider);
        return p === targetProvider;
      });
      for (const k of matchingUser) {
        if (k.dailyLimit != null && k.dailyLimit > 0 && getDailyUsed(k.id) >= k.dailyLimit) {
          skippedByDailyLimit += 1;
          continue;
        }
        const plain = decryptSecret(k.keyEncrypted);
        if (!plain) continue;
        candidates.push({
          provider: targetProvider,
          apiKey: plain,
          model: this.defaultModelFor(targetProvider),
          source: `user_key:${k.name}`,
          keyId: k.id,
          dailyLimit: k.dailyLimit,
        });
      }
    }

    for (const p of providerOrder) {
      if (p === 'openrouter' && effectiveReq !== 'openrouter') continue;
      const key = this.envKeyFor(p);
      if (key) {
        candidates.push({
          provider: p,
          apiKey: key,
          model: this.defaultModelFor(p),
          source: 'env',
        });
      }
    }

    if (candidates.length === 0) {
      if (skippedByDailyLimit > 0) {
        throw new BadRequestException(
          'Các API Key đã đạt giới hạn lượt/ngày (dailyLimit). Vui lòng tăng hạn mức hoặc thêm key dự phòng.',
        );
      }
      throw new BadRequestException(
        'Chưa có khóa API AI hợp lệ. Vui lòng vào Cài đặt → Khóa API để thêm key (Gemini / OpenAI / Anthropic / DeepSeek).',
      );
    }

    return candidates;
  }

  async resolveKey(userId: string, requestedProvider?: string): Promise<ResolvedLlmKey> {
    const candidates = await this.resolveCandidates(userId, requestedProvider);
    const first = candidates[0];
    if (!first) {
      throw new BadRequestException('Chưa có khóa API AI hợp lệ.');
    }
    return first;
  }

  private envKeyFor(provider: string): string {
    if (provider === 'openai') return this.config.get<string>('OPENAI_API_KEY')?.trim() || '';
    if (provider === 'google_gemini') {
      return (
        this.config.get<string>('GEMINI_API_KEY')?.trim() ||
        this.config.get<string>('GOOGLE_AI_API_KEY')?.trim() ||
        ''
      );
    }
    if (provider === 'anthropic') return this.config.get<string>('ANTHROPIC_API_KEY')?.trim() || '';
    if (provider === 'deepseek') return this.config.get<string>('DEEPSEEK_API_KEY')?.trim() || '';
    if (provider === 'openrouter')
      return this.config.get<string>('OPENROUTER_API_KEY')?.trim() || '';
    return '';
  }

  private defaultModelFor(provider: string): string {
    if (provider === 'openai') return getOpenAiDefaultModel(this.config);
    if (provider === 'google_gemini')
      return this.config.get<string>('GEMINI_MODEL')?.trim() || 'gemini-2.5-flash';
    if (provider === 'anthropic') return 'claude-3-5-sonnet-latest';
    if (provider === 'deepseek') return getDeepSeekDefaultModel(this.config);
    if (provider === 'openrouter') return 'openai/gpt-4o-mini';
    return 'gpt-4o-mini';
  }

  async getKnowledgeContext(userId: string, keyword: string): Promise<string> {
    const docs = await this.prisma.seoAiKnowledgeDocument.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    if (docs.length === 0) return '';
    const terms = (keyword || '').toLowerCase().split(/\s+/).filter(Boolean);
    const ranked = docs
      .map((d) => {
        const lower = `${d.title}\n${d.contentText}`.toLowerCase();
        const hits = terms.reduce((acc, t) => acc + (lower.includes(t) ? 1 : 0), 0);
        return { d, hits };
      })
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 3);

    return ranked
      .map(({ d }) => `[Tài liệu: ${d.title}]\n${d.contentText.slice(0, 1200)}`)
      .join('\n\n');
  }

  private clampMaxTokensForProvider(provider: string, requested?: number): number {
    const base = typeof requested === 'number' && requested > 0 ? Math.round(requested) : 4096;
    if (provider === 'google_gemini' || provider === 'openai') {
      return Math.min(16384, Math.max(256, base));
    }
    return Math.min(8192, Math.max(256, base));
  }

  private async invokeProvider(
    candidate: ResolvedLlmKey,
    opts: {
      system: string;
      user: string;
      temperature?: number;
      maxTokens?: number;
    },
  ): Promise<{ ok: true; text: string } | { ok: false; status: number; body: string }> {
    const { provider, apiKey, model } = candidate;
    const maxTokens = this.clampMaxTokensForProvider(provider, opts.maxTokens);

    if (provider === 'google_gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${opts.system}\n\n---\n${opts.user}` }] }],
          generationConfig: {
            temperature: opts.temperature ?? 0.5,
            maxOutputTokens: maxTokens,
          },
        }),
      });
      if (!res.ok) {
        return { ok: false, status: res.status, body: await res.text() };
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      return { ok: true, text: text.trim() };
    }

    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature: opts.temperature ?? 0.5,
          system: opts.system,
          messages: [{ role: 'user', content: opts.user }],
        }),
      });
      if (!res.ok) {
        return { ok: false, status: res.status, body: await res.text() };
      }
      const data = (await res.json()) as {
        content?: Array<{ text?: string }>;
      };
      const text = data.content?.map((c) => c.text || '').join('') || '';
      return { ok: true, text: text.trim() };
    }

    const endpoint =
      provider === 'deepseek'
        ? `${getDeepSeekBaseUrl(this.config)}/chat/completions`
        : provider === 'openrouter'
          ? 'https://openrouter.ai/api/v1/chat/completions'
          : `${getOpenAiBaseUrl(this.config)}/chat/completions`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: opts.temperature ?? 0.5,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: opts.system },
          { role: 'user', content: opts.user },
        ],
      }),
    });
    if (!res.ok) {
      return { ok: false, status: res.status, body: await res.text() };
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content || '';
    return { ok: true, text: text.trim() };
  }

  async generateText(
    userId: string,
    opts: {
      system: string;
      user: string;
      provider?: string;
      temperature?: number;
      maxTokens?: number;
    },
  ): Promise<{ text: string; provider: string; model: string }> {
    const candidates = await this.resolveCandidates(userId, opts.provider);
    let lastError = 'Không thể kết nối tới nhà cung cấp AI.';

    for (let i = 0; i < candidates.length; i += 1) {
      const c = candidates[i];
      if (!c) continue;
      if (c.keyId) incrementDailyUsed(c.keyId);
      try {
        const result = await this.invokeProvider(c, opts);
        if (result.ok) {
          return { text: result.text, provider: c.provider, model: c.model };
        }
        lastError = `${c.provider} lỗi HTTP ${result.status}: ${result.body.slice(0, 220)}`;
        this.logger.warn(
          `${c.source} (${c.provider}) HTTP ${result.status}: ${result.body.slice(0, 200)}`,
        );
        // Fail over to next candidate key on auth/quota errors (401/403/429) or rate/server transients (5xx)
        if (![401, 403, 429, 500, 502, 503].includes(result.status)) {
          throw new BadRequestException(lastError);
        }
      } catch (err) {
        if (err instanceof BadRequestException) throw err;
        lastError = err instanceof Error ? err.message : String(err);
        this.logger.warn(`${c.source} (${c.provider}) request error: ${lastError}`);
      }
    }

    throw new BadRequestException(lastError);
  }
}
