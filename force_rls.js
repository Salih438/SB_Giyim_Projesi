const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function forceRls() {
  await prisma.$executeRawUnsafe('ALTER TABLE "public"."profiles" FORCE ROW LEVEL SECURITY;');
  await prisma.$executeRawUnsafe('ALTER TABLE "public"."carts" FORCE ROW LEVEL SECURITY;');
  await prisma.$executeRawUnsafe('ALTER TABLE "public"."orders" FORCE ROW LEVEL SECURITY;');
  await prisma.$executeRawUnsafe('ALTER TABLE "public"."addresses" FORCE ROW LEVEL SECURITY;');
  console.log('Forced RLS on tables');
}
forceRls().finally(() => prisma.$disconnect());
