import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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

  // Require a valid authenticated session. Unauthenticated actors receive 404
  // (not 401/403) to avoid leaking whether a given orderId exists in the DB.
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  // If mock payment confirmation was used, attempt status transition in development
  if (params.mock_payment === 'true' && process.env['NODE_ENV'] !== 'production') {
    try {
      await orderService.handlePaymentSuccess(orderId);
    } catch {
      // Non-blocking idempotent update
    }
  }

  // getById() enforces ownership via structured caller context
  let order;
  try {
    order = await orderService.getById(orderId, { userId: user.id });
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8 text-neutral-900">
      {/* Success Banner Card */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-xs relative overflow-hidden">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center text-3xl font-bold shadow-xs">
          ✓
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest bg-white text-emerald-800 border border-emerald-200">
            Ödeme Başarıyla Alındı
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
            Siparişiniz Alındı!
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto">
            Siparişiniz atölyemizde özenle hazırlanmak üzere işleme alındı.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-stone-brand text-left">
          <div className="p-4 bg-white rounded-2xl border border-stone-brand">
            <span className="text-[11px] text-neutral-500 block">Sipariş No</span>
            <span className="font-mono text-xs font-bold text-neutral-900 break-all">{order.id}</span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-stone-brand">
            <span className="text-[11px] text-neutral-500 block">Tahmini Teslimat</span>
            <span className="text-xs font-bold text-neutral-900">{estimatedDelivery}</span>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-stone-brand">
            <span className="text-[11px] text-neutral-500 block">Toplam Tutar</span>
            <span className="font-mono text-xs font-bold text-neutral-950">{formattedTotal}</span>
          </div>
        </div>
      </div>

      {/* Order Item Breakdown */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-8 space-y-6">
        <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-950 border-b border-stone-brand pb-4">
          Sipariş Detayları
        </h2>

        <div className="divide-y divide-[#F0EBE1] space-y-3">
          {order.items?.map((item) => {
            const itemPrice = ((item.unitPrice * item.quantity) / 100).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });

            return (
              <div key={item.id} className="not-first:pt-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">👔</span>
                  <div>
                    <span className="font-bold text-neutral-900">
                      {item.variant?.product?.name ?? 'Ürün'}
                    </span>
                    <div className="text-[11px] text-neutral-500 mt-0.5">
                      {item.variant?.color} / {item.variant?.size} • Adet: {item.quantity}
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-neutral-950">{itemPrice}</div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-4 pt-6 border-t border-stone-brand">
          <Link
            href="/account/orders"
            className="px-6 py-3.5 bg-white hover:bg-sand text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors text-center border border-stone-brand"
          >
            Siparişlerimi Görüntüle
          </Link>
          <Link
            href="/products"
            className="px-6 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-colors text-center shadow-md"
          >
            Alışverişe Devam Et →
          </Link>
        </div>
      </div>
    </div>
  );
}
