import { createHash } from 'node:crypto';
import { prismaAdmin } from '../db';
import { PrismaRateLimitRepository } from '../repositories/prisma/rate-limit.prisma.repository';

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  unavailable?: boolean;
  reset: number; // in integer seconds until window reset
}

interface InMemoryRecord {
  timestamps: number[];
  windowMs: number;
}

const localMemoryStore = new Map<string, InMemoryRecord>();
let lastPruneTimestamp = Date.now();
const PRUNE_INTERVAL_MS = 60000; // prune every 60 seconds

/**
 * Prunes expired keys from the in-memory store to prevent memory leaks during long uptimes.
 */
function pruneExpiredMemoryRecords(now: number) {
  if (now - lastPruneTimestamp < PRUNE_INTERVAL_MS && localMemoryStore.size < 1000) {
    return;
  }
  lastPruneTimestamp = now;

  for (const [key, record] of localMemoryStore.entries()) {
    record.timestamps = record.timestamps.filter((ts) => ts > now - record.windowMs);
    if (record.timestamps.length === 0) {
      localMemoryStore.delete(key);
    }
  }
}

/**
 * In-memory sliding window rate limiter fallback with periodic auto-pruning.
 * Used in development and test environments.
 */
function checkLocalMemoryLimit(
  identifier: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  pruneExpiredMemoryRecords(now);

  const record = localMemoryStore.get(identifier) ?? { timestamps: [], windowMs };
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


/** Hashes request identifiers before storing them in the shared database. */
export function rateLimitBucketKey(identifier: string): string {
  return createHash('sha256').update(identifier).digest('hex');
}

/** Enforces a shared production budget and denies protected actions if PostgreSQL is unavailable. */
export async function checkRateLimitAsync(identifier: string, limit = 10, windowMs = 60000): Promise<RateLimitResult> {
  if (process.env.NODE_ENV !== 'production') return checkLocalMemoryLimit(identifier, limit, windowMs);

  try {
    const { count, reset } = await new PrismaRateLimitRepository(prismaAdmin).consume(rateLimitBucketKey(identifier), limit, windowMs);
    return { success: count <= limit, limit, remaining: Math.max(0, limit - count), reset };
  } catch {
    console.error('[RateLimiter] Shared request budget unavailable');
    return { success: false, unavailable: true, limit, remaining: 0, reset: Math.ceil(windowMs / 1000) };
  }
}

/** Supports synchronous development and unit-test checks. */
export function checkRateLimit(identifier: string, limit = 10, windowMs = 60000): RateLimitResult {
  if (process.env.NODE_ENV === 'production') {
    return { success: false, unavailable: true, limit, remaining: 0, reset: Math.ceil(windowMs / 1000) };
  }
  return checkLocalMemoryLimit(identifier, limit, windowMs);
}

export const RATE_LIMIT_UNAVAILABLE = 'Bu işlem şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.';

/** Removes expired production buckets through the authenticated maintenance route. */
export async function pruneExpiredRateLimits(): Promise<boolean> {
  try {
    await new PrismaRateLimitRepository(prismaAdmin).pruneExpired();
    return true;
  } catch {
    console.error('[RateLimiter] Expired buckets could not be pruned');
    return false;
  }
}
