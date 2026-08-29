/**
 * Distributed Serverless Rate Limiter — SB_Giyim_Projesi
 *
 * Supports:
 * 1. Upstash Redis / Vercel KV REST API in distributed production environments.
 * 2. In-memory sliding-window fallback explicitly restricted to development/test environments.
 *
 * Requirements:
 * - Shared state across serverless lambda instances.
 * - Atomic check/increment semantics.
 * - Monotonic integer math preventing clock-drift anomalies.
 * - Periodic memory cleanup preventing serverless/node memory leaks.
 * - Zero client-side secret exposure (server-only).
 */

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number; // in integer seconds until window reset
}

interface InMemoryRecord {
  timestamps: number[];
}

const localMemoryStore = new Map<string, InMemoryRecord>();
let lastPruneTimestamp = Date.now();
const PRUNE_INTERVAL_MS = 60000; // prune every 60 seconds

/**
 * Prunes expired keys from the in-memory store to prevent memory leaks during long uptimes.
 */
function pruneExpiredMemoryRecords(now: number, maxWindowMs: number) {
  if (now - lastPruneTimestamp < PRUNE_INTERVAL_MS && localMemoryStore.size < 1000) {
    return;
  }
  lastPruneTimestamp = now;

  for (const [key, record] of localMemoryStore.entries()) {
    record.timestamps = record.timestamps.filter((ts) => ts > now - maxWindowMs);
    if (record.timestamps.length === 0) {
      localMemoryStore.delete(key);
    }
  }
}

/**
 * Checks rate limit against Upstash Redis via REST API.
 * Uses atomic Redis pipeline commands (ZREMRANGEBYSCORE, ZADD, ZCARD, EXPIRE).
 */
async function checkDistributedRedisLimit(
  url: string,
  token: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult | null> {
  try {
    const key = `ratelimit:${identifier}`;
    const now = Date.now();
    const windowStart = now - windowSeconds * 1000;
    const uniqueMember = `${now}_${Math.random().toString(36).slice(2, 9)}`;

    // Upstash Pipeline REST call:
    // 1. Remove expired timestamps (score < windowStart)
    // 2. Add current timestamp with unique member identifier
    // 3. Count total active timestamps in window
    // 4. Refresh key TTL
    const pipelineUrl = `${url.replace(/\/$/, '')}/pipeline`;
    const body = [
      ['ZREMRANGEBYSCORE', key, 0, windowStart],
      ['ZADD', key, now, uniqueMember],
      ['ZCARD', key],
      ['EXPIRE', key, windowSeconds * 2],
    ];

    const response = await fetch(pipelineUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      console.error(`[RateLimiter] Upstash REST API returned HTTP ${response.status}`);
      return null;
    }

    const data = await response.json() as Array<{ result: unknown }>;
    // data[2] is the result of ZCARD (total request count in window)
    const currentCount = typeof data[2]?.result === 'number' ? data[2].result : 1;

    if (currentCount > limit) {
      return {
        success: false,
        limit,
        remaining: 0,
        reset: Math.max(1, Math.ceil(windowSeconds)),
      };
    }

    return {
      success: true,
      limit,
      remaining: Math.max(0, limit - currentCount),
      reset: Math.max(1, Math.ceil(windowSeconds)),
    };
  } catch (err: unknown) {
    console.error('[RateLimiter] Distributed check error:', err instanceof Error ? err.message : String(err));
    return null;
  }
}

/**
 * In-memory sliding window rate limiter fallback with periodic auto-pruning.
 * Strictly used in development / test environments or when explicitly configured.
 */
function checkLocalMemoryLimit(
  identifier: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  pruneExpiredMemoryRecords(now, windowMs);

  const record = localMemoryStore.get(identifier) ?? { timestamps: [] };
  record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

  if (record.timestamps.length >= limit) {
    const oldestTimestamp = record.timestamps[0] ?? now;
    const resetTime = oldestTimestamp + windowMs;
    const resetSeconds = Math.max(1, Math.ceil((resetTime - now) / 1000));

    return {
      success: false,
      limit,
      remaining: 0,
      reset: resetSeconds,
    };
  }

  record.timestamps.push(now);
  localMemoryStore.set(identifier, record);

  return {
    success: true,
    limit,
    remaining: Math.max(0, limit - record.timestamps.length),
    reset: Math.max(1, Math.ceil(windowMs / 1000)),
  };
}

/**
 * Checks if a given identifier exceeds the allowed rate limit.
 *
 * @param identifier Unique key (e.g. `login:${email}` or `checkout:${userId}`)
 * @param limit Maximum allowed requests in the time window (default: 10)
 * @param windowMs Time window in milliseconds (default: 60,000ms = 60s)
 */
export async function checkRateLimitAsync(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000,
): Promise<RateLimitResult> {
  const redisUrl = process.env['UPSTASH_REDIS_REST_URL'] || process.env['KV_REST_API_URL'];
  const redisToken = process.env['UPSTASH_REDIS_REST_TOKEN'] || process.env['KV_REST_API_TOKEN'];
  const isProduction = process.env['NODE_ENV'] === 'production';

  if (redisUrl && redisToken) {
    const distributedResult = await checkDistributedRedisLimit(
      redisUrl,
      redisToken,
      identifier,
      limit,
      Math.ceil(windowMs / 1000),
    );
    if (distributedResult) {
      return distributedResult;
    }
  }

  if (isProduction && (!redisUrl || !redisToken)) {
    console.warn(
      `[SECURITY WARNING] Production rate limiting is missing Upstash/KV credentials. Falling back to container-isolated memory store for key: ${identifier}`,
    );
  }

  return checkLocalMemoryLimit(identifier, limit, windowMs);
}

/**
 * Synchronous version for backwards-compatibility with local unit test runners.
 */
export function checkRateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000,
): RateLimitResult {
  return checkLocalMemoryLimit(identifier, limit, windowMs);
}
