import { createHash } from 'node:crypto';
import { STUDIO_LIMITS } from './studio.types';
export interface StudioKv {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ...args: any[]): Promise<any>;
  del(key: string): Promise<any>;
}
/** Dedicated Redis prefix. No edits to existing domain records or schema. */
export class StudioRepository {
  constructor(
    private readonly kv: StudioKv,
    private readonly now: () => number = Date.now,
  ) {}
  private key(org: string, user: string, kind: string, id: string) {
    if (!/^[a-f0-9-]{36}$/.test(id) || !['asset', 'check', 'version'].includes(kind))
      throw new Error('Mã dữ liệu không hợp lệ');
    const owner = createHash('sha256')
      .update(org + '\0' + user)
      .digest('hex');
    return `content-ads-studio:v1:${owner}:${kind}:${id}`;
  }
  async save<T extends { id: string; organizationId: string; userId: string; expiresAt: string }>(
    kind: 'asset' | 'check' | 'version',
    value: T,
  ) {
    const ttl = Math.min(
      STUDIO_LIMITS.retentionSeconds,
      Math.floor((Date.parse(value.expiresAt) - this.now()) / 1000),
    );
    if (ttl <= 0) throw new Error('Dữ liệu đã hết hạn');
    await this.kv.set(
      this.key(value.organizationId, value.userId, kind, value.id),
      JSON.stringify(value),
      'EX',
      ttl,
    );
    return value;
  }
  async get<T extends { organizationId: string; userId: string; expiresAt: string }>(
    org: string,
    user: string,
    kind: 'asset' | 'check' | 'version',
    id: string,
  ): Promise<T> {
    const key = this.key(org, user, kind, id),
      raw = await this.kv.get(key);
    if (!raw) throw new Error('Không tìm thấy dữ liệu hoặc không có quyền truy cập.');
    const value = JSON.parse(raw) as T;
    if (value.organizationId !== org || value.userId !== user)
      throw new Error('Không tìm thấy dữ liệu hoặc không có quyền truy cập.');
    if (Date.parse(value.expiresAt) <= this.now()) {
      await this.kv.del(key);
      throw new Error('Dữ liệu đã hết hạn');
    }
    return value;
  }
}
