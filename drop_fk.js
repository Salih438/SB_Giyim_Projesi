const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function dropFk() {
  await prisma.$executeRawUnsafe('ALTER TABLE "public"."profiles" DROP CONSTRAINT IF EXISTS "profile_id_fkey";');
  console.log('Dropped FK');
}
dropFk().finally(() => prisma.$disconnect());
