import type { Prisma, PrismaClient } from '@prisma/client';

/**
 * =============================================================================
 * Supabase Row Level Security (RLS) Scoping Pattern for Prisma Repositories
 * =============================================================================
 *
 * PostgreSQL Row Level Security policies rely on Postgres session variables:
 * - `request.jwt.claim.sub` (read by `auth.uid()`)
 * - `role` ('authenticated' or 'anon')
 *
 * Pattern Rationale:
 * 1. Each repository accepts a Prisma client delegate (either the root PrismaClient
 *    or a transaction client `Prisma.TransactionClient`).
 * 2. When executed within an authenticated request context, queries run through an
 *    RLS-configured transaction where `set_config('request.jwt.claim.sub', ...)` is
 *    invoked prior to data access, ensuring database-level policy enforcement.
 * 3. Repositories map raw Prisma relational output models into pure domain
 *    entity interfaces (defined in `interfaces/types.ts`), preserving architectural
 *    boundary isolation so the service layer is never coupled to `@prisma/client`.
 * =============================================================================
 */

export type PrismaClientOrTx = PrismaClient | Prisma.TransactionClient;

export abstract class BasePrismaRepository {
  protected readonly db: PrismaClientOrTx;

  constructor(db: PrismaClientOrTx) {
    this.db = db;
  }
}
