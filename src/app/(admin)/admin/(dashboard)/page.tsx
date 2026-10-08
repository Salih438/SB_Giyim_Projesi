import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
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
import { DashboardKpiGrid } from '@/components/admin/dashboard-kpi-grid';
import { DashboardSalesChart } from '@/components/admin/dashboard-sales-chart';
import { DashboardRecentOrders } from '@/components/admin/dashboard-recent-orders';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  await requireAdminUser();

  // Instantiate services with repositories
  const productRepo = new PrismaProductRepository(prismaAdmin);
  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
  const variantRepo = new PrismaVariantRepository(prismaAdmin);
  const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);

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
  const totalVariants = productsData.items.reduce((s, p) => s + (p.variants?.length ?? 0), 0);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Yönetici Paneli</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Mağazanızın anlık satış performansı, sipariş akışı ve envanter seviyeleri.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/products/new"
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-all shadow-xs"
          >
            ➕ Yeni Ürün Ekle
          </Link>
          <Link
            href="/admin/orders"
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold text-xs rounded-xl transition-all border border-zinc-700"
          >
            🛍️ Siparişleri İncele
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <DashboardKpiGrid
        orders={orders}
        totalProducts={productsData.total}
        totalVariants={totalVariants}
        totalStockQuantity={totalStockQuantity}
        lowStockCount={lowStockItems.length}
      />

      {/* Sales Trajectory Chart & Recent Orders Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <DashboardSalesChart orders={orders} />
        </div>

        <div className="lg:col-span-1">
          <DashboardRecentOrders orders={orders} />
        </div>
      </div>

      {/* Quick Actions & Critical Inventory Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Quick Links Column */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-zinc-200 border-b border-zinc-800 pb-3">
            Hızlı Yönetim Kısayolları
          </h2>

          <div className="space-y-2 text-xs">
            <Link
              href="/admin/categories"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-xl text-zinc-200 transition-colors font-medium"
            >
              <div className="flex items-center gap-2.5">
                <span>📁</span>
                <span>Kategori Ağacını Düzenle ({categories.length})</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>

            <Link
              href="/admin/coupons"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-xl text-zinc-200 transition-colors font-medium"
            >
              <div className="flex items-center gap-2.5">
                <span>🎟️</span>
                <span>Kupon & Promosyon Kampanyaları</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>

            <Link
              href="/admin/reviews"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-xl text-zinc-200 transition-colors font-medium"
            >
              <div className="flex items-center gap-2.5">
                <span>⭐</span>
                <span>Müşteri Yorum Moderasyonu</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>

            <Link
              href="/admin/settings"
              className="flex items-center justify-between p-3 bg-zinc-950/60 hover:bg-zinc-800/60 border border-zinc-800/80 rounded-xl text-zinc-200 transition-colors font-medium"
            >
              <div className="flex items-center gap-2.5">
                <span>⚙️</span>
                <span>Site & Mağaza Ayarları</span>
              </div>
              <span className="text-zinc-500">→</span>
            </Link>
          </div>
        </div>

        {/* Critical Stock List Column */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-zinc-800 bg-zinc-950/40 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <span>⚠️ Kritik Stoktaki Ürünler</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-red-950 text-red-300 border border-red-800">
                {lowStockItems.length}
              </span>
            </h2>
            <Link
              href="/admin/inventory"
              className="text-xs text-orange-400 hover:text-orange-300 font-semibold"
            >
              Envanteri Yönet →
            </Link>
          </div>

          <div className="divide-y divide-zinc-800/60">
            {lowStockItems.length === 0 ? (
              <div className="p-8 text-center text-zinc-500 text-xs">
                Harika! Kritik stok seviyesinde ürün bulunmuyor.
              </div>
            ) : (
              lowStockItems.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-center justify-between hover:bg-zinc-800/40 transition-colors text-xs"
                >
                  <div>
                    <div className="font-semibold text-zinc-100">
                      {item.variant?.product?.name ?? 'Ürün'}
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      SKU: <span className="font-mono text-zinc-300">{item.variant?.sku}</span>{' '}
                      | {item.variant?.color} - {item.variant?.size}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-red-950/80 text-red-400 border border-red-800">
                      {item.quantity} adet kaldı
                    </span>
                    <div className="text-[10px] text-zinc-500 mt-1 font-mono">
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
