const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkTrigger() {
  const triggers = await prisma.$queryRawUnsafe("SELECT tgname FROM pg_trigger WHERE tgname = 'on_auth_user_created';");
  console.log('Trigger found:', triggers);
  
  const authUsers = await prisma.$queryRawUnsafe("SELECT id, email, raw_user_meta_data FROM auth.users LIMIT 5;");
  console.log('Auth Users:', authUsers);
  
  const profiles = await prisma.profile.findMany({ take: 5 });
  console.log('Profiles:', profiles);
}

checkTrigger().finally(() => prisma.$disconnect());
