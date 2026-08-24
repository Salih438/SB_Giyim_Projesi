import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Global Prisma Client Singleton
 *
 * In development, Next.js hot-reloads modules which can exhaust database
 * connections if new PrismaClient instances are instantiated repeatedly.
 * We store the client on `globalThis` to preserve a single connection pool.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export type DbClient = PrismaClient;
export type TransactionClient = Prisma.TransactionClient;

/**
 * Authentication context for Row Level Security (RLS) scoping.
 */
export interface RlsAuthContext {
  userId?: string | null;
  role?: 'authenticated' | 'anon' | 'service_role';
}

/**
 * Creates an RLS-scoped transaction runner that sets Postgres session variables
 * (`request.jwt.claim.sub` and `role`) before executing database queries.
 *
 * This ensures that PostgreSQL Row Level Security (RLS) policies using `auth.uid()`
 * evaluate accurately for the specific authenticated user on each request.
 */
export async function withRlsContext<T>(
  client: DbClient,
  auth: RlsAuthContext,
  operation: (tx: TransactionClient) => Promise<T>,
): Promise<T> {
  return client.$transaction(async (tx: Prisma.TransactionClient) => {
    if (auth.userId) {
      // Set the auth.uid() claim for Supabase RLS
      await tx.$executeRawUnsafe(
        `SELECT set_config('request.jwt.claim.sub', $1, true), set_config('role', 'authenticated', true);`,
        auth.userId,
      );
    } else {
      // Unauthenticated / guest session
      await tx.$executeRawUnsafe(`SELECT set_config('role', 'anon', true);`);
    }

    return operation(tx);
  });
}
