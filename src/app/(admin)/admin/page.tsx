import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { PrismaInventoryRepository } from '@/lib/repositories/prisma/inventory.prisma.repository';
import { PrismaVariantRepository } from '@/lib/repositories/prisma/variant.prisma.repository';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { InventoryService } from '@/lib/services/inventory.service';
import { OrderService } from '@/lib/services/order.service';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  await requireAdminUser();

  // Instantiate services with repositories
  const productRepo = new PrismaProductRepository(prisma);
  const categoryRepo = new PrismaCategoryRepository(prisma);
  const variantRepo = new PrismaVariantRepository(prisma);
  const inventoryRepo = new PrismaInventoryRepository(prisma);
  const orderRepo = new PrismaOrderRepository(prisma);
  const cartRepo = new PrismaCartRepository(prisma);
  const txManager = new PrismaTransactionManager(prisma);

  const productService = new ProductService(productRepo);
  const categoryService = new CategoryService(categoryRepo);
  const inventoryService = new InventoryService(inventoryRepo, variantRepo);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // Fetch metrics in parallel
  const [productsData, categories, inventoryItems, lowStockItems, orders] = await Promise.all([
    productService.listFiltered({ limit: 100 }),
    categoryService.getTree(),
    inventoryService.listAll(),
    inventoryService.listLowStock(),
    orderService.listAll(),
  ]);

  const totalStockQuantity = inventoryItems.reduce((sum, item) => sum + item.quantity, 0);
  const pendingOrders = orders.filter((o) => o.status === 'PENDING');
  const totalRevenueKurus = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const formattedRevenue = (totalRevenueKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Yönetim Özeti</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Mağazanızın ürün, stok, kategori ve sipariş durumuna genel bakış.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Toplam Ürün</span>
            <span className="text-base">👕</span>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-zinc-100">{productsData.total}</span>
            <span className="text-xs text-zinc-500 ml-2 font-mono">
              ({productsData.items.reduce((s, p) => s + (p.variants?.length ?? 0), 0)} Varyant)
            </span>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Toplam Envanter Adedi</span>
            <span className="text-base">📦</span>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-zinc-100">{totalStockQuantity}</span>
            <span className="text-xs text-zinc-500 ml-2">parça</span>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Kritik Stok Uyarısı</span>
            <span className="text-base">⚠️</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold ${
                lowStockItems.length > 0 ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {lowStockItems.length}
            </span>
            <span className="text-xs text-zinc-500">kritik ürün</span>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Bekleyen Siparişler</span>
            <span className="text-base">🛍️</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-400">{pendingOrders.length}</span>
            <span className="text-xs text-zinc-500">/ {orders.length} toplam</span>
          </div>
        </div>
      </div>

      {/* Quick Actions & Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Quick Actions & Status */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3">
            Hızlı İşlemler
          </h2>

          <div className="space-y-2">
            <Link
              href="/admin/products/new"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-lg text-xs font-medium text-zinc-200 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span>➕</span>
                <span>Yeni Ürün ve Varyant Ekle</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>

            <Link
              href="/admin/categories"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-lg text-xs font-medium text-zinc-200 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span>📁</span>
                <span>Kategori Ağacını Yönet ({categories.length})</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>

            <Link
              href="/admin/inventory"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-lg text-xs font-medium text-zinc-200 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span>📦</span>
                <span>Stok Seviyelerini İncele</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>

            <Link
              href="/admin/orders"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-lg text-xs font-medium text-zinc-200 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span>🛍️</span>
                <span>Siparişleri Yönet ({orders.length})</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>
          </div>

          <div className="pt-4 border-t border-zinc-800">
            <div className="text-xs text-zinc-500">Kümülatif Sipariş Hacmi</div>
            <div className="text-xl font-bold font-mono text-zinc-100 mt-1">
              {formattedRevenue}
            </div>
          </div>
        </div>

        {/* Right Column: Critical Stock Items */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-zinc-800 bg-zinc-950/40 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
              <span>⚠️ Kritik Stoktaki Ürünler</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-red-950 text-red-300 border border-red-800">
                {lowStockItems.length}
              </span>
            </h2>
            <Link
              href="/admin/inventory"
              className="text-xs text-orange-400 hover:text-orange-300 font-medium"
            >
              Tümünü Gör →
            </Link>
          </div>

          <div className="divide-y divide-zinc-800/60">
            {lowStockItems.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 text-sm">
                Harika! Kritik stok seviyesinde ürün bulunmuyor.
              </div>
            ) : (
              lowStockItems.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-center justify-between hover:bg-zinc-800/40 transition-colors"
                >
                  <div>
                    <div className="font-medium text-sm text-zinc-100">
                      {item.variant?.product?.name ?? 'Ürün'}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      SKU: <span className="font-mono text-zinc-300">{item.variant?.sku}</span>{' '}
                      | {item.variant?.color} - {item.variant?.size}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-red-950/80 text-red-400 border border-red-800">
                      {item.quantity} adet kaldı
                    </span>
                    <div className="text-[11px] text-zinc-500 mt-1">
                      Eşik: {item.lowStockThreshold}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
