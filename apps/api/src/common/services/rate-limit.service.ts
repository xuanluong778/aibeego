import {
  Injectable,
  Inject,
  Optional,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import { createHash, randomUUID } from 'crypto';
import { REDIS_CLIENT } from '../../redis/redis.constants';

// All keys share a Redis Cluster hash slot. Budgets, TTL and capacity are atomic.
const RATE_LIMIT_SCRIPT = `
local total = redis.call('INCR', KEYS[2])
if total == 1 then redis.call('PEXPIRE', KEYS[2], 60000) end
if total > tonumber(ARGV[4]) then return 0 end
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
redis.call('ZREMRANGEBYSCORE', KEYS[3], '-inf', now)
redis.call('ZREMRANGEBYSCORE', KEYS[4], '-inf', now)
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - tonumber(ARGV[1]))
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) then return 0 end
if not redis.call('ZSCORE', KEYS[3], KEYS[1]) and redis.call('ZCARD', KEYS[3]) >= tonumber(ARGV[5]) then return 0 end
if redis.call('ZCARD', KEYS[4]) >= tonumber(ARGV[6]) then return 0 end
redis.call('ZADD', KEYS[1], now, ARGV[3])
redis.call('PEXPIRE', KEYS[1], ARGV[1])
redis.call('ZADD', KEYS[3], now + tonumber(ARGV[1]), KEYS[1])
redis.call('ZADD', KEYS[4], now + tonumber(ARGV[1]), ARGV[3])
redis.call('PEXPIRE', KEYS[3], 86400000)
redis.call('PEXPIRE', KEYS[4], 86400000)
return 1
`;

type Bucket = { timestamps: number[]; expiresAt: number };

@Injectable()
export class RateLimitService implements OnModuleDestroy {
  private readonly hits = new Map<string, Bucket>();
  private storedHits = 0;
  private aggregate = { startsAt: 0, count: 0 };
  private readonly cleanupTimer: ReturnType<typeof setInterval>;
  private readonly maxKeys: number;
  private readonly maxHits: number;
  private readonly globalLimit: number;

  constructor(
    @Optional() @Inject(REDIS_CLIENT) private readonly redis?: Redis,
    @Optional() config?: ConfigService,
  ) {
    const setting = (name: string, fallback: number, max: number) => {
      const value = Number(config?.get<string>(name, String(fallback)) ?? fallback);
      return Number.isInteger(value) && value > 0 && value <= max ? value : fallback;
    };
    this.maxKeys = setting('RATE_LIMIT_MAX_KEYS', 10000, 100000);
    this.maxHits = setting('RATE_LIMIT_MAX_HITS', 100000, 1000000);
    this.globalLimit = setting('RATE_LIMIT_GLOBAL_CHECKS_PER_MINUTE', 60000, 1000000);
    this.cleanupTimer = setInterval(() => this.purgeExpired(Date.now()), 30000);
    this.cleanupTimer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.cleanupTimer);
  }

  private purgeExpired(now: number) {
    for (const [key, bucket] of this.hits) {
      if (bucket.expiresAt > now) continue;
      this.storedHits -= bucket.timestamps.length;
      this.hits.delete(key);
    }
  }

  async assertWithinLimit(
    key: string,
    limit: number,
    windowMs: number,
    message?: string,
  ): Promise<void> {
    if (
      !key ||
      key.length > 2048 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 10000 ||
      !Number.isInteger(windowMs) ||
      windowMs < 1 ||
      windowMs > 86400000
    ) {
      throw new HttpException('Invalid rate limit request', HttpStatus.TOO_MANY_REQUESTS);
    }
    const reject = () =>
      new HttpException(message || 'Too many requests', HttpStatus.TOO_MANY_REQUESTS);
    if (!this.redis && process.env.NODE_ENV === 'production') {
      throw new ServiceUnavailableException('Redis bắt buộc cho giới hạn yêu cầu production');
    }
    const bucketKey = createHash('sha256')
      .update(JSON.stringify([key, limit, windowMs]))
      .digest('hex');
    if (this.redis) {
      if (this.redis.status !== 'ready')
        throw new ServiceUnavailableException('Hệ thống giới hạn yêu cầu chưa sẵn sàng');
      let allowed: unknown;
      try {
        allowed = await this.redis.eval(
          RATE_LIMIT_SCRIPT,
          4,
          `rate-limit:{api}:${bucketKey}`,
          'rate-limit:{api}:global',
          'rate-limit:{api}:buckets',
          'rate-limit:{api}:hits',
          windowMs,
          limit,
          randomUUID(),
          this.globalLimit,
          this.maxKeys,
          this.maxHits,
        );
      } catch {
        throw new ServiceUnavailableException('Không kiểm tra được giới hạn yêu cầu');
      }
      if (Number(allowed) !== 1) throw reject();
      return;
    }

    const now = Date.now();
    if (now >= this.aggregate.startsAt + 60000) this.aggregate = { startsAt: now, count: 0 };
    if (++this.aggregate.count > this.globalLimit) throw reject();
    if (this.hits.size >= this.maxKeys || this.storedHits >= this.maxHits) this.purgeExpired(now);
    const bucket = this.hits.get(bucketKey);
    const timestamps = (bucket?.timestamps ?? []).filter((t) => t > now - windowMs);
    if (bucket) {
      this.storedHits -= bucket.timestamps.length - timestamps.length;
      bucket.timestamps = timestamps;
    }
    if (
      timestamps.length >= limit ||
      (!bucket && this.hits.size >= this.maxKeys) ||
      this.storedHits >= this.maxHits
    )
      throw reject();
    timestamps.push(now);
    this.storedHits++;
    this.hits.set(bucketKey, { timestamps, expiresAt: now + windowMs });
  }
}
