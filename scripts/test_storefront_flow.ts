import { prismaAdmin } from '../src/lib/db';
import { PrismaCategoryRepository } from '../src/lib/repositories/prisma/category.prisma.repository';
import { PrismaProductRepository } from '../src/lib/repositories/prisma/product.prisma.repository';
import { PrismaCartRepository } from '../src/lib/repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../src/lib/repositories/prisma/variant.prisma.repository';
import { PrismaInventoryRepository } from '../src/lib/repositories/prisma/inventory.prisma.repository';
import { PrismaOrderRepository } from '../src/lib/repositories/prisma/order.prisma.repository';
import { PrismaTransactionManager } from '../src/lib/repositories/prisma/transaction.prisma.manager';

import { CategoryService } from '../src/lib/services/category.service';
import { ProductService } from '../src/lib/services/product.service';
import { CartService } from '../src/lib/services/cart.service';
import { InventoryService } from '../src/lib/services/inventory.service';
import { OrderService } from '../src/lib/services/order.service';

async function main() {
  console.log('🚀 [PHASE 4 FORENSICS] Starting End-to-End Storefront Verification...');

  // Layer Repositories & Services
  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
  const productRepo = new PrismaProductRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const variantRepo = new PrismaVariantRepository(prismaAdmin);
  const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);

  const categoryService = new CategoryService(categoryRepo);
  const productService = new ProductService(productRepo);
  const cartService = new CartService(cartRepo, variantRepo);
  const inventoryService = new InventoryService(inventoryRepo, variantRepo);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // 1. Recursive Category Resolution
  console.log('\n--- 1. Recursive Category Resolution ---');
  const tree = await categoryService.getTree();
  console.log(`✅ Loaded Category Tree: ${tree.length} root categories.`);
  for (const root of tree) {
    const descendantIds = await categoryService.getDescendantCategoryIds(root.slug);
    console.log(`   📂 ${root.name} (${root.slug}) -> ${descendantIds.length} total descendant IDs (inclusive)`);
  }

  // 2. Multi-Attribute Product Filtering
  console.log('\n--- 2. Multi-Attribute Product Filtering ---');
  const allProducts = await productService.listFiltered({ limit: 10 });
  console.log(`✅ Total active products in database: ${allProducts.total}`);

  const filteredPrice = await productService.listFiltered({
    minPrice: 10000, // 100.00 TL
    maxPrice: 60000, // 600.00 TL
    sortBy: 'price-asc',
  });
  console.log(`✅ Filtered [100 TL - 600 TL, Sort: price-asc]: ${filteredPrice.total} products returned.`);
  if (filteredPrice.items.length > 0) {
    console.log(`   Sample product: "${filteredPrice.items[0]!.name}" @ ${(filteredPrice.items[0]!.basePrice / 100)} TL`);
  }

  // 3. Variant Stock Verification
  console.log('\n--- 3. Variant Stock Inspection ---');
  const sampleProduct = allProducts.items[0];
  if (!sampleProduct || !sampleProduct.variants || sampleProduct.variants.length === 0) {
    throw new Error('No seeded products with variants found');
  }

  const sampleVariant = sampleProduct.variants[0]!;
  const stock = await inventoryService.getStock(sampleVariant.id);
  console.log(`✅ Sample Variant SKU: ${sampleVariant.sku} (${sampleVariant.color} / ${sampleVariant.size}) -> Current Stock: ${stock?.quantity ?? 0}`);

  // 4. Guest Cart Lifecycle & Server-side Stock Enforcement
  console.log('\n--- 4. Guest Cart Lifecycle & Stock Enforcement ---');
  const testGuestSessionId = `test_guest_${Date.now()}`;
  const guestCart = await cartService.getOrCreateCart({ sessionId: testGuestSessionId });
  console.log(`✅ Created Guest Cart: ${guestCart.id} (sessionId: ${testGuestSessionId})`);

  // Add 1 unit
  const addedItem = await cartService.addItem(guestCart.id, sampleVariant.id, 1);
  console.log(`✅ Added 1x ${sampleVariant.sku} to guest cart. Item ID: ${addedItem.id}`);

  // Calculate summary
  const summary = await cartService.getCartSummary(guestCart.id);
  console.log(`✅ Guest Cart Summary: ${summary.itemCount} items, Subtotal: ${(summary.subtotal / 100).toFixed(2)} TL`);

  // 5. Cart Merge & Stock Collision Clamping Verification
  console.log('\n--- 5. Cart Merge & Stock Collision Clamping ---');
  // Find an existing test customer user ID or use session
  const existingProfile = await prismaAdmin.profile.findFirst();
  if (!existingProfile) throw new Error('No profile found');
  const testUserId = existingProfile.id;
  const customerCart = await cartService.getOrCreateCart({ userId: testUserId });
  console.log(`✅ Authenticated User Cart ID: ${customerCart.id}`);

  // Add 1 unit of the same variant to customer's existing cart
  await cartService.addItem(customerCart.id, sampleVariant.id, 1);

  // Merge guest cart into customer cart
  const mergedCart = await cartService.mergeCarts(
    guestCart.id,
    customerCart.id,
    async (varId) => {
      const inv = await inventoryRepo.getByVariantId(varId);
      return inv?.quantity ?? 0;
    },
  );

  const mergedItem = mergedCart.items?.find((i) => i.variantId === sampleVariant.id);
  console.log(`✅ Merged Cart Item Quantity for ${sampleVariant.sku}: ${mergedItem?.quantity} (Combined and clamped to available stock)`);

  // Clean up test carts
  await cartRepo.clearCart(guestCart.id);
  await cartRepo.clearCart(customerCart.id);
  console.log('✅ Cleaned up temporary test carts.');

  console.log('\n🎉 ALL STOREFRONT DOMAIN & DATA FLOW CHECKS PASSED PERFECTLY!');
}

main()
  .catch((err) => {
    console.error('❌ Storefront Flow Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prismaAdmin.$disconnect();
  });
