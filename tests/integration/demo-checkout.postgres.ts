import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import { DemoCheckoutService } from '../../src/lib/services/payment/demo-checkout.service';
import { SimulatedPaymentProvider } from '../../src/lib/services/payment/SimulatedPaymentProvider';
import { PrismaTransactionManager } from '../../src/lib/repositories/prisma/transaction.prisma.manager';
import { PrismaRateLimitRepository } from '../../src/lib/repositories/prisma/rate-limit.prisma.repository';
import type { DemoOutcome } from '../../src/lib/services/payment/demo-payment-result';
import type { StartDemoCheckoutInput } from '../../src/lib/validations/order.validation';
import {
  CartNotFoundError, CheckoutInProgressError, InsufficientStockError,
  InvalidOrderStatusTransitionError, UnauthorizedOrderAccessError, ValidationError, VariantNotFoundError,
} from '../../src/lib/errors';

const UNIT_PRICE = 24_000;
const COUPON_DISCOUNT = 2_000;
const EXPRESS_AMOUNT = 5_990;
const BASE_STOCK = 4;
const ADDRESS = {
  fullName: 'Sentetik Alıcı', addressLine: 'Yerel test adresi', city: 'İstanbul',
  district: 'Kadıköy', postalCode: '34000', phone: '0000000000',
};

function readLocalUrl(name: string, port: string, protocols: string[]): URL {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for the isolated database tests.`);
  if (!URL.canParse(value)) throw new Error(`${name} is not a valid URL.`);
  const url = new URL(value);
  if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== port || !protocols.includes(url.protocol)) {
    throw new Error(`${name} must use the local test service on port ${port}.`);
  }
  return url;
}

function verifyTargets() {
  const appUrl = readLocalUrl('DATABASE_URL', '54322', ['postgresql:', 'postgres:']);
  const migrationUrl = readLocalUrl('DIRECT_URL', '54322', ['postgresql:', 'postgres:']);
  const authUrl = readLocalUrl('NEXT_PUBLIC_SUPABASE_URL', '54321', ['http:']);
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!anonKey || !adminKey) throw new Error('Local Supabase Auth keys are required.');
  console.info(`Local targets verified: Prisma ${appUrl.host}, direct ${migrationUrl.host}, Auth ${authUrl.host}`);
  return { migrationUrl, authUrl, anonKey, adminKey };
}

test('shares atomic production rate limits across connections using the restricted runtime role', async (t) => {
  const local = await connectLocalServices(t);
  const other = new PrismaClient();
  t.after(() => other.$disconnect());
  const key = `release-test-${randomUUID()}`;
  const repositories = [new PrismaRateLimitRepository(local.database), new PrismaRateLimitRepository(other)];
  try {
    const result = await Promise.all(Array.from({ length: 16 }, (_, index) =>
      repositories[index % 2]!.consume(key, 5, 60_000)));
    assert.equal(result.filter(({ count }) => count <= 5).length, 5);
    assert.equal((await local.database.rateLimitBucket.findUniqueOrThrow({ where: { key } })).count, 6);
    await local.database.rateLimitBucket.update({ where: { key }, data: { expiresAt: new Date(0) } });
    assert.deepEqual(await repositories[1]!.consume(key, 5, 60_000), { count: 1, reset: 60 });
  } finally {
    await local.database.rateLimitBucket.deleteMany({ where: { key } });
  }
});

const authOptions = { auth: { autoRefreshToken: false, persistSession: false } };
type LocalServices = Awaited<ReturnType<typeof connectLocalServices>>;

async function connectLocalServices(t: TestContext) {
  const { migrationUrl, authUrl, anonKey, adminKey } = verifyTargets();
  const database = new PrismaClient();
  const fixtureDatabase = new PrismaClient({ datasourceUrl: migrationUrl.href });
  t.after(() => Promise.all([database.$disconnect(), fixtureDatabase.$disconnect()]).then(() => undefined));
  const [role] = await database.$queryRaw<{ isRuntime: boolean; bypassRls: boolean; superuser: boolean }[]>`
    SELECT pg_has_role(current_user, 'sb_giyim_runtime', 'MEMBER') AS "isRuntime",
      rolbypassrls AS "bypassRls", rolsuper AS superuser
    FROM pg_roles WHERE rolname = current_user
  `;
  assert.deepEqual(role, { isRuntime: true, bypassRls: false, superuser: false });
  const health = await fetch(new URL('/auth/v1/health', authUrl), { headers: { apikey: anonKey } });
  assert.equal(health.ok, true, `Local Auth health returned ${health.status}`);
  return {
    database, fixtureDatabase,
    authAdmin: createClient(authUrl.href, adminKey, authOptions),
    createAuthClient: () => createClient(authUrl.href, anonKey, authOptions),
  };
}

async function createFixture(t: TestContext, local: LocalServices, stock = BASE_STOCK) {
  const { database, authAdmin } = local;
  const run = randomUUID();
  const categoryId = `test-category-${run}`;
  const productId = `test-product-${run}`;
  const variantId = `test-variant-${run}`;
  const couponId = `test-coupon-${run}`;
  const couponCode = `TEST-${run}`;
  const users: string[] = [];
  t.after(async () => {
    await database.$transaction([
      database.order.deleteMany({ where: { userId: { in: users } } }),
      database.cart.deleteMany({ where: { userId: { in: users } } }),
      database.coupon.deleteMany({ where: { id: couponId } }),
      database.product.deleteMany({ where: { id: productId } }),
      database.category.deleteMany({ where: { id: categoryId } }),
    ]);
    for (const userId of users) {
      const result = await authAdmin.auth.admin.deleteUser(userId);
      assert.equal(result.error?.code, undefined, 'Could not remove local Auth fixture');
    }
  });

  await database.category.create({ data: { id: categoryId, name: 'Checkout fixture', slug: categoryId } });
  await database.product.create({ data: {
    id: productId, categoryId, name: 'Checkout fixture', basePrice: UNIT_PRICE,
    variants: { create: { id: variantId, sku: variantId, size: 'M', color: 'Test', inventory: { create: { quantity: stock } } } },
  } });
  await database.coupon.create({ data: {
    id: couponId, code: couponCode, discountType: 'FIXED_AMOUNT', discountValue: COUPON_DISCOUNT, usageLimit: 1,
  } });

  const createCustomer = async () => {
    const email = `sb-demo-${randomUUID()}@example.com`;
    const password = `Fixture-${randomUUID()}`;
    const { data, error } = await authAdmin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw new Error(`Could not create local Auth fixture: ${error?.code ?? 'missing user'}`);
    const userId = data.user.id;
    users.push(userId);
    const cart = await database.cart.create({ data: { userId, items: { create: { variantId, quantity: 1 } } } });
    return { userId, cart, email, password };
  };
  const customer = await createCustomer();
  const checkoutInput = (account = customer): StartDemoCheckoutInput => ({
    userId: account.userId, cartId: account.cart.id, checkoutKey: randomUUID(),
    deliveryMethod: 'express', shippingAddress: ADDRESS, acceptAgreements: true, couponCode,
  });
  const now = { time: Date.now() };
  const manager = new PrismaTransactionManager(database);
  const provider = new SimulatedPaymentProvider();
  const service = new DemoCheckoutService(manager, provider, () => new Date(now.time));
  return { customer, createCustomer, checkoutInput, service, manager, provider, now, variantId, couponId };
}

type Fixture = Awaited<ReturnType<typeof createFixture>>;

async function snapshot(database: PrismaClient, fixture: Fixture, orderId: string, cartId = fixture.customer.cart.id) {
  const [order, inventory, coupon, usage, cart] = await Promise.all([
    database.order.findUniqueOrThrow({ where: { id: orderId }, include: { payment: true, items: true } }),
    database.inventory.findUniqueOrThrow({ where: { variantId: fixture.variantId } }),
    database.coupon.findUniqueOrThrow({ where: { id: fixture.couponId } }),
    database.couponUsage.findMany({ where: { couponId: fixture.couponId }, select: { orderId: true } }),
    database.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId: fixture.variantId } } }),
  ]);
  return { order, stock: inventory.quantity, couponUses: coupon.usedCount, usage, cartQuantity: cart?.quantity ?? 0 };
}

function pay(fixture: Fixture, orderId: string, outcome: DemoOutcome) {
  return fixture.service.applyOutcome({ orderId, outcome, userId: fixture.customer.userId });
}

test('demo checkout against isolated local Supabase and PostgreSQL', async (t) => {
  const local = await connectLocalServices(t);
  const { database } = local;

  await t.test('deduplicates concurrent same-key checkout and freezes consent, price and shipping', async (t) => {
    const fixture = await createFixture(t, local);
    const input = fixture.checkoutInput();
    const ids = await Promise.all([fixture.service.start(input), fixture.service.start(input)]);
    assert.equal(ids[0], ids[1]);
    await assert.rejects(fixture.service.start({ ...input, checkoutKey: randomUUID() }), CheckoutInProgressError);
    assert.equal(await database.order.count({ where: { checkoutCartId: input.cartId } }), 1);
    const saved = await snapshot(database, fixture, ids[0]);
    assert.equal(saved.order.status, 'PENDING');
    assert.equal(saved.order.checkoutKey, input.checkoutKey);
    assert.equal(saved.order.checkoutConsentVersion, 'demo-v1');
    assert.ok(saved.order.checkoutAcceptedAt);
    assert.equal(saved.order.shippingAmount, EXPRESS_AMOUNT);
    assert.equal(saved.order.totalAmount, UNIT_PRICE - COUPON_DISCOUNT + EXPRESS_AMOUNT);
    assert.equal(saved.order.items[0]?.unitPrice, UNIT_PRICE);
    assert.equal(saved.order.payment?.amount, saved.order.totalAmount);
    assert.equal(saved.order.payment?.provider, 'simulated');
    assert.equal(saved.stock, BASE_STOCK - 1);
    assert.equal(saved.couponUses, 1);
    assert.deepEqual(saved.usage, [{ orderId: saved.order.id }]);
    assert.equal(saved.cartQuantity, 1);
  });

  await t.test('allows only one customer to reserve the last unit', async (t) => {
    const fixture = await createFixture(t, local, 1);
    const other = await fixture.createCustomer();
    const results = await Promise.allSettled([
      fixture.service.start(fixture.checkoutInput()), fixture.service.start(fixture.checkoutInput(other)),
    ]);
    const winner = results.find((result) => result.status === 'fulfilled');
    const loser = results.find((result) => result.status === 'rejected');
    assert.ok(winner);
    assert.ok(loser?.reason instanceof InsufficientStockError);
    const saved = await snapshot(database, fixture, winner.value);
    assert.equal(saved.stock, 0);
    assert.equal(saved.couponUses, 1);
    assert.equal(await database.order.count({ where: { userId: { in: [fixture.customer.userId, other.userId] } } }), 1);
    assert.equal(await database.cartItem.count({ where: { variantId: fixture.variantId } }), 2);
  });

  await t.test('allows only one of two different checkout keys to reserve the same cart', async (t) => {
    const fixture = await createFixture(t, local);
    const results = await Promise.allSettled([
      fixture.service.start(fixture.checkoutInput()), fixture.service.start(fixture.checkoutInput()),
    ]);
    const winner = results.find((result) => result.status === 'fulfilled');
    const loser = results.find((result) => result.status === 'rejected');
    assert.ok(winner);
    assert.ok(loser?.reason instanceof CheckoutInProgressError);
    const saved = await snapshot(database, fixture, winner.value);
    assert.equal(await database.order.count({ where: { checkoutCartId: fixture.customer.cart.id } }), 1);
    assert.equal(saved.stock, BASE_STOCK - 1);
    assert.equal(saved.couponUses, 1);
  });

  await t.test('releases a declined payment only once and allows retry on the same cart', async (t) => {
    const fixture = await createFixture(t, local);
    const input = fixture.checkoutInput();
    const orderId = await fixture.service.start(input);
    for (const result of await Promise.all([pay(fixture, orderId, 'declined'), pay(fixture, orderId, 'declined')])) {
      assert.equal(result?.failureReason, 'DECLINED');
    }
    assert.equal((await pay(fixture, orderId, 'success'))?.paymentStatus, 'FAILED');
    const cancelled = await snapshot(database, fixture, orderId);
    assert.equal(cancelled.order.status, 'CANCELLED');
    assert.equal(cancelled.stock, BASE_STOCK);
    assert.equal(cancelled.couponUses, 0);
    assert.deepEqual(cancelled.usage, []);
    assert.equal(cancelled.cartQuantity, 1);
    assert.equal(await fixture.service.start(input), orderId);
    const retry = await fixture.service.start(fixture.checkoutInput());
    assert.notEqual(retry, orderId);
    await pay(fixture, retry, 'insufficient_funds');
    assert.equal((await snapshot(database, fixture, retry)).order.payment?.failureReason, 'INSUFFICIENT_FUNDS');
  });

  await t.test('serializes the expiry job against late payment and preserves retry data', async (t) => {
    const fixture = await createFixture(t, local);
    const orderId = await fixture.service.start(fixture.checkoutInput());
    assert.equal((await pay(fixture, orderId, 'abandoned'))?.scenario, 'ABANDONED');
    assert.equal((await pay(fixture, orderId, 'success'))?.paymentStatus, 'PENDING');
    const pending = await snapshot(database, fixture, orderId);
    fixture.now.time = pending.order.payment!.expiresAt!.getTime();
    assert.ok((await fixture.service.findExpired()).includes(orderId));
    const [late] = await Promise.all([pay(fixture, orderId, 'success'), fixture.service.expire(orderId)]);
    assert.equal(late?.paymentStatus, 'EXPIRED');
    assert.equal(await fixture.service.expire(orderId), false);
    const expired = await snapshot(database, fixture, orderId);
    assert.equal(expired.order.status, 'CANCELLED');
    assert.equal(expired.order.payment?.status, 'EXPIRED');
    assert.equal(expired.stock, BASE_STOCK);
    assert.equal(expired.couponUses, 0);
    assert.deepEqual(expired.usage, []);
    assert.equal(expired.cartQuantity, 1);
    assert.notEqual(await fixture.service.start(fixture.checkoutInput()), orderId);
  });

  await t.test('serializes repeated success and refund while retaining the paid coupon and later cart additions', async (t) => {
    const fixture = await createFixture(t, local);
    const admin = await fixture.createCustomer();
    await local.fixtureDatabase.profile.update({ where: { id: admin.userId }, data: { role: 'ADMIN' } });
    const authClient = local.createAuthClient();
    const signed = await authClient.auth.signInWithPassword({ email: admin.email, password: admin.password });
    assert.equal(signed.error?.code, undefined);
    const profile = await authClient.from('profiles').select('role').eq('id', admin.userId).single();
    assert.equal(profile.data?.role, 'ADMIN');
    const orderId = await fixture.service.start(fixture.checkoutInput());
    await database.cartItem.updateMany({ where: { cartId: fixture.customer.cart.id }, data: { quantity: { increment: 1 } } });
    const paid = await Promise.all([pay(fixture, orderId, 'success'), pay(fixture, orderId, 'success')]);
    assert.ok(paid.every((result) => result?.paymentStatus === 'SUCCEEDED'));
    const afterPayment = await snapshot(database, fixture, orderId);
    fixture.now.time = afterPayment.order.payment!.expiresAt!.getTime();
    assert.equal(afterPayment.cartQuantity, 1);
    assert.equal(await fixture.service.expire(orderId), false);
    await assert.rejects(fixture.service.cancelPending(orderId, 'ADMIN'), InvalidOrderStatusTransitionError);
    await assert.rejects(fixture.service.refund(orderId, 'CUSTOMER'), UnauthorizedOrderAccessError);
    let refundCalls = 0;
    const refundService = new DemoCheckoutService(fixture.manager, {
      createPaymentIntent: fixture.provider.createPaymentIntent.bind(fixture.provider),
      refund: async (reference, amount) => {
        refundCalls++;
        return fixture.provider.refund(reference, amount);
      },
    });
    const adminRole = profile.data.role;
    const refunded = await Promise.all([refundService.refund(orderId, adminRole), refundService.refund(orderId, adminRole)]);
    assert.ok(refunded.every((order) => order.status === 'REFUNDED'));
    assert.equal(refundCalls, 1);
    const saved = await snapshot(database, fixture, orderId);
    assert.equal(saved.order.payment?.status, 'REFUNDED');
    assert.equal(saved.order.payment?.refundedAmount, saved.order.totalAmount);
    assert.ok(saved.order.payment?.refundId?.startsWith('sim_refund_'));
    assert.equal(saved.stock, BASE_STOCK);
    assert.equal(saved.couponUses, 1);
    assert.deepEqual(saved.usage, [{ orderId }]);
    assert.equal(saved.cartQuantity, 1);
  });

  await t.test('never converts admin cancellation racing a payment into a refund', async (t) => {
    const fixture = await createFixture(t, local);
    const orderId = await fixture.service.start(fixture.checkoutInput());
    const [payment, cancellation] = await Promise.allSettled([
      pay(fixture, orderId, 'success'), fixture.service.cancelPending(orderId, 'ADMIN'),
    ]);
    assert.equal(payment.status, 'fulfilled');
    const saved = await snapshot(database, fixture, orderId);
    assert.equal(saved.order.payment?.refundId, null);
    if (cancellation.status === 'fulfilled') {
      assert.equal(saved.order.status, 'CANCELLED');
      assert.equal(saved.order.payment?.status, 'FAILED');
      assert.equal(saved.stock, BASE_STOCK);
      assert.equal(saved.couponUses, 0);
      assert.equal(saved.cartQuantity, 1);
    } else {
      assert.ok(cancellation.reason instanceof InvalidOrderStatusTransitionError);
      assert.equal(saved.order.status, 'PROCESSING');
      assert.equal(saved.order.payment?.status, 'SUCCEEDED');
      assert.equal(saved.stock, BASE_STOCK - 1);
      assert.equal(saved.couponUses, 1);
      assert.equal(saved.cartQuantity, 0);
    }
  });

  const challengeCases = [
    ['challenge_approved', 'SUCCEEDED', 'PROCESSING', null],
    ['challenge_rejected', 'FAILED', 'CANCELLED', 'CHALLENGE_REJECTED'],
    ['challenge_timeout', 'EXPIRED', 'CANCELLED', 'CHALLENGE_TIMEOUT'],
  ] as const;
  for (const [choice, paymentStatus, orderStatus, reason] of challengeCases) {
    await t.test(`persists ${choice} and prevents bypassing 3D Secure`, async (t) => {
      const fixture = await createFixture(t, local);
      const orderId = await fixture.service.start(fixture.checkoutInput());
      assert.equal((await pay(fixture, orderId, 'challenge_approved'))?.paymentStatus, 'PENDING');
      assert.equal((await pay(fixture, orderId, 'three_d_secure'))?.paymentStatus, 'REQUIRES_ACTION');
      assert.equal((await pay(fixture, orderId, 'success'))?.paymentStatus, 'REQUIRES_ACTION');
      assert.equal((await pay(fixture, orderId, choice))?.paymentStatus, paymentStatus);
      const saved = await snapshot(database, fixture, orderId);
      assert.equal(saved.order.status, orderStatus);
      assert.equal(saved.order.payment?.demoScenario, 'THREE_D_SECURE');
      assert.equal(saved.order.payment?.failureReason, reason);
      assert.equal(saved.stock, paymentStatus === 'SUCCEEDED' ? BASE_STOCK - 1 : BASE_STOCK);
      assert.equal(saved.cartQuantity, paymentStatus === 'SUCCEEDED' ? 0 : 1);
      assert.equal(saved.couponUses, paymentStatus === 'SUCCEEDED' ? 1 : 0);
    });
  }

  await t.test('rolls back the order, inventory and coupon if the payment cannot be opened', async (t) => {
    const fixture = await createFixture(t, local);
    const input = fixture.checkoutInput();
    const broken = new DemoCheckoutService(fixture.manager, {
      createPaymentIntent: async () => { throw new Error('fixture payment creation failed'); },
      refund: fixture.provider.refund.bind(fixture.provider),
    });
    await assert.rejects(broken.start(input), /fixture payment creation failed/);
    assert.equal(await database.order.count({ where: { userId: input.userId } }), 0);
    assert.equal(await database.couponUsage.count({ where: { couponId: fixture.couponId } }), 0);
    assert.equal((await database.coupon.findUniqueOrThrow({ where: { id: fixture.couponId } })).usedCount, 0);
    assert.equal((await database.inventory.findUniqueOrThrow({ where: { variantId: fixture.variantId } })).quantity, BASE_STOCK);
    assert.equal(await database.cartItem.count({ where: { cartId: input.cartId } }), 1);
    assert.ok(await fixture.service.start(input));
  });

  await t.test('rejects an archived cart variant without touching stock, coupon or the cart line', async (t) => {
    const fixture = await createFixture(t, local);
    const input = fixture.checkoutInput();
    await database.variant.update({ where: { id: fixture.variantId }, data: { deletedAt: new Date() } });
    await assert.rejects(fixture.service.start(input), VariantNotFoundError);
    assert.equal(await database.order.count({ where: { userId: input.userId } }), 0);
    assert.equal((await database.inventory.findUniqueOrThrow({ where: { variantId: fixture.variantId } })).quantity, BASE_STOCK);
    assert.equal((await database.coupon.findUniqueOrThrow({ where: { id: fixture.couponId } })).usedCount, 0);
    assert.equal(await database.cartItem.count({ where: { cartId: input.cartId } }), 1);
  });

  await t.test('validates explicit approval, checkout key and ownership using real Auth-created profiles', async (t) => {
    const fixture = await createFixture(t, local);
    const other = await fixture.createCustomer();
    const authClient = local.createAuthClient();
    const { data, error } = await authClient.auth.signInWithPassword({
      email: other.email, password: other.password,
    });
    assert.equal(error?.code, undefined);
    assert.equal(data.user?.id, other.userId);
    const profiles = await authClient.from('profiles').select('id,role');
    assert.equal(profiles.error?.code, undefined);
    assert.deepEqual(profiles.data, [{ id: other.userId, role: 'CUSTOMER' }]);
    const input = fixture.checkoutInput();
    const missingApproval = { ...input, acceptAgreements: false } as unknown as StartDemoCheckoutInput;
    await assert.rejects(fixture.service.start(missingApproval), ValidationError);
    await assert.rejects(fixture.service.start({ ...input, checkoutKey: 'invalid' }), ValidationError);
    await assert.rejects(fixture.service.start({ ...input, userId: other.userId }), CartNotFoundError);
    assert.equal(await database.order.count({ where: { checkoutCartId: input.cartId } }), 0);
    const orderId = await fixture.service.start(input);
    assert.equal(await fixture.service.applyOutcome({ orderId, userId: other.userId, outcome: 'success' }), null);
    assert.equal((await snapshot(database, fixture, orderId)).order.status, 'PENDING');
  });
});
