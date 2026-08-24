'use client';

import { useState, useTransition } from 'react';
import type { OrderEntity, OrderStatus } from '@/lib/repositories/interfaces/types';
import { updateOrderStatusAction } from '@/lib/actions/admin.order.actions';

interface OrderTableProps {
  orders: OrderEntity[];
}

const statusColors: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-950/60 text-amber-300 border-amber-800',
  PROCESSING: 'bg-blue-950/60 text-blue-300 border-blue-800',
  SHIPPED: 'bg-purple-950/60 text-purple-300 border-purple-800',
  DELIVERED: 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
  CANCELLED: 'bg-zinc-800 text-zinc-400 border-zinc-700',
};

const statusLabels: Record<OrderStatus, string> = {
  PENDING: 'Beklemede',
  PROCESSING: 'Hazırlanıyor',
  SHIPPED: 'Kargoya Verildi',
  DELIVERED: 'Teslim Edildi',
  CANCELLED: 'İptal Edildi',
};

export function OrderTable({ orders }: OrderTableProps) {
  const [isPending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const filtered = filterStatus === 'ALL'
    ? orders
    : orders.filter((o) => o.status === filterStatus);

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, newStatus);
      if (!res.success) {
        alert(res.error ?? 'Sipariş durumu güncellenemedi');
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilterStatus('ALL')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filterStatus === 'ALL'
              ? 'bg-zinc-100 text-zinc-900 font-semibold'
              : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
          }`}
        >
          Tüm Siparişler ({orders.length})
        </button>
        {(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as OrderStatus[]).map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filterStatus === status
                ? 'bg-orange-600/20 text-orange-300 border border-orange-500/40 font-semibold'
                : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
            }`}
          >
            {statusLabels[status]} ({orders.filter((o) => o.status === status).length})
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Sipariş ID & Tarih</th>
                <th className="px-6 py-3.5">Müşteri</th>
                <th className="px-6 py-3.5">Ürünler</th>
                <th className="px-6 py-3.5">Toplam Tutar</th>
                <th className="px-6 py-3.5">Durum</th>
                <th className="px-6 py-3.5 text-right">Durum Değiştir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500">
                    Sipariş bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
                    style: 'currency',
                    currency: 'TRY',
                  });

                  const formattedDate = new Date(order.createdAt).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <tr key={order.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-mono text-xs text-zinc-200 font-medium truncate max-w-[140px]">
                          {order.id}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{formattedDate}</div>
                      </td>

                      <td className="px-6 py-4 font-mono text-xs text-zinc-400 truncate max-w-[120px]">
                        {order.userId}
                      </td>

                      <td className="px-6 py-4 text-xs text-zinc-300">
                        {order.items && order.items.length > 0 ? (
                          <div className="space-y-1">
                            {order.items.map((item) => (
                              <div key={item.id} className="text-zinc-300">
                                <span className="font-medium text-zinc-100">
                                  {item.variant?.product?.name ?? 'Ürün'}
                                </span>{' '}
                                <span className="text-zinc-500">
                                  ({item.variant?.color}/{item.variant?.size})
                                </span>{' '}
                                <span className="text-orange-400 font-mono">×{item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-500">Detay yok</span>
                        )}
                      </td>

                      <td className="px-6 py-4 font-mono font-medium text-zinc-100">
                        {formattedTotal}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            statusColors[order.status]
                          }`}
                        >
                          {statusLabels[order.status]}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <select
                          value={order.status}
                          disabled={isPending}
                          onChange={(e) =>
                            handleStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1 bg-zinc-950 border border-zinc-700 rounded text-xs text-zinc-200 focus:outline-none focus:border-orange-500 disabled:opacity-50"
                        >
                          <option value="PENDING">Beklemede</option>
                          <option value="PROCESSING">Hazırlanıyor</option>
                          <option value="SHIPPED">Kargoya Verildi</option>
                          <option value="DELIVERED">Teslim Edildi</option>
                          <option value="CANCELLED">İptal Edildi</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
