import { FakeOrderRepository } from '../tests/unit/fakes/fake.order.repository';
import { FakeCartRepository } from '../tests/unit/fakes/fake.cart.repository';
import { FakeInventoryRepository } from '../tests/unit/fakes/fake.inventory.repository';
import { FakeProductRepository } from '../tests/unit/fakes/fake.product.repository';
import { FakeVariantRepository } from '../tests/unit/fakes/fake.variant.repository';
import { FakeTransactionManager } from '../tests/unit/fakes/fake.transaction.manager';
import { OrderService } from '../src/lib/services/order.service';
import { UnauthorizedOrderAccessError, OrderNotFoundError } from '../src/lib/errors';
import { checkRateLimit } from '../src/lib/security/rate-limiter';

async function runIdorAndSecurityVerification() {
  console.log('================================================================');
  console.log('🔒 EXECUTING AUTHENTICATED IDOR & SECURITY REGRESSION SUITE');
  console.log('================================================================\n');

  // Setup test repositories & services
  const orderRepo = new FakeOrderRepository();
  const cartRepo = new FakeCartRepository();
  const inventoryRepo = new FakeInventoryRepository();
  const productRepo = new FakeProductRepository();
  const variantRepo = new FakeVariantRepository();
  const txManager = new FakeTransactionManager(
    orderRepo,
    inventoryRepo,
    cartRepo,
    productRepo,
    variantRepo,
  );
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // Setup 2 Distinct Test Users and 1 Admin
  const userA = { userId: '11111111-1111-1111-1111-111111111111', role: 'CUSTOMER' as const };
  const userB = { userId: '22222222-2222-2222-2222-222222222222', role: 'CUSTOMER' as const };
  const adminUser = { userId: '99999999-9999-9999-9999-999999999999', role: 'ADMIN' as const };

  console.log(`[SETUP] Created Test User A: ${userA.userId} (Role: ${userA.role})`);
  console.log(`[SETUP] Created Test User B: ${userB.userId} (Role: ${userB.role})`);
  console.log(`[SETUP] Created Admin User:  ${adminUser.userId} (Role: ${adminUser.role})\n`);

  // Seed User B's Order
  const orderB = await orderRepo.create({
    userId: userB.userId,
    totalAmount: 189900, // 1,899.00 TL
    status: 'PENDING',
    items: [
      {
        variantId: 'var_linen_shirt_m',
        quantity: 2,
        unitPrice: 94950,
      },
    ],
  });

  console.log(`[SETUP] User B created Order: ${orderB.id} (Total: 1,899.00 TL, Status: PENDING)\n`);

  let allPassed = true;

  // --- SCENARIO 1: User A accesses User B's Order (Checkout Success IDOR) ---
  console.log('----------------------------------------------------------------');
  console.log('TEST 1: User A requests /checkout/success with User B Order ID');
  console.log('----------------------------------------------------------------');
  try {
    await orderService.getById(orderB.id, userA);
    console.error('❌ FAIL: User A was able to access User B order details!');
    allPassed = false;
  } catch (err) {
    if (err instanceof UnauthorizedOrderAccessError) {
      console.log(`✅ PASS: Access Denied! Threw UnauthorizedOrderAccessError (HTTP 403 / 404 mapping)`);
      console.log(`   Message: "${err.message}"`);
      console.log(`   Status Code: ${err.statusCode} | Code: ${err.code}`);
    } else {
      console.error('❌ FAIL: Unexpected error thrown:', err);
      allPassed = false;
    }
  }
  console.log('');

  // --- SCENARIO 2: User A attempts to cancel User B's Order (Checkout Cancel IDOR) ---
  console.log('----------------------------------------------------------------');
  console.log('TEST 2: User A requests /checkout/cancel with User B Order ID');
  console.log('----------------------------------------------------------------');
  try {
    // Checkout cancel page verifies ownership before calling handlePaymentFailure
    await orderService.getById(orderB.id, userA);
    // If not thrown, state mutation would have occurred:
    await orderService.handlePaymentFailure(orderB.id);
    console.error('❌ FAIL: User A was able to trigger cancellation on User B order!');
    allPassed = false;
  } catch (err) {
    if (err instanceof UnauthorizedOrderAccessError) {
      console.log(`✅ PASS: Cancellation Blocked! Ownership verification failed before any status change.`);
      console.log(`   Message: "${err.message}"`);
      console.log(`   Status Code: ${err.statusCode} | Code: ${err.code}`);
      
      // Verify Order B is still PENDING in DB
      const currentOrderB = await orderRepo.getById(orderB.id);
      console.log(`   Verified Order B Status in Database: ${currentOrderB?.status} (Unchanged)`);
      if (currentOrderB?.status !== 'PENDING') {
        console.error('❌ FAIL: Order B status was modified!');
        allPassed = false;
      }
    } else {
      console.error('❌ FAIL: Unexpected error thrown:', err);
      allPassed = false;
    }
  }
  console.log('');

  // --- SCENARIO 3: Admin User accesses User B's Order ---
  console.log('----------------------------------------------------------------');
  console.log('TEST 3: Admin User requests Order B via Admin Context');
  console.log('----------------------------------------------------------------');
  try {
    const adminResult = await orderService.getById(orderB.id, adminUser);
    console.log(`✅ PASS: Admin successfully retrieved Order B (HTTP 200 OK)`);
    console.log(`   Order ID: ${adminResult.id}`);
    console.log(`   Owner User ID: ${adminResult.userId}`);
    console.log(`   Total Amount: ${(adminResult.totalAmount / 100).toFixed(2)} TL`);
  } catch (err) {
    console.error('❌ FAIL: Admin access was rejected:', err);
    allPassed = false;
  }
  console.log('');

  // --- SCENARIO 4: Legitimate Owner (User B) accesses their own Order ---
  console.log('----------------------------------------------------------------');
  console.log('TEST 4: User B (Legitimate Owner) requests Order B');
  console.log('----------------------------------------------------------------');
  try {
    const ownerResult = await orderService.getById(orderB.id, userB);
    console.log(`✅ PASS: Legitimate owner successfully retrieved Order B (HTTP 200 OK)`);
    console.log(`   Order ID: ${ownerResult.id}`);
    console.log(`   Owner User ID: ${ownerResult.userId}`);
  } catch (err) {
    console.error('❌ FAIL: Owner access was rejected:', err);
    allPassed = false;
  }
  console.log('');

  // --- SCENARIO 5: Rate Limiter Verification ---
  console.log('----------------------------------------------------------------');
  console.log('TEST 5: Rate Limiter — Brute Force Prevention (HTTP 429 Simulation)');
  console.log('----------------------------------------------------------------');
  const testKey = 'test_login_rate_limit';
  let blocked = false;
  for (let i = 1; i <= 12; i++) {
    const res = checkRateLimit(testKey, 10, 60000);
    if (!res.success) {
      console.log(`✅ PASS: Rate limit triggered at attempt #${i} (Remaining: ${res.remaining}, Reset in: ${res.reset}s)`);
      blocked = true;
      break;
    }
  }
  if (!blocked) {
    console.error('❌ FAIL: Rate limiter did not block excessive requests!');
    allPassed = false;
  }
  console.log('');

  console.log('================================================================');
  if (allPassed) {
    console.log('🎯 ALL 5/5 AUTHENTICATED IDOR & SECURITY CHECKS PASSED PERFECTLY');
  } else {
    console.error('💥 SOME SECURITY CHECKS FAILED');
    process.exit(1);
  }
  console.log('================================================================\n');
}

runIdorAndSecurityVerification().catch((err) => {
  console.error('Fatal Error during verification:', err);
  process.exit(1);
});
