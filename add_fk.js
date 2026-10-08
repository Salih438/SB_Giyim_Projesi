const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function addFk() {
  await prisma.$executeRawUnsafe('DELETE FROM "public"."profiles" WHERE "id" NOT IN (SELECT "id" FROM "auth"."users");');
  console.log('Cleaned orphan profiles');
  await prisma.$executeRawUnsafe('ALTER TABLE "public"."profiles" ADD CONSTRAINT "profile_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;');
  console.log('Added cross-schema FK constraint');
}
addFk().finally(() => prisma.$disconnect());
