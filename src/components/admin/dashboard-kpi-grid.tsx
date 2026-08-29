import type { OrderEntity } from '@/lib/repositories/interfaces/types';

interface DashboardKpiGridProps {
  orders: OrderEntity[];
  totalProducts: number;
  totalVariants: number;
  totalStockQuantity: number;
  lowStockCount: number;
}

export function DashboardKpiGrid({
  orders,
  totalProducts,
  totalVariants,
  totalStockQuantity,
  lowStockCount,
}: DashboardKpiGridProps) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Today's orders
  const todayOrders = orders.filter((o) => new Date(o.createdAt) >= startOfToday);
  const todayRevenueKurus = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  // Month's orders
  const monthOrders = orders.filter((o) => new Date(o.createdAt) >= startOfMonth);
  const monthRevenueKurus = monthOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  // Total Revenue & AOV
  const totalRevenueKurus = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const aovKurus = orders.length > 0 ? Math.round(totalRevenueKurus / orders.length) : 0;

  const formatTL = (kurus: number) =>
    (kurus / 100).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {/* 1. Bugünkü Ciro */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
          <span>Bugünkü Ciro</span>
          <span className="text-base">📅</span>
        </div>
        <div className="font-mono text-2xl font-bold text-emerald-400">
          {formatTL(todayRevenueKurus)}
        </div>
        <div className="text-[11px] text-zinc-500 flex items-center justify-between">
          <span>Bugün: {todayOrders.length} sipariş</span>
          <span className="text-emerald-500 font-medium">Canlı</span>
        </div>
      </div>

      {/* 2. Bu Ayki Ciro */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
          <span>Bu Ayki Ciro</span>
          <span className="text-base">📈</span>
        </div>
        <div className="font-mono text-2xl font-bold text-zinc-100">
          {formatTL(monthRevenueKurus)}
        </div>
        <div className="text-[11px] text-zinc-500 flex items-center justify-between">
          <span>Bu Ay: {monthOrders.length} sipariş</span>
          <span className="font-mono">Toplam: {formatTL(totalRevenueKurus)}</span>
        </div>
      </div>

      {/* 3. Ortalama Sipariş Tutarı (AOV) */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
          <span>Ortalama Sipariş (AOV)</span>
          <span className="text-base">💳</span>
        </div>
        <div className="font-mono text-2xl font-bold text-amber-400">
          {formatTL(aovKurus)}
        </div>
        <div className="text-[11px] text-zinc-500 flex items-center justify-between">
          <span>{orders.length} toplam sipariş</span>
          <span className="text-zinc-400">Sepet Başı</span>
        </div>
      </div>

      {/* 4. Kritik Stok & Envanter */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
          <span>Kritik Stok Uyarısı</span>
          <span className="text-base">⚠️</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span
            className={`font-mono text-2xl font-bold ${
              lowStockCount > 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {lowStockCount}
          </span>
          <span className="text-xs text-zinc-500">ürün kritik eşikte</span>
        </div>
        <div className="text-[11px] text-zinc-500 flex items-center justify-between">
          <span>{totalProducts} ürün / {totalVariants} varyant</span>
          <span className="font-mono">{totalStockQuantity} adet</span>
        </div>
      </div>
    </div>
  );
}
