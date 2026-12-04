'use client';

import Image from 'next/image';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';
import { formatPaymentResult } from '@/lib/services/payment/demo-payment-result';

interface OrderDetailDrawerProps {
  order: OrderEntity;
  onClose: () => void;
}

export function OrderDetailDrawer({ order, onClose }: OrderDetailDrawerProps) {
  const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const formattedDate = new Date(order.createdAt).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handlePrint = () => {
    window.print();
  };

  const subtotal = order.items?.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0) ?? 0;
  const subtotalTL = (subtotal / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
  const kdvTL = ((subtotal * 0.10) / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div
        className="w-full max-w-xl bg-zinc-900 border-l border-zinc-800 h-full overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6 animate-in slide-in-from-right duration-300 text-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
              Sipariş İnceleme & Çeki Listesi
            </span>
            <h2 className="font-mono text-base font-bold text-zinc-100">
              #{order.id}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <span>🖨️</span>
              <span>Çeki Listesi / Fiş Yazdır</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-100 text-base font-bold transition-colors"
              aria-label="Kapat"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Order Meta Box */}
        <div className="grid grid-cols-2 gap-4 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl text-xs">
          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase block">Tarih</span>
            <span className="font-semibold text-zinc-200">{formattedDate}</span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase block">Durum</span>
            <span className="font-mono font-bold text-orange-400 uppercase">{order.status}</span>
            {order.payment?.provider === 'simulated' && (
              <p className="text-xs text-zinc-300">Demo · {formatPaymentResult(order.payment)}</p>
            )}
          </div>

          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase block">Müşteri ID</span>
            <span className="font-mono text-zinc-300 truncate block">{order.userId}</span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase block">Ödeme Durumu</span>
            <span className="font-semibold text-emerald-400">Stripe 3D Secure (Tahsil Edildi)</span>
          </div>

          {order.shippingCarrier && (
            <div className="col-span-2 pt-2 border-t border-zinc-800">
              <span className="text-[10px] text-zinc-500 font-bold uppercase block">Kargo Bilgisi</span>
              <span className="font-semibold text-zinc-200">
                {order.shippingCarrier} — Takip No: <span className="font-mono text-orange-300">{order.trackingNumber || 'Atanmadı'}</span>
              </span>
            </div>
          )}
        </div>

        {/* Line Items List */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Sipariş İçi Ürün Kalemleri ({order.items?.length ?? 0})
          </h3>

          <div className="divide-y divide-zinc-800">
            {order.items?.map((item) => {
              const primaryImg =
                item.variant?.product?.images?.find((img) => img.isPrimary)?.url ||
                item.variant?.product?.images?.[0]?.url;

              const itemTotal = ((item.unitPrice * item.quantity) / 100).toLocaleString('tr-TR', {
                style: 'currency',
                currency: 'TRY',
              });

              return (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-14 rounded-xl bg-zinc-800 overflow-hidden flex-shrink-0 relative border border-zinc-700">
                      {primaryImg ? (
                        <Image
                          src={primaryImg}
                          alt={item.variant?.product?.name || 'Ürün'}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm">👔</div>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-zinc-100">
                        {item.variant?.product?.name || 'Ürün'}
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {item.variant?.color} / {item.variant?.size} • SKU: <span className="font-mono text-zinc-300">{item.variant?.sku}</span>
                      </p>
                      <span className="text-[10px] font-mono text-zinc-500">
                        Birim: {(item.unitPrice / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })} × {item.quantity}
                      </span>
                    </div>
                  </div>

                  <div className="font-mono font-bold text-zinc-100">{itemTotal}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Financial Breakdown */}
        <div className="border-t border-zinc-800 pt-4 space-y-2 text-xs">
          <div className="flex justify-between text-zinc-400">
            <span>Ara Toplam</span>
            <span className="font-mono">{subtotalTL}</span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>KDV Tutarı (%10 Tekstil)</span>
            <span className="font-mono text-zinc-500">({kdvTL})</span>
          </div>
          <div className="flex justify-between text-zinc-400">
            <span>Kargo Masrafı</span>
            <span className="font-semibold text-emerald-400">Ücretsiz (Standart)</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-zinc-100 border-t border-zinc-800 pt-2">
            <span>Toplam Tutar</span>
            <span className="font-mono text-base text-emerald-400">{formattedTotal}</span>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="pt-4 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
