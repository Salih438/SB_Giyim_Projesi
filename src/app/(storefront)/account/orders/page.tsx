import { createSupabaseServerClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { OrderStatus } from '@/lib/repositories/interfaces/types';

export const dynamic = 'force-dynamic';

const statusLabels: Record<OrderStatus, { label: string; color: string }> = {
  PENDING: { label: 'Beklemede', color: 'bg-amber-950/60 text-amber-300 border-amber-800' },
  PROCESSING: { label: 'Hazırlanıyor', color: 'bg-blue-950/60 text-blue-300 border-blue-800' },
  SHIPPED: { label: 'Kargoya Verildi', color: 'bg-purple-950/60 text-purple-300 border-purple-800' },
  DELIVERED: { label: 'Teslim Edildi', color: 'bg-emerald-950/60 text-emerald-300 border-emerald-800' },
  CANCELLED: { label: 'İptal Edildi', color: 'bg-zinc-800 text-zinc-400 border-zinc-700' },
};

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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-zinc-100 tracking-tight">Siparişlerim</h1>
        <p className="text-xs text-zinc-400 mt-1">
          {user.email} hesabına ait geçmiş ve aktif siparişleriniz.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-12 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-zinc-950 flex items-center justify-center text-3xl">
            📦
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-200">Henüz bir siparişiniz bulunmuyor</h3>
            <p className="text-xs text-zinc-500 mt-1">
              Verdiğiniz siparişlerin durumunu ve kargo takibini buradan izleyebilirsiniz.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-block px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-colors shadow-sm"
          >
            Alışverişe Başla →
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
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

            const statusInfo = statusLabels[order.status];

            return (
              <div
                key={order.id}
                className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-sm space-y-4 p-6"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-800/80 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-zinc-200">
                        Sipariş #{order.id.slice(0, 10)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusInfo.color}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500">{formattedDate}</div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-zinc-500 block">Toplam Tutar</span>
                    <span className="font-mono text-base font-black text-orange-400">
                      {formattedTotal}
                    </span>
                  </div>
                </div>

                {/* Line Items */}
                <div className="space-y-3">
                  {order.items?.map((item) => {
                    const itemFormattedPrice = (
                      (item.unitPrice * item.quantity) /
                      100
                    ).toLocaleString('tr-TR', {
                      style: 'currency',
                      currency: 'TRY',
                    });

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs py-2 bg-zinc-950/40 rounded-xl px-4 border border-zinc-800/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-base">👕</span>
                          <div>
                            <span className="font-semibold text-zinc-200">
                              {item.variant?.product?.name ?? 'Ürün'}
                            </span>
                            <span className="text-zinc-500 ml-2">
                              ({item.variant?.color} / {item.variant?.size})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="font-mono text-zinc-400">×{item.quantity}</span>
                          <span className="font-mono font-bold text-zinc-200 w-24 text-right">
                            {itemFormattedPrice}
                          </span>
                        </div>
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
