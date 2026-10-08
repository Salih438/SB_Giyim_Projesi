const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkConstraint() {
  const constraints = await prisma.$queryRawUnsafe("SELECT conname, pg_get_constraintdef(c.oid) FROM pg_constraint c JOIN pg_class t ON c.conrelid = t.oid WHERE t.relname = 'profiles';");
  console.log('Constraints on profiles:', constraints);
}
checkConstraint().finally(() => prisma.$disconnect());
