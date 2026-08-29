'use client';

import { useState, useTransition } from 'react';
import type { OrderEntity, OrderStatus } from '@/lib/repositories/interfaces/types';
import { updateOrderStatusAction, refundOrderAction } from '@/lib/actions/admin.order.actions';
import { adminExportOrdersCSVAction } from '@/lib/actions/admin.export.actions';

interface OrderTableProps {
  orders: OrderEntity[];
}

const statusColors: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-950/60 text-amber-300 border-amber-800',
  PROCESSING: 'bg-blue-950/60 text-blue-300 border-blue-800',
  SHIPPED: 'bg-purple-950/60 text-purple-300 border-purple-800',
  DELIVERED: 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
  CANCELLED: 'bg-zinc-800 text-zinc-400 border-zinc-700',
  REFUNDED: 'bg-rose-950/60 text-rose-300 border-rose-800',
};

const statusLabels: Record<OrderStatus, string> = {
  PENDING: 'Beklemede',
  PROCESSING: 'Hazırlanıyor',
  SHIPPED: 'Kargoya Verildi',
  DELIVERED: 'Teslim Edildi',
  CANCELLED: 'İptal Edildi',
  REFUNDED: 'İade Edildi',
};

const CARRIERS = ['Yurtiçi Kargo', 'MNG Kargo', 'Aras Kargo', 'HepsiJet', 'Sürat Kargo'];

export function OrderTable({ orders }: OrderTableProps) {
  const [isPending, startTransition] = useTransition();
  const [isExporting, startExportTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Shipping Modal State
  const [shippingModalOrder, setShippingModalOrder] = useState<OrderEntity | null>(null);
  const [carrier, setCarrier] = useState('Yurtiçi Kargo');
  const [trackingNumber, setTrackingNumber] = useState('');

  const filtered = filterStatus === 'ALL'
    ? orders
    : orders.filter((o) => o.status === filterStatus);

  const handleExportCSV = () => {
    startExportTransition(async () => {
      const res = await adminExportOrdersCSVAction();
      if (!res.success || !res.csvContent) {
        alert(res.error ?? 'CSV dışa aktarma başarısız');
        return;
      }

      const blob = new Blob([res.csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', res.filename || 'siparisler.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
  };

  const handleStatusChange = (order: OrderEntity, newStatus: OrderStatus) => {
    if (newStatus === 'SHIPPED') {
      setShippingModalOrder(order);
      setCarrier(order.shippingCarrier || 'Yurtiçi Kargo');
      setTrackingNumber(order.trackingNumber || '');
      return;
    }

    startTransition(async () => {
      const res = await updateOrderStatusAction(order.id, newStatus);
      if (!res.success) {
        alert(res.error ?? 'Sipariş durumu güncellenemedi');
      }
    });
  };

  const handleConfirmShipment = () => {
    if (!shippingModalOrder) return;
    if (!trackingNumber.trim()) {
      alert('Lütfen bir kargo takip numarası giriniz.');
      return;
    }

    startTransition(async () => {
      const res = await updateOrderStatusAction(shippingModalOrder.id, 'SHIPPED', {
        shippingCarrier: carrier,
        trackingNumber: trackingNumber.trim(),
      });
      if (!res.success) {
        alert(res.error ?? 'Kargo bilgisi kaydedilemedi');
      } else {
        setShippingModalOrder(null);
      }
    });
  };

  const handleRefund = (orderId: string) => {
    if (!confirm('Bu siparişi iade etmek ve tutarı müşteriye geri ödemek istediğinizden emin misiniz?')) {
      return;
    }

    startTransition(async () => {
      const res = await refundOrderAction(orderId);
      if (!res.success) {
        alert(res.error ?? 'İade işlemi başarısız');
      } else {
        alert('İade işlemi başarıyla tamamlandı.');
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter Tabs & CSV Export Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
          {(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'] as OrderStatus[]).map((status) => (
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

        <button
          onClick={handleExportCSV}
          disabled={isExporting}
          className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg border border-zinc-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <span>📥</span>
          <span>{isExporting ? 'Aktarılıyor...' : 'CSV İndir (Excel)'}</span>
        </button>
      </div>


      {/* Orders Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Sipariş ID & Tarih</th>
                <th className="px-6 py-3.5">Kargo / Takip</th>
                <th className="px-6 py-3.5">Ürünler</th>
                <th className="px-6 py-3.5">Toplam Tutar</th>
                <th className="px-6 py-3.5">Durum</th>
                <th className="px-6 py-3.5 text-right">İşlem & Durum</th>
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

                      <td className="px-6 py-4 text-xs">
                        {order.shippingCarrier && order.trackingNumber ? (
                          <div>
                            <span className="font-medium text-zinc-200 block">{order.shippingCarrier}</span>
                            <span className="font-mono text-[11px] text-zinc-400 select-all">{order.trackingNumber}</span>
                          </div>
                        ) : (
                          <span className="text-zinc-600 italic">Kargo girilmedi</span>
                        )}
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

                      <td className="px-6 py-4 text-right space-x-2">
                        <select
                          value={order.status}
                          disabled={isPending || order.status === 'CANCELLED' || order.status === 'REFUNDED'}
                          onChange={(e) =>
                            handleStatusChange(order, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1 bg-zinc-950 border border-zinc-700 rounded text-xs text-zinc-200 focus:outline-none focus:border-orange-500 disabled:opacity-50"
                        >
                          <option value="PENDING">Beklemede</option>
                          <option value="PROCESSING">Hazırlanıyor</option>
                          <option value="SHIPPED">Kargoya Verildi</option>
                          <option value="DELIVERED">Teslim Edildi</option>
                          <option value="CANCELLED">İptal Edildi</option>
                          <option value="REFUNDED">İade Edildi</option>
                        </select>

                        {(order.status === 'PROCESSING' || order.status === 'SHIPPED') && (
                          <button
                            onClick={() => handleRefund(order.id)}
                            disabled={isPending}
                            className="px-2 py-1 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded text-xs transition-colors"
                          >
                            İade Et
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shipping Tracking Number Entry Modal */}
      {shippingModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl text-zinc-200">
            <div>
              <h3 className="text-base font-bold text-zinc-100">Kargo & Takip Bilgisi Girin</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Sipariş #{shippingModalOrder.id.slice(0, 8)} kargoya verildi olarak güncellenecek ve müşteriye otomatik takip e-postası gönderilecektir.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Kargo Firması</label>
                <select
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none focus:border-orange-500"
                >
                  {CARRIERS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Kargo Takip No</label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Örn: 123456789012"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 font-mono focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShippingModalOrder(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold rounded-xl transition-colors"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleConfirmShipment}
                disabled={isPending}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-md disabled:opacity-50"
              >
                {isPending ? 'Kaydediliyor...' : 'Kargola & Bilgilendir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
