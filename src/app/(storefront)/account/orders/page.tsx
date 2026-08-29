import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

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

export default async function CustomerOrdersPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account/orders');
  }

  const orderRepo = new PrismaOrderRepository(prisma);
  const cartRepo = new PrismaCartRepository(prisma);
  const txManager = new PrismaTransactionManager(prisma);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  const orders = await orderService.listByUser(user.id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-neutral-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#EAE7E1] pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-neutral-950 tracking-tight">Siparişlerim</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Geçmiş siparişlerinizi ve güncel kargo durumlarını takip edin.
          </p>
        </div>

        <Link
          href="/account"
          className="px-4 py-2 bg-white hover:bg-[#F7F5F0] text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
        >
          ← Hesabıma Dön
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-16 text-center space-y-4 shadow-xs">
          <span className="text-5xl opacity-40">📦</span>
          <h3 className="font-serif text-xl font-bold text-neutral-900">
            Henüz bir siparişiniz bulunmuyor
          </h3>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Yeni sezon koleksiyonumuzdaki parçaları keşfederek ilk siparişinizi hemen oluşturun.
          </p>
          <Link
            href="/products"
            className="inline-block px-8 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-md mt-2"
          >
            Koleksiyonu Keşfet →
          </Link>
        </div>
      ) : (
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
                className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs"
              >
                {/* Order Header Meta */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE7E1] pb-4 text-xs">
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

                {/* Shipping Tracking Banner if Shipped */}
                {order.shippingCarrier && order.trackingNumber && (
                  <div className="bg-white border border-[#EAE7E1] rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">🚚</span>
                      <div>
                        <span className="font-bold text-neutral-900">{order.shippingCarrier}</span>
                        <div className="text-[11px] text-neutral-500 font-mono">Takip No: {order.trackingNumber}</div>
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

                {/* Items */}
                <div className="divide-y divide-[#F0EBE1] space-y-2">
                  {order.items?.map((item) => {
                    const itemPrice = ((item.unitPrice * item.quantity) / 100).toLocaleString(
                      'tr-TR',
                      {
                        style: 'currency',
                        currency: 'TRY',
                      },
                    );

                    return (
                      <div
                        key={item.id}
                        className="pt-2 first:pt-0 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg">👔</span>
                          <div>
                            <span className="font-semibold text-neutral-900">
                              {item.variant?.product?.name ?? 'Ürün'}
                            </span>
                            <div className="text-[11px] text-neutral-500">
                              {item.variant?.color} / {item.variant?.size} • Adet: {item.quantity}
                            </div>
                          </div>
                        </div>

                        <div className="font-mono font-bold text-neutral-950">{itemPrice}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
