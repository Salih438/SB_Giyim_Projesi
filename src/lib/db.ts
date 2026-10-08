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

export const prismaAdmin =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prismaAdmin;
}

export type DbClient = PrismaClient;
export type TransactionClient = Prisma.TransactionClient;

/**
 * Returns a Prisma client that sets the PostgreSQL RLS context before executing the query.
 * Use this for all user-authenticated operations.
 */
export function getPrismaUser(userId: string) {
  return prismaAdmin.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          const [, result] = await prismaAdmin.$transaction([
            prismaAdmin.$executeRawUnsafe(
              `SELECT set_config('request.jwt.claim.sub', $1, true), set_config('role', 'authenticated', true);`,
              userId,
            ),
            query(args),
          ]);
          return result;
        },
      },
    },
  });
}
