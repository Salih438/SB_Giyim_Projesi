const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    try {
        const tables = ['category', 'product', 'variant', 'inventory', 'profile', 'address', 'order', 'orderItem', 'review', 'coupon'];
        console.log('=== ROW COUNTS ===');
        for (const table of tables) {
            const count = await prisma[table].count();
            console.log(table + ':', count);
        }
        
        console.log('\n=== PROFILES ===');
        const profiles = await prisma.profile.findMany({ select: { id: true, role: true, createdAt: true } });
        profiles.forEach(p => console.log(p.id, p.role, p.createdAt));
        
        console.log('\n=== AUTH USERS ===');
        const authUsers = await prisma.$queryRawUnsafe('SELECT id, email, created_at FROM auth.users');
        authUsers.forEach(u => console.log(u.email, u.created_at));

        console.log('\n=== ORDERS ===');
        const orders = await prisma.order.findMany({ include: { profile: true }});
        orders.forEach(o => console.log(o.id, o.status, o.profile.id, o.totalAmount));

    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}
main();
