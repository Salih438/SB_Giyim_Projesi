import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface CheckoutSuccessPageProps {
  searchParams: Promise<{
    orderId?: string;
    mock_payment?: string;
  }>;
}

export default async function CheckoutSuccessPage({ searchParams }: CheckoutSuccessPageProps) {
  const params = await searchParams;
  const orderId = params.orderId;

  if (!orderId) {
    notFound();
  }

  const orderRepo = new PrismaOrderRepository(prisma);
  const cartRepo = new PrismaCartRepository(prisma);
  const txManager = new PrismaTransactionManager(prisma);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // If mock payment confirmation was used, mark order as PROCESSING
  if (params.mock_payment === 'true') {
    try {
      await orderService.handlePaymentSuccess(orderId);
    } catch {
      // Non-blocking idempotent update
    }
  }

  let order;
  try {
    order = await orderService.getById(orderId);
  } catch {
    notFound();
  }

  const formattedTotal = (order.totalAmount / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const estimatedDelivery = new Date(
    new Date(order.createdAt).getTime() + 3 * 24 * 60 * 60 * 1000,
  ).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
      {/* Success Banner Card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none" />

        <div className="w-20 h-20 mx-auto rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-4xl shadow-xl animate-in zoom-in">
          ✓
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
            Ödeme Başarıyla Alındı
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-zinc-100 tracking-tight">
            Siparişiniz Alındı!
          </h1>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Siparişiniz hazırlanmak üzere işleme alındı. Kargo takip kodunuz e-posta ile iletilecektir.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-zinc-800/80 text-left">
          <div className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-800/60">
            <span className="text-[11px] text-zinc-500 block">Sipariş Numarası</span>
            <span className="font-mono text-xs font-bold text-zinc-200 break-all">{order.id}</span>
          </div>

          <div className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-800/60">
            <span className="text-[11px] text-zinc-500 block">Tahmini Teslimat</span>
            <span className="text-xs font-bold text-zinc-200">{estimatedDelivery}</span>
          </div>

          <div className="p-4 bg-zinc-950/60 rounded-2xl border border-zinc-800/60">
            <span className="text-[11px] text-zinc-500 block">Toplam Tutar</span>
            <span className="font-mono text-xs font-black text-orange-400">{formattedTotal}</span>
          </div>
        </div>
      </div>

      {/* Order Item Breakdown */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 space-y-6">
        <h2 className="text-base font-bold text-zinc-100 border-b border-zinc-800 pb-4">
          Sipariş Detayları
        </h2>

        <div className="divide-y divide-zinc-800/80 space-y-2">
          {order.items?.map((item) => {
            const itemPrice = ((item.unitPrice * item.quantity) / 100).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });

            return (
              <div key={item.id} className="pt-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">👕</span>
                  <div>
                    <span className="font-semibold text-zinc-200">
                      {item.variant?.product?.name ?? 'Ürün'}
                    </span>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {item.variant?.color} / {item.variant?.size} (Adet: {item.quantity})
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-zinc-200">{itemPrice}</div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-4 pt-6 border-t border-zinc-800">
          <Link
            href="/account/orders"
            className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl transition-colors text-center border border-zinc-700"
          >
            Siparişlerimi Görüntüle
          </Link>
          <Link
            href="/products"
            className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-colors text-center shadow-lg shadow-orange-950/50"
          >
            Alışverişe Devam Et →
          </Link>
        </div>
      </div>
    </div>
  );
}
