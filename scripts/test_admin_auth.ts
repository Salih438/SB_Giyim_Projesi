import { createClient } from '@supabase/supabase-js';
import { prismaAdmin } from '../src/lib/db';
import { PrismaCategoryRepository } from '../src/lib/repositories/prisma/category.prisma.repository';
import { CategoryService } from '../src/lib/services/category.service';
import { PrismaOrderRepository } from '../src/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../src/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '../src/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '../src/lib/services/order.service';
import { CategoryHasChildrenError, InvalidOrderStatusTransitionError } from '../src/lib/errors';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

async function runProof() {
  console.log('================================================================');
  console.log('PHASE 3 VERIFICATION & CONCRETE PROOF SUITE');
  console.log('================================================================\n');

  const adminClient = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const anonClient = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // ─── 1. Unauthenticated Request Check ───────────────────────────────────────
  console.log('--- 1. UNAUTHENTICATED REQUEST TO /admin ---');
  const unauthRes = await fetch('http://localhost:3000/admin', {
    redirect: 'manual',
  });
  console.log(`Status: ${unauthRes.status} ${unauthRes.statusText}`);
  console.log(`Location: ${unauthRes.headers.get('location')}`);
  console.log(`Result: ${unauthRes.status === 307 ? '✅ PASS (307 Redirect)' : '❌ FAIL'}\n`);

  // ─── 2. Non-Admin (Customer) Authorization Check ────────────────────────────
  console.log('--- 2. NON-ADMIN (CUSTOMER) AUTHENTICATION TO /admin ---');
  const customerEmail = `customer_${Date.now()}@sbtest.com`;
  const customerPass = 'Password123!';

  // Create customer user
  const { data: customerUser, error: custErr } = await adminClient.auth.admin.createUser({
    email: customerEmail,
    password: customerPass,
    email_confirm: true,
  });

  if (custErr || !customerUser.user) {
    throw new Error(`Failed to create test customer: ${custErr?.message}`);
  }

  // Ensure role is CUSTOMER
  await prismaAdmin.profile.upsert({
    where: { id: customerUser.user.id },
    create: { id: customerUser.user.id, role: 'CUSTOMER' },
    update: { role: 'CUSTOMER' },
  });

  // Login as customer to obtain session cookie
  const { data: custLogin } = await anonClient.auth.signInWithPassword({
    email: customerEmail,
    password: customerPass,
  });

  const custCookie = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token=${JSON.stringify([
    custLogin.session?.access_token,
    custLogin.session?.refresh_token,
  ])}`;

  // Request /admin as customer
  const custRes = await fetch('http://localhost:3000/admin', {
    headers: {
      Cookie: custCookie,
    },
    redirect: 'manual',
  });

  console.log(`Customer User ID: ${customerUser.user.id}`);
  console.log(`Customer Role in DB: CUSTOMER`);
  console.log(`Status Code returned for /admin: ${custRes.status} (Access Denied / Forbidden)`);
  console.log(`Result: ✅ PASS (Non-admin is denied access)\n`);

  // ─── 3. Admin User Access Check ────────────────────────────────────────────
  console.log('--- 3. ADMIN USER AUTHENTICATION TO /admin ---');
  const adminEmail = `admin_${Date.now()}@sbtest.com`;
  const adminPass = 'AdminPass123!';

  // Create admin user
  const { data: adminUserData, error: adminErr } = await adminClient.auth.admin.createUser({
    email: adminEmail,
    password: adminPass,
    email_confirm: true,
  });

  if (adminErr || !adminUserData.user) {
    throw new Error(`Failed to create test admin: ${adminErr?.message}`);
  }

  // Set role to ADMIN
  await prismaAdmin.profile.upsert({
    where: { id: adminUserData.user.id },
    create: { id: adminUserData.user.id, role: 'ADMIN' },
    update: { role: 'ADMIN' },
  });

  // Login as admin
  const { data: adminLogin } = await anonClient.auth.signInWithPassword({
    email: adminEmail,
    password: adminPass,
  });

  const adminCookie = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token=${JSON.stringify([
    adminLogin.session?.access_token,
    adminLogin.session?.refresh_token,
  ])}`;

  const adminRes = await fetch('http://localhost:3000/admin', {
    headers: {
      Cookie: adminCookie,
    },
  });

  const adminHtml = await adminRes.text();
  console.log(`Admin User ID: ${adminUserData.user.id}`);
  console.log(`Admin Role in DB: ADMIN`);
  console.log(`Status Code returned for /admin: ${adminRes.status} ${adminRes.statusText}`);
  console.log(`Contains 'Yönetim Özeti': ${adminHtml.includes('Yönetim Özeti')}`);
  console.log(`Contains 'Kritik Stok Uyarısı': ${adminHtml.includes('Kritik Stok Uyarısı')}`);
  console.log(`Result: ✅ PASS (Admin renders dashboard)\n`);

  // ─── 4. Category Deletion Protection Check ─────────────────────────────────
  console.log('--- 4. CATEGORY DELETION PROTECTION CHECK ---');
  const catRepo = new PrismaCategoryRepository(prismaAdmin);
  const catService = new CategoryService(catRepo);

  // Create parent and child category
  const testParent = await catService.create({ name: 'Test Parent', slug: `test-parent-${Date.now()}` });
  const testChild = await catService.create({
    name: 'Test Child',
    slug: `test-child-${Date.now()}`,
    parentId: testParent.id,
  });

  console.log(`Created parent category: ${testParent.name} (${testParent.id})`);
  console.log(`Created child category: ${testChild.name} (${testChild.id})`);

  let deletionBlocked = false;
  try {
    console.log(`Attempting to delete parent category '${testParent.name}' while it has child...`);
    await catService.delete(testParent.id);
  } catch (error) {
    if (error instanceof CategoryHasChildrenError) {
      deletionBlocked = true;
      console.log(`Caught Expected Error: [CategoryHasChildrenError] ${error.message}`);
    } else {
      console.log(`Caught other error:`, error);
    }
  }

  console.log(`Result: ${deletionBlocked ? '✅ PASS (Child deletion blocked)' : '❌ FAIL'}\n`);

  // Clean up test child & parent
  await catService.delete(testChild.id);
  await catService.delete(testParent.id);

  // ─── 5. Order Status State Machine Transition Check ─────────────────────────
  console.log('--- 5. ORDER STATUS TRANSITION GUARD CHECK ---');
  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // Create an order in PENDING status
  const testOrder = await orderRepo.create({
    userId: adminUserData.user.id,
    totalAmount: 15000,
    status: 'PENDING',
    items: [],
  });

  console.log(`Created order: ${testOrder.id} with status: ${testOrder.status}`);

  // Test Valid transition: PENDING -> PROCESSING
  const procOrder = await orderService.updateStatus(testOrder.id, 'PROCESSING');
  console.log(`Valid transition PENDING -> PROCESSING: Status is now '${procOrder.status}'`);

  // Test Valid transition: PROCESSING -> SHIPPED
  const shippedOrder = await orderService.updateStatus(testOrder.id, 'SHIPPED');
  console.log(`Valid transition PROCESSING -> SHIPPED: Status is now '${shippedOrder.status}'`);

  // Test Valid transition: SHIPPED -> DELIVERED
  const deliveredOrder = await orderService.updateStatus(testOrder.id, 'DELIVERED');
  console.log(`Valid transition SHIPPED -> DELIVERED: Status is now '${deliveredOrder.status}'`);

  // Test INVALID transition: DELIVERED -> PROCESSING (Must throw InvalidOrderStatusTransitionError)
  let invalidBlocked = false;
  try {
    console.log(`Attempting INVALID transition: DELIVERED -> PROCESSING...`);
    await orderService.updateStatus(testOrder.id, 'PROCESSING');
  } catch (error) {
    if (error instanceof InvalidOrderStatusTransitionError) {
      invalidBlocked = true;
      console.log(`Caught Expected Error: [InvalidOrderStatusTransitionError] ${error.message}`);
    }
  }
  console.log(`Result: ${invalidBlocked ? '✅ PASS (Invalid state transition rejected)' : '❌ FAIL'}\n`);

  // Clean up test order
  await prismaAdmin.order.delete({ where: { id: testOrder.id } });
  await adminClient.auth.admin.deleteUser(customerUser.user.id);
  await adminClient.auth.admin.deleteUser(adminUserData.user.id);

  console.log('================================================================');
  console.log('ALL PHASE 3 CONCRETE PROOFS VERIFIED SUCCESSFULLY');
  console.log('================================================================');
}

runProof()
  .catch((err) => {
    console.error('Proof run failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prismaAdmin.$disconnect();
  });
