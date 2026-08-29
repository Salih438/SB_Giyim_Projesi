import Link from 'next/link';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

interface DashboardRecentOrdersProps {
  orders: OrderEntity[];
}

const statusLabels: Record<string, string> = {
  PENDING: 'Beklemede',
  PROCESSING: 'Hazırlanıyor',
  SHIPPED: 'Kargoda',
  DELIVERED: 'Teslim Edildi',
  CANCELLED: 'İptal',
  REFUNDED: 'İade',
};

const statusClasses: Record<string, string> = {
  PENDING: 'bg-amber-950/60 text-amber-300 border-amber-800',
  PROCESSING: 'bg-blue-950/60 text-blue-300 border-blue-800',
  SHIPPED: 'bg-purple-950/60 text-purple-300 border-purple-800',
  DELIVERED: 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
  CANCELLED: 'bg-zinc-800 text-zinc-400 border-zinc-700',
  REFUNDED: 'bg-rose-950/60 text-rose-300 border-rose-800',
};

export function DashboardRecentOrders({ orders }: DashboardRecentOrdersProps) {
  const recent = orders.slice(0, 5);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
      <div className="p-5 border-b border-zinc-800 bg-zinc-950/40 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
            Canlı Akış
          </span>
          <h2 className="text-sm font-bold text-zinc-100">Son Verilen Siparişler</h2>
        </div>

        <Link
          href="/admin/orders"
          className="text-xs text-orange-400 hover:text-orange-300 font-semibold transition-colors"
        >
          Tümünü Yönet ({orders.length}) →
        </Link>
      </div>

      <div className="divide-y divide-zinc-800/60">
        {recent.length === 0 ? (
          <div className="p-8 text-center text-zinc-500 text-xs">
            Henüz verilmiş bir sipariş bulunmuyor.
          </div>
        ) : (
          recent.map((order) => {
            const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });

            const formattedDate = new Date(order.createdAt).toLocaleDateString('tr-TR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });

            const itemCount = order.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

            return (
              <div
                key={order.id}
                className="p-4 flex items-center justify-between hover:bg-zinc-800/40 transition-colors text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-zinc-200">{order.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                        statusClasses[order.status] ?? 'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {statusLabels[order.status] ?? order.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {formattedDate} • {itemCount} adet ürün
                  </div>
                </div>

                <div className="text-right space-y-1">
                  <div className="font-mono font-bold text-zinc-100">{formattedTotal}</div>
                  <Link
                    href="/admin/orders"
                    className="text-[11px] text-zinc-400 hover:text-orange-400 underline underline-offset-2 block"
                  >
                    Detay →
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
