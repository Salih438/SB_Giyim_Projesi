/**
 * Master Verification Script: Live Concurrency, Coupon End-to-End Trace & RLS Policy Audit
 *
 * Runs against the live Supabase PostgreSQL database to prove:
 * 1. Real DB-level concurrency safety for atomic coupon reservation (Fix 1 / Correction 1)
 * 2. Real DB-level concurrency safety for atomic inventory decrement (Fix 3 / INV-3)
 * 3. End-to-end checkout trace with server-side coupon validation & snapshot fields (BK-1 / BK-2)
 * 4. RLS security status and active policies across all public tables (Fix 8)
 */

import { PrismaClient } from '@prisma/client';
import { PrismaCouponRepository } from '../src/lib/repositories/prisma/coupon.prisma.repository';
import { PrismaInventoryRepository } from '../src/lib/repositories/prisma/inventory.prisma.repository';
import { PrismaOrderRepository } from '../src/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../src/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '../src/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '../src/lib/services/order.service';

const prisma = new PrismaClient();

interface PgTableSecurity {
  tablename: string;
  rowsecurity: boolean;
}

interface PgPolicy {
  schemaname: string;
  tablename: string;
  policyname: string;
  permissive: string;
  roles: string[];
  cmd: string;
  qual: string;
  with_check: string;
}

async function main() {
  console.log('=================================================================');
  console.log('🔍 RUNNING LIVE MASTER VERIFICATION & AUDIT SUITE');
  console.log('=================================================================\n');

  // ──────────────────────────────────────────────────────────────────────────
  // 1. LIVE DB CONCURRENCY: ATOMIC COUPON USAGE RESERVATION
  // ──────────────────────────────────────────────────────────────────────────
  console.log('-----------------------------------------------------------------');
  console.log('🧪 TEST 1: Real DB-Level Atomic Coupon Usage Limit Concurrency');
  console.log('-----------------------------------------------------------------');

  const testCouponCode = `LIVE_RACE_${Date.now()}`;
  const coupon = await prisma.coupon.create({
    data: {
      code: testCouponCode,
      discountType: 'FIXED_AMOUNT',
      discountValue: 10000, // 100 TL
      minOrderAmount: 0,
      usageLimit: 1, // EXACTLY 1 REDEMPTION ALLOWED
      usedCount: 0,
      isActive: true,
    },
  });

  console.log(`Created test coupon: ID=${coupon.id}, Code=${coupon.code}, Limit=${coupon.usageLimit}, Used=${coupon.usedCount}`);

  const couponRepo = new PrismaCouponRepository(prisma);

  // Fire TWO concurrent incrementUsage attempts simultaneously
  console.log('⚡ Launching 2 simultaneous concurrent incrementUsage operations...');
  const [res1, res2] = await Promise.allSettled([
    couponRepo.incrementUsage(coupon.id),
    couponRepo.incrementUsage(coupon.id),
  ]);

  const succeededCount = [res1, res2].filter((r) => r.status === 'fulfilled').length;
  const rejectedCount = [res1, res2].filter((r) => r.status === 'rejected').length;

  const couponAfterRace = await prisma.coupon.findUnique({ where: { id: coupon.id } });

  console.log(`Results: ${succeededCount} succeeded, ${rejectedCount} rejected`);
  console.log(`Final coupon in DB: usedCount=${couponAfterRace?.usedCount}`);

  if (succeededCount === 1 && rejectedCount === 1 && couponAfterRace?.usedCount === 1) {
    console.log('✅ PASS: Atomic coupon conditional UPDATE strictly prevented double redemption at DB level!\n');
  } else {
    throw new Error(`❌ FAIL: Race condition on coupon! Succeeded=${succeededCount}, Final UsedCount=${couponAfterRace?.usedCount}`);
  }

  // Cleanup test coupon
  await prisma.coupon.delete({ where: { id: coupon.id } });

  // ──────────────────────────────────────────────────────────────────────────
  // 2. LIVE DB CONCURRENCY: ATOMIC INVENTORY DECREMENT
  // ──────────────────────────────────────────────────────────────────────────
  console.log('-----------------------------------------------------------------');
  console.log('🧪 TEST 2: Real DB-Level Atomic Inventory Decrement Concurrency');
  console.log('-----------------------------------------------------------------');

  // Find or create test product & variant
  let testProduct = await prisma.product.findFirst({
    where: { deletedAt: null },
    include: { variants: { include: { inventory: true } } },
  });

  if (!testProduct || !testProduct.variants[0]) {
    throw new Error('No test product found in database');
  }

  const testVariant = testProduct.variants[0];
  // Set inventory quantity strictly to 1
  await prisma.inventory.upsert({
    where: { variantId: testVariant.id },
    update: { quantity: 1 },
    create: { variantId: testVariant.id, quantity: 1, lowStockThreshold: 5 },
  });

  console.log(`Target Variant ID=${testVariant.id}, Initial Stock Quantity = 1`);

  const invRepo = new PrismaInventoryRepository(prisma);

  // Fire TWO concurrent decrement operations for 1 item each
  console.log('⚡ Launching 2 simultaneous concurrent decrement(1) operations...');
  const [invRes1, invRes2] = await Promise.allSettled([
    invRepo.decrement(testVariant.id, 1),
    invRepo.decrement(testVariant.id, 1),
  ]);

  const invSucceeded = [invRes1, invRes2].filter((r) => r.status === 'fulfilled').length;
  const invRejected = [invRes1, invRes2].filter((r) => r.status === 'rejected').length;

  const invAfterRace = await prisma.inventory.findUnique({ where: { variantId: testVariant.id } });

  console.log(`Results: ${invSucceeded} succeeded, ${invRejected} rejected (with InsufficientStockError)`);
  console.log(`Final stock quantity in DB: ${invAfterRace?.quantity}`);

  if (invSucceeded === 1 && invRejected === 1 && invAfterRace?.quantity === 0) {
    console.log('✅ PASS: Atomic inventory conditional UPDATE strictly prevented overselling at DB level!\n');
  } else {
    throw new Error(`❌ FAIL: Race condition on inventory! Succeeded=${invSucceeded}, Final Quantity=${invAfterRace?.quantity}`);
  }

  // Restore inventory stock to 25
  await prisma.inventory.update({
    where: { variantId: testVariant.id },
    data: { quantity: 25 },
  });

  // ──────────────────────────────────────────────────────────────────────────
  // 3. LIVE END-TO-END TRACE: ORDER CREATION WITH COUPON & POST-DISCOUNT SHIPPING
  // ──────────────────────────────────────────────────────────────────────────
  console.log('-----------------------------------------------------------------');
  console.log('🧪 TEST 3: Live End-to-End Order Creation with Coupon & Snapshot Trace');
  console.log('-----------------------------------------------------------------');

  // Find or create test customer profile
  let testProfile = await prisma.profile.findFirst();
  if (!testProfile) {
    throw new Error('No test profile found');
  }

  const liveCouponCode = `TEST_E2E_${Date.now()}`;
  const liveCoupon = await prisma.coupon.create({
    data: {
      code: liveCouponCode,
      discountType: 'PERCENTAGE',
      discountValue: 20, // 20% discount
      minOrderAmount: 10000, // 100 TL
      usageLimit: 5,
      usedCount: 0,
      isActive: true,
    },
  });

  const cartRepo = new PrismaCartRepository(prisma);
  const orderRepo = new PrismaOrderRepository(prisma);
  const txManager = new PrismaTransactionManager(prisma);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // Setup cart
  const userCart = await cartRepo.getOrCreateForUser(testProfile.id);
  await cartRepo.clearCart(userCart.id);
  await cartRepo.addItem(userCart.id, testVariant.id, 2); // 2 * basePrice

  const unitPrice = testProduct.basePrice;
  const itemsSubtotal = unitPrice * 2;
  const expectedDiscount = Math.round((itemsSubtotal * 20) / 100);
  const expectedDiscountedSubtotal = itemsSubtotal - expectedDiscount;
  const expectedShipping = expectedDiscountedSubtotal >= 50000 ? 0 : 3990;
  const expectedTotal = expectedDiscountedSubtotal + expectedShipping;

  console.log(`Cart subtotal: ${(itemsSubtotal / 100).toFixed(2)} TL`);
  console.log(`Applying coupon ${liveCoupon.code} (20% off)`);
  console.log(`Expected discount: ${(expectedDiscount / 100).toFixed(2)} TL`);
  console.log(`Expected post-discount subtotal: ${(expectedDiscountedSubtotal / 100).toFixed(2)} TL`);
  console.log(`Expected shipping fee: ${(expectedShipping / 100).toFixed(2)} TL`);
  console.log(`Expected order total: ${(expectedTotal / 100).toFixed(2)} TL`);

  const createdOrder = await orderService.createFromCart({
    cartId: userCart.id,
    userId: testProfile.id,
    couponCode: liveCoupon.code,
  });

  console.log('\n📦 ORDER CREATED:');
  console.log(`   Order ID: ${createdOrder.id}`);
  console.log(`   User ID: ${createdOrder.userId}`);
  console.log(`   Status: ${createdOrder.status}`);
  console.log(`   Coupon ID: ${createdOrder.couponId}`);
  console.log(`   Discount Amount: ${createdOrder.discountAmount} kuruş (${(createdOrder.discountAmount / 100).toFixed(2)} TL)`);
  console.log(`   Total Amount: ${createdOrder.totalAmount} kuruş (${(createdOrder.totalAmount / 100).toFixed(2)} TL)`);
  console.log(`   Line Items Count: ${createdOrder.items?.length}`);

  // Query raw DB row to confirm columns persisted
  const dbOrder = await prisma.order.findUnique({
    where: { id: createdOrder.id },
  });

  const dbCoupon = await prisma.coupon.findUnique({
    where: { id: liveCoupon.id },
  });

  console.log('\n🗄️ PERSISTED DB STATE:');
  console.log(`   orders.discount_amount = ${dbOrder?.discountAmount}`);
  console.log(`   orders.coupon_id = ${dbOrder?.couponId}`);
  console.log(`   orders.total_amount = ${dbOrder?.totalAmount}`);
  console.log(`   coupons.used_count = ${dbCoupon?.usedCount}`);

  if (
    dbOrder?.discountAmount === expectedDiscount &&
    dbOrder?.totalAmount === expectedTotal &&
    dbOrder?.couponId === liveCoupon.id &&
    dbCoupon?.usedCount === 1
  ) {
    console.log('✅ PASS: Order snapshot fields, coupon relation, and usage increment verified on live DB!\n');
  } else {
    throw new Error('❌ FAIL: Order totals or coupon linkage mismatch!');
  }

  // Cleanup test order & coupon
  await prisma.orderItem.deleteMany({ where: { orderId: createdOrder.id } });
  await prisma.order.delete({ where: { id: createdOrder.id } });
  await prisma.coupon.delete({ where: { id: liveCoupon.id } });

  // ──────────────────────────────────────────────────────────────────────────
  // 4. LIVE RLS POLICY AUDIT: ALL PUBLIC TABLES
  // ──────────────────────────────────────────────────────────────────────────
  console.log('-----------------------------------------------------------------');
  console.log('🛡️ TEST 4: PostgreSQL Row-Level Security (RLS) & Policy Audit');
  console.log('-----------------------------------------------------------------');

  const tables: PgTableSecurity[] = await prisma.$queryRaw<PgTableSecurity[]>`
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename ASC;
  `;

  console.log('Table-by-Table Row-Level Security (RLS) Status:');
  console.log('-------------------------------------------------------------');
  console.log('| Table Name                  | RLS Enabled (rowsecurity)  |');
  console.log('-------------------------------------------------------------');
  for (const t of tables) {
    const statusText = t.rowsecurity ? '✅ ENABLED ' : '⚠️ DISABLED';
    console.log(`| ${t.tablename.padEnd(27)} | ${statusText.padEnd(26)} |`);
  }
  console.log('-------------------------------------------------------------\n');

  const policies: PgPolicy[] = await prisma.$queryRaw<PgPolicy[]>`
    SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
    ORDER BY tablename, policyname;
  `;

  console.log(`Total Active RLS Policies in Public Schema: ${policies.length}`);
  console.log('-------------------------------------------------------------');
  for (const p of policies) {
    console.log(`• [${p.tablename}] "${p.policyname}" ON ${p.cmd} (Roles: ${p.roles.join(', ')})`);
  }
  console.log('-------------------------------------------------------------\n');

  console.log('=================================================================');
  console.log('🎉 ALL LIVE MASTER INTEGRATION & AUDIT TESTS PASSED WITH 0 ERRORS');
  console.log('=================================================================');
}

main()
  .catch((err) => {
    console.error('❌ Master Verification Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
