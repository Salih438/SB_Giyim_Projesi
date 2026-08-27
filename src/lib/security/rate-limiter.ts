/**
 * In-memory sliding window rate limiter for Server Actions and Route Handlers.
 * In a multi-instance production cluster, this can be swapped with Redis / Upstash.
 */

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup stale records every 5 minutes
if (typeof setInterval !== 'undefined') {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      record.timestamps = record.timestamps.filter((ts) => now - ts < 600000); // 10 minutes max
      if (record.timestamps.length === 0) {
        rateLimitStore.delete(key);
      }
    }
  }, 300000);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
}


export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Checks if a given identifier exceeds the allowed rate limit.
 *
 * @param identifier Unique key (e.g. `login:${ip}` or `reset:${email}`)
 * @param limit Maximum allowed requests in the time window
 * @param windowMs Time window in milliseconds (e.g. 60000 for 1 minute)
 */
export function checkRateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000,
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  const record = rateLimitStore.get(identifier) ?? { timestamps: [] };

  // Filter out timestamps outside the current sliding window
  record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

  if (record.timestamps.length >= limit) {
    const oldestTimestamp = record.timestamps[0] ?? now;
    const resetTime = oldestTimestamp + windowMs;

    return {
      success: false,
      limit,
      remaining: 0,
      reset: Math.ceil((resetTime - now) / 1000),
    };
  }

  // Record this attempt
  record.timestamps.push(now);
  rateLimitStore.set(identifier, record);

  return {
    success: true,
    limit,
    remaining: limit - record.timestamps.length,
    reset: Math.ceil(windowMs / 1000),
  };
}
