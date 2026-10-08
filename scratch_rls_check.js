const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRlsEnv() {
  try {
    console.log('--- Checking Current User ---');
    const currentUserRes = await prisma.$queryRawUnsafe('SELECT current_user, session_user;');
    console.log(currentUserRes);

    const currentUser = currentUserRes[0].current_user;

    console.log('\n--- Checking Role Privileges ---');
    const rolesRes = await prisma.$queryRawUnsafe(
      `SELECT rolname, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb FROM pg_roles WHERE rolname = $1;`, 
      currentUser
    );
    console.log(rolesRes);

    console.log('\n--- Checking FORCE RLS on Profiles Table ---');
    const tableRlsRes = await prisma.$queryRawUnsafe(
      `SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'profiles';`
    );
    console.log(tableRlsRes);
    
    // We will test RLS bypass by attempting to read a profile that isn't ours
    console.log('\n--- Testing RLS Enforcement ---');
    // We execute a raw query to simulate Prisma behavior without withRlsContext
    // If RLS is enforced, and current_user isn't bypassrls, and no claim is set, 
    // it should return 0 rows for a restricted table (like orders or carts if restricted).
    // Let's just check if we can read profiles:
    const profilesCountRes = await prisma.$queryRawUnsafe(`SELECT count(*) as count FROM public.profiles;`);
    console.log('Profiles Count via Raw Query:', Number(profilesCountRes[0].count));

    const cartsCountRes = await prisma.$queryRawUnsafe(`SELECT count(*) as count FROM public.carts;`);
    console.log('Carts Count via Raw Query:', Number(cartsCountRes[0].count));

  } catch(e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}

checkRlsEnv();
