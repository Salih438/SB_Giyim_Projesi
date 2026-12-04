'use client';

import Image from 'next/image';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { describeOrderDetail } from '@/lib/services/payment/order-detail-display';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';

interface OrderDetailModalProps {
  order: OrderEntity;
  onClose: () => void;
}

export function OrderDetailModal({ order, onClose }: OrderDetailModalProps) {
  const detail = describeOrderDetail(order);

  const orderDate = new Date(order.createdAt).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <ModalDialog labelId="order-detail-title" onClose={onClose} className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90vh] bg-white border border-stone-brand rounded-3xl overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6 backdrop:bg-black/60">
      {/* Modal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-brand pb-4">
        <div className="min-w-0">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
            Sipariş Detayı & Fatura Özeti
          </span>
          <h2 id="order-detail-title" className="break-all font-mono text-lg font-bold text-neutral-950">
            #{order.id}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 bg-cream hover:bg-neutral-900 hover:text-white text-neutral-800 border border-stone-brand rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <span>🖨️</span>
            <span>Yazdır</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-950 text-base font-bold transition-colors"
            aria-label="Kapat"
            data-dialog-initial-focus
          >
            ✕
          </button>
        </div>
      </div>

      {/* Order Meta Box */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-cream border border-stone-brand rounded-2xl text-xs">
        <div>
          <span className="text-[10px] text-neutral-400 font-bold uppercase block">Tarih</span>
          <span className="font-semibold text-neutral-900">{orderDate}</span>
        </div>

        <div>
          <span className="text-[10px] text-neutral-400 font-bold uppercase block">Durum</span>
          <span className="font-bold text-neutral-950 uppercase">{order.status}</span>
        </div>

        <div>
          <span className="text-[10px] text-neutral-400 font-bold uppercase block">Ödeme</span>
          <span className="font-semibold text-neutral-900">{detail.paymentLabel}</span>
        </div>

        {order.shippingCarrier && (
          <div className="col-span-2 sm:col-span-3 pt-2 border-t border-stone-brand">
            <span className="text-[10px] text-neutral-400 font-bold uppercase block">Kargo Bilgisi</span>
            <span className="font-semibold text-neutral-900">
              {order.shippingCarrier} — Takip No: <span className="font-mono">{order.trackingNumber || 'Atanmadı'}</span>
            </span>
          </div>
        )}
      </div>

      {/* Line Items List with Real Thumbnails */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
          Sipariş Edilen Ürünler
        </h3>

        <div className="divide-y divide-[#EAE7E1]">
          {order.items?.map((item) => {
            const primaryImg =
              item.variant?.product?.images?.find((img) => img.isPrimary)?.url ||
              item.variant?.product?.images?.[0]?.url;

            const itemTotal = ((item.unitPrice * item.quantity) / 100).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });

            return (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-16 rounded-xl bg-sand overflow-hidden flex-shrink-0 relative border border-stone-brand">
                    {primaryImg ? (
                      <Image
                        src={primaryImg}
                        alt={item.variant?.product?.name || 'Ürün'}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg">👔</div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-neutral-950">
                      {item.variant?.product?.name || 'Ürün'}
                    </h4>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {item.variant?.color} / {item.variant?.size} • Adet: {item.quantity}
                    </p>
                    <span className="text-[10px] font-mono text-neutral-400">
                      Birim: {(item.unitPrice / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}
                    </span>
                  </div>
                </div>

                <div className="font-mono text-xs font-bold text-neutral-950">{itemTotal}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Financial Summary Breakdown */}
      <div className="border-t border-stone-brand pt-4 space-y-2 text-xs">
        <div className="flex justify-between text-neutral-600">
          <span>Ara Toplam</span>
          <span className="font-mono">{detail.subtotal}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between text-neutral-600">
            <span>Kupon İndirimi</span>
            <span className="font-mono">{detail.discount}</span>
          </div>
        )}
        <div className="flex justify-between text-neutral-600">
          <span>Kargo</span>
          <span className="font-semibold text-emerald-700">{detail.shippingLabel}</span>
        </div>
        <div className="flex justify-between text-sm font-bold text-neutral-950 border-t border-stone-brand pt-2">
          <span>Toplam Tutar</span>
          <span className="font-mono text-base">{detail.total}</span>
        </div>
      </div>

      {/* Modal Footer */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
        >
          Kapat
        </button>
      </div>
    </ModalDialog>
  );
}
