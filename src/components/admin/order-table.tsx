'use client';

import { useState, useTransition } from 'react';
import type { OrderEntity, OrderStatus } from '@/lib/repositories/interfaces/types';
import { updateOrderStatusAction, refundOrderAction } from '@/lib/actions/admin.order.actions';
import { formatPaymentResult } from '@/lib/services/payment/demo-payment-result';
import { adminExportOrdersCSVAction } from '@/lib/actions/admin.export.actions';
import { OrderDetailDrawer } from './order-detail-drawer';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDrawerOrder, setSelectedDrawerOrder] = useState<OrderEntity | null>(null);

  // Shipping Modal State
  const [shippingModalOrder, setShippingModalOrder] = useState<OrderEntity | null>(null);
  const [carrier, setCarrier] = useState('Yurtiçi Kargo');
  const [trackingNumber, setTrackingNumber] = useState('');

  const filtered = orders.filter((o) => {
    if (filterStatus !== 'ALL' && o.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = o.id.toLowerCase().includes(q);
      const matchCarrier = o.shippingCarrier?.toLowerCase().includes(q);
      const matchTracking = o.trackingNumber?.toLowerCase().includes(q);
      const matchItem = o.items?.some(
        (i) =>
          i.variant?.product?.name.toLowerCase().includes(q) ||
          i.variant?.sku.toLowerCase().includes(q),
      );
      return matchId || matchCarrier || matchTracking || matchItem;
    }
    return true;
  });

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

  const handleRefund = (order: OrderEntity) => {
    const orderId = order.id;
    const question = order.status === 'PENDING' ? 'Bekleyen siparişi iptal etmek istiyor musunuz?'
      : order.payment?.provider === 'simulated' ? 'Bu sipariş için demo iadesi kaydedilsin mi?'
      : 'Bu siparişi iade etmek ve tutarı müşteriye geri ödemek istiyor musunuz?';
    if (!confirm(question)) {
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
      {/* Top Search & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Sipariş numarası, SKU veya ürün adı ara"
            placeholder="Sipariş No, SKU veya Ürün Adı Ara..."
            className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-600 transition-colors"
          />
          <span className="absolute left-3 top-2.5 text-zinc-500 text-xs">🔍</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Sipariş aramasını temizle"
              className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* CSV Export Button */}
        <button
          onClick={handleExportCSV}
          disabled={isExporting}
          className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl border border-zinc-700 flex items-center gap-2 transition-colors disabled:opacity-50 shadow-xs self-start md:self-auto"
        >
          <span>📥</span>
          <span>{isExporting ? 'Aktarılıyor...' : 'CSV İndir (Excel)'}</span>
        </button>
      </div>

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

      {/* Orders Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="block xl:table w-full text-left text-sm text-zinc-300">
            <thead className="hidden xl:table-header-group bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Sipariş ID & Tarih</th>
                <th className="px-6 py-3.5">Kargo / Takip</th>
                <th className="px-6 py-3.5">Ürünler</th>
                <th className="px-6 py-3.5">Toplam Tutar</th>
                <th className="px-6 py-3.5">Durum</th>
                <th className="px-6 py-3.5 text-right">İşlem & Detay</th>
              </tr>
            </thead>
            <tbody className="block xl:table-row-group divide-y divide-zinc-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-zinc-500 text-xs">
                    Kriterlere uygun sipariş bulunamadı.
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
                    <tr key={order.id} className="grid grid-cols-2 gap-x-2 gap-y-2 p-4 xl:table-row xl:p-0 hover:bg-zinc-800/40 transition-colors">
                      <td className="col-span-2 min-w-0 xl:px-6 xl:py-4">
                        <div className="break-all font-mono text-xs text-zinc-200 font-bold xl:truncate xl:max-w-[140px]">
                          {order.id}
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{formattedDate}</div>
                      </td>

                      <td className="hidden xl:table-cell px-6 py-4 text-xs">
                        {order.shippingCarrier && order.trackingNumber ? (
                          <div>
                            <span className="font-medium text-zinc-200 block">{order.shippingCarrier}</span>
                            <span className="font-mono text-[11px] text-orange-300 select-all">{order.trackingNumber}</span>
                          </div>
                        ) : (
                          <span className="text-zinc-600 italic">Kargo atanmadı</span>
                        )}
                      </td>

                      <td className="hidden xl:table-cell px-6 py-4 text-xs text-zinc-300">
                        {order.items && order.items.length > 0 ? (
                          <div className="space-y-1">
                            {order.items.slice(0, 2).map((item) => (
                              <div key={item.id} className="text-zinc-300 truncate max-w-[200px]">
                                <span className="font-medium text-zinc-100">
                                  {item.variant?.product?.name ?? 'Ürün'}
                                </span>{' '}
                                <span className="text-zinc-500">
                                  ({item.variant?.color}/{item.variant?.size})
                                </span>{' '}
                                <span className="text-orange-400 font-mono">×{item.quantity}</span>
                              </div>
                            ))}
                            {order.items.length > 2 && (
                              <span className="text-[10px] text-zinc-500 block">
                                +{order.items.length - 2} ürün daha
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-zinc-500">Detay yok</span>
                        )}
                      </td>

                      <td className="self-center xl:px-6 xl:py-4 font-mono font-bold text-zinc-100 text-xs">
                        {formattedTotal}
                      </td>

                      <td className="min-w-0 xl:px-6 xl:py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            statusColors[order.status]
                          }`}
                        >
                          {statusLabels[order.status]}
                        </span>
                        {order.payment?.provider === 'simulated' && (
                          <p className="mt-1 text-xs text-zinc-300">Demo · {formatPaymentResult(order.payment)}</p>
                        )}
                      </td>

                      <td className="col-span-2 flex flex-wrap gap-2 xl:table-cell xl:px-6 xl:py-4 xl:text-right xl:space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedDrawerOrder(order)}
                          className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 rounded-lg text-xs font-semibold transition-colors"
                        >
                          İncele & Yazdır
                        </button>

                        <select
                          aria-label="Sipariş durumu"
                          value={order.status}
                          disabled={isPending || order.status === 'CANCELLED' || order.status === 'REFUNDED'}
                          onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                          className="px-2.5 py-1 bg-zinc-800 border border-zinc-700 rounded-lg text-xs text-zinc-200 font-medium focus:outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-500 disabled:opacity-50"
                        >
                          {(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'] as OrderStatus[]).map(
                            (s) => (
                              <option key={s} value={s}>
                                {statusLabels[s]}
                              </option>
                            ),
                          )}
                        </select>

                        {order.status !== 'REFUNDED' && order.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => handleRefund(order)}
                            disabled={isPending}
                            className="px-2.5 py-1 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors disabled:opacity-50"
                            title={order.payment?.provider === 'simulated' ? 'Demo iadesini kaydet' : 'İade işlemini başlat'}
                          >
                            {order.status === 'PENDING' ? 'İptal Et' : order.payment?.provider === 'simulated' ? 'Demo İadesi' : 'İade Et'}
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

      {/* Slide-Over Order Detail & Packing Slip Drawer */}
      {selectedDrawerOrder && (
        <OrderDetailDrawer
          order={selectedDrawerOrder}
          onClose={() => setSelectedDrawerOrder(null)}
        />
      )}

      {/* Shipping Assignment Modal */}
      {shippingModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
                Kargo Gönderim Bilgisi
              </span>
              <h3 className="font-mono text-base font-bold text-zinc-100">
                Sipariş #{shippingModalOrder.id}
              </h3>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 font-semibold mb-1.5">
                  Kargo Firması
                </label>
                <select
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-600"
                >
                  {CARRIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1.5">
                  Takip Numarası
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Örn: 123456789012"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-zinc-600 font-mono"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShippingModalOrder(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmShipment}
                disabled={isPending}
                className="px-5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
              >
                {isPending ? 'Kaydediliyor...' : 'Kargoya Verildi Olarak İşle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
