import { BasePrismaRepository } from './base.prisma.repository';

const PRUNE_BATCH_SIZE = 1000;

/** Stores shared request budgets with PostgreSQL's clock and per-key atomic updates. */
export class PrismaRateLimitRepository extends BasePrismaRepository {
  /** Increments the current window or opens a new one when the previous one has expired. */
  async consume(key: string, limit: number, windowMs: number) {
    const [bucket] = await this.db.$queryRaw<{ count: number; reset: number }[]>`
      INSERT INTO public.rate_limit_buckets AS bucket (key, count, expires_at)
      VALUES (${key}, 1, clock_timestamp() + ${windowMs}::integer * interval '1 millisecond')
      ON CONFLICT (key) DO UPDATE SET (count, expires_at) = (
        SELECT CASE WHEN bucket.expires_at <= observed.now THEN 1
                    ELSE LEAST(bucket.count + 1, ${limit + 1}::integer) END,
               CASE WHEN bucket.expires_at <= observed.now
                    THEN observed.now + ${windowMs}::integer * interval '1 millisecond'
                    ELSE bucket.expires_at END
        FROM (SELECT clock_timestamp() AS now) AS observed
      )
      RETURNING count, GREATEST(1, LEAST(
        CEIL(${windowMs}::numeric / 1000),
        CEIL(EXTRACT(EPOCH FROM (expires_at - clock_timestamp())))
      ))::integer AS reset
    `;
    if (!bucket) throw new Error('Rate limit bucket was not returned');
    return bucket;
  }

  /** Removes expired budgets without waiting for keys being used by other requests. */
  async pruneExpired(): Promise<number> {
    return this.db.$executeRaw`
      DELETE FROM public.rate_limit_buckets WHERE key IN (
        SELECT key FROM public.rate_limit_buckets WHERE expires_at <= clock_timestamp()
        ORDER BY expires_at LIMIT ${PRUNE_BATCH_SIZE} FOR UPDATE SKIP LOCKED
      )
    `;
  }
}
