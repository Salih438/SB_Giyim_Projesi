'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { OrderEntity } from '@/lib/repositories/interfaces/types';
import { formatPaymentResult } from '@/lib/services/payment/demo-payment-result';
import { OrderDetailModal } from './order-detail-modal';
import { ReturnRequestModal } from './return-request-modal';
import { ReorderButton } from './reorder-button';

interface CustomerOrdersViewProps {
  orders: OrderEntity[];
}

function getTrackingUrl(carrier?: string | null, trackingNumber?: string | null): string | null {
  if (!carrier || !trackingNumber) return null;
  const c = carrier.toLowerCase();
  if (c.includes('yurtiçi') || c.includes('yurtici')) {
    return `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${trackingNumber}`;
  }
  if (c.includes('mng')) {
    return `https://kargotakip.mngkargo.com.tr/?k=${trackingNumber}`;
  }
  if (c.includes('aras')) {
    return `https://www.araskargo.com.tr/kargo-takip?code=${trackingNumber}`;
  }
  if (c.includes('hepsijet')) {
    return `https://www.hepsijet.com/gonderi-takibi/${trackingNumber}`;
  }
  return null;
}

export function CustomerOrdersView({ orders }: CustomerOrdersViewProps) {
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderEntity | null>(null);
  const [selectedReturnOrder, setSelectedReturnOrder] = useState<OrderEntity | null>(null);

  if (orders.length === 0) {
    return (
      <div className="bg-cream border border-stone-brand rounded-3xl p-16 text-center space-y-4 shadow-xs">
        <span className="text-5xl opacity-40">📦</span>
        <h3 className="font-serif text-xl font-bold text-neutral-900">
          Henüz bir siparişiniz bulunmuyor
        </h3>
        <p className="text-xs text-neutral-500 max-w-sm mx-auto">
          Yeni sezon koleksiyonumuzdaki parçaları keşfederek ilk siparişinizi hemen oluşturun.
        </p>
        <div className="pt-2">
          <Link
            href="/products"
            className="inline-block px-8 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-md"
          >
            Koleksiyonu Keşfet →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {orders.map((order) => {
        const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
          style: 'currency',
          currency: 'TRY',
        });

        const orderDate = new Date(order.createdAt).toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });

        const isPending = order.status === 'PENDING';
        const isProcessing = order.status === 'PROCESSING';
        const isShipped = order.status === 'SHIPPED';
        const isDelivered = order.status === 'DELIVERED';
        const isRefunded = order.status === 'REFUNDED';
        const trackingUrl = getTrackingUrl(order.shippingCarrier, order.trackingNumber);

        return (
          <div
            key={order.id}
            className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs hover:border-neutral-400 transition-colors"
          >
            {/* Order Header Meta Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-brand pb-4 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Sipariş Numarası
                </span>
                <span className="font-mono font-bold text-neutral-900">{order.id}</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Sipariş Tarihi
                </span>
                <span className="font-semibold text-neutral-800">{orderDate}</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Toplam Tutar
                </span>
                <span className="font-bold text-neutral-950 font-mono text-sm">{formattedTotal}</span>
              </div>

              <div>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    isDelivered
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : isShipped
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : isProcessing
                      ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                      : isPending
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : isRefunded
                      ? 'bg-purple-50 text-purple-800 border border-purple-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {isDelivered
                    ? 'Teslim Edildi'
                    : isShipped
                    ? 'Kargoya Verildi'
                    : isProcessing
                    ? 'Hazırlanıyor'
                    : isPending
                    ? 'Ödeme Bekleniyor'
                    : isRefunded
                    ? 'İade Edildi'
                    : 'İptal Edildi'}
                </span>
              </div>
            </div>

            {order.payment?.provider === 'simulated' && (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span>Demo · {formatPaymentResult(order.payment)}</span>
                {isPending && (
                  <Link className="font-semibold underline" href={`/checkout/simulate?orderId=${encodeURIComponent(order.id)}`}>
                    Demo ödemeye dön
                  </Link>
                )}
                {order.status === 'CANCELLED' && <Link className="font-semibold underline" href="/checkout">Yeniden dene</Link>}
              </div>
            )}
            {/* Shipping Carrier Banner */}
            {order.shippingCarrier && order.trackingNumber && (
              <div className="bg-white border border-stone-brand rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🚚</span>
                  <div>
                    <span className="font-bold text-neutral-900">{order.shippingCarrier}</span>
                    <div className="text-[11px] text-neutral-500 font-mono">
                      Takip No: {order.trackingNumber}
                    </div>
                  </div>
                </div>
                {trackingUrl && (
                  <a
                    href={trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-[11px] rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    Kargomu Takip Et →
                  </a>
                )}
              </div>
            )}

            {/* Order Items with Primary Image Thumbnails */}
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
                  <div
                    key={item.id}
                    className="not-first:pt-3.5 not-last:pb-3.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-14 rounded-xl bg-white overflow-hidden flex-shrink-0 relative border border-stone-brand">
                        {primaryImg ? (
                          <Image
                            src={primaryImg}
                            alt={item.variant?.product?.name || 'Ürün'}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-base">👔</div>
                        )}

                      </div>

                      <div>
                        <h4 className="font-semibold text-neutral-900">
                          {item.variant?.product?.name ?? 'Ürün'}
                        </h4>
                        <div className="text-[11px] text-neutral-500">
                          {item.variant?.color} / {item.variant?.size} • Adet: {item.quantity}
                        </div>
                      </div>
                    </div>

                    <div className="font-mono font-bold text-neutral-950">{itemTotal}</div>
                  </div>
                );
              })}
            </div>

            {/* Order Actions Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-brand">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderDetail(order)}
                  className="px-3.5 py-1.5 bg-white hover:bg-neutral-100 text-neutral-800 border border-stone-brand rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <span>📄</span>
                  <span>Sipariş Detayı & Fatura</span>
                </button>

                {isDelivered && (
                  <button
                    type="button"
                    onClick={() => setSelectedReturnOrder(order)}
                    className="px-3.5 py-1.5 bg-white hover:bg-neutral-100 text-neutral-800 border border-stone-brand rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs"
                  >
                    <span>↩️</span>
                    <span>İade / Değişim Talebi</span>
                  </button>
                )}
              </div>

              {/* Re-order CTA */}
              {order.items && order.items.length > 0 && (
                <ReorderButton items={order.items} />
              )}
            </div>
          </div>
        );
      })}

      {/* Modals */}
      {selectedOrderDetail && (
        <OrderDetailModal
          order={selectedOrderDetail}
          onClose={() => setSelectedOrderDetail(null)}
        />
      )}

      {selectedReturnOrder && (
        <ReturnRequestModal
          onClose={() => setSelectedReturnOrder(null)}
        />
      )}
    </div>
  );
}
