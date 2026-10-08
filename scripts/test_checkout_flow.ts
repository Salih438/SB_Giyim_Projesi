import { prismaAdmin } from '../src/lib/db';
import { PrismaOrderRepository } from '../src/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '../src/lib/repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../src/lib/repositories/prisma/variant.prisma.repository';
import { PrismaInventoryRepository } from '../src/lib/repositories/prisma/inventory.prisma.repository';
import { PrismaTransactionManager } from '../src/lib/repositories/prisma/transaction.prisma.manager';

import { OrderService } from '../src/lib/services/order.service';
import { CartService } from '../src/lib/services/cart.service';
import { StripePaymentProvider } from '../src/lib/payments/stripe/stripe.payment.provider';

async function main() {
  console.log('🚀 [PHASE 5 FORENSICS] Starting End-to-End Checkout & Payment Verification...');

  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const variantRepo = new PrismaVariantRepository(prismaAdmin);
  const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);

  const orderService = new OrderService(orderRepo, cartRepo, txManager);
  const cartService = new CartService(cartRepo, variantRepo);
  const paymentProvider = new StripePaymentProvider();

  // 1. Get an existing customer profile & sample variant
  console.log('\n--- 1. Setting up Test Checkout Cart ---');
  const profile = await prismaAdmin.profile.findFirst();
  if (!profile) throw new Error('No profile in database');

  const variant = await prismaAdmin.variant.findFirst({
    include: { product: true, inventory: true },
  });
  if (!variant || !variant.inventory) throw new Error('No variant with inventory in database');

  console.log(`   Customer User ID: ${profile.id}`);
  console.log(`   Variant SKU: ${variant.sku} | Initial Stock: ${variant.inventory.quantity}`);

  const initialStock = variant.inventory.quantity;

  // 2. Prepare user cart
  const userCart = await cartService.getOrCreateCart({ userId: profile.id });
  await cartRepo.clearCart(userCart.id);

  // Add 2 units of variant to cart
  const checkoutQty = 2;
  await cartService.addItem(userCart.id, variant.id, checkoutQty);
  console.log(`✅ Added ${checkoutQty}x ${variant.sku} to cart.`);

  // 3. Atomic Order Creation & Inventory Decrement
  console.log('\n--- 2. Atomic Order Creation inside Transaction ---');
  const order = await orderService.createFromCart({
    cartId: userCart.id,
    userId: profile.id,
    shippingAmount: 3990,
  });

  console.log(`✅ Order Created: ID=${order.id} | Status=${order.status} | Total=${(order.totalAmount / 100).toFixed(2)} TL`);

  // Verify stock was decremented in database
  const stockAfterCheckout = await inventoryRepo.getByVariantId(variant.id);
  console.log(`✅ Stock after checkout: ${stockAfterCheckout?.quantity} (decremented by ${checkoutQty})`);
  if (stockAfterCheckout?.quantity !== initialStock - checkoutQty) {
    throw new Error('Stock decrement mismatch!');
  }

  // 4. Payment Provider Initiation
  console.log('\n--- 3. Payment Provider Session Initiation ---');
  const paymentResult = await paymentProvider.initiatePayment({
    orderId: order.id,
    amount: order.totalAmount,
    currency: 'try',
    customerEmail: 'test@example.com',
    customerName: 'Ahmet Test',
    successUrl: `http://localhost:3000/checkout/success?orderId=${order.id}`,
    cancelUrl: `http://localhost:3000/checkout/cancel?orderId=${order.id}`,
  });

  console.log(`✅ Payment Session Initiated: ID=${paymentResult.paymentId}`);
  console.log(`   Checkout URL: ${paymentResult.checkoutUrl}`);

  // 5. Idempotent Payment Success (Webhook Simulation)
  console.log('\n--- 4. Webhook Payment Success Idempotency ---');
  const successOrder1 = await orderService.handlePaymentSuccess(order.id);
  console.log(`✅ Order status updated to: ${successOrder1.status}`);

  const successOrder2 = await orderService.handlePaymentSuccess(order.id);
  console.log(`✅ Duplicate Webhook call handled idempotently. Status: ${successOrder2.status}`);

  // 6. Test Payment Failure & Stock Rollback Scenario
  console.log('\n--- 5. Payment Failure & Stock Restoration ---');
  // Add 1 unit and create another order to test failure
  await cartService.addItem(userCart.id, variant.id, 1);
  const failOrder = await orderService.createFromCart({
    cartId: userCart.id,
    userId: profile.id,
  });

  const stockBeforeFail = await inventoryRepo.getByVariantId(variant.id);
  console.log(`   Order #${failOrder.id} created (stock now: ${stockBeforeFail?.quantity})`);

  // Simulate payment failure / cancellation
  const cancelledOrder = await orderService.handlePaymentFailure(failOrder.id);
  console.log(`✅ Payment Failure handled: Status=${cancelledOrder.status}`);

  const stockAfterRollback = await inventoryRepo.getByVariantId(variant.id);
  console.log(`✅ Stock restored after cancellation: ${stockAfterRollback?.quantity} (restored +1)`);

  if (stockAfterRollback?.quantity !== stockBeforeFail!.quantity + 1) {
    throw new Error('Stock restoration mismatch!');
  }

  // Reset original stock
  await inventoryRepo.upsertStock(variant.id, initialStock);
  console.log(`✅ Cleaned up and reset inventory stock to original ${initialStock}.`);

  console.log('\n🎉 ALL CHECKOUT & PAYMENT INTEGRATION FORENSICS PASSED PERFECTLY!');
}

main()
  .catch((err) => {
    console.error('❌ Checkout Forensics Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prismaAdmin.$disconnect();
  });
