import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface CheckoutCancelPageProps {
  searchParams: Promise<{
    orderId?: string;
  }>;
}

export default async function CheckoutCancelPage({ searchParams }: CheckoutCancelPageProps) {
  const params = await searchParams;
  const orderId = params.orderId;

  // Require an authenticated session. Return 404 to avoid leaking whether
  // the orderId exists in the database to unauthenticated callers.
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  if (orderId) {
    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const txManager = new PrismaTransactionManager(prismaAdmin);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    // Verify ownership before performing any state mutation.
    // getById() throws UnauthorizedOrderAccessError for non-owners,
    // which we intentionally map to notFound() here.
    try {
      await orderService.getById(orderId, { userId: user.id });
    } catch {
      notFound();
    }

    // Ownership confirmed — safe to cancel.
    try {
      await orderService.handlePaymentFailure(orderId);
    } catch {
      // Non-blocking rollback: idempotent if already cancelled.
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-6 text-neutral-900">
      <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center text-2xl shadow-xs">
        ⚠️
      </div>

      <div className="space-y-2">
        <h1 className="font-serif text-3xl font-bold text-neutral-950">Ödeme İptal Edildi</h1>
        <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto">
          Ödeme işlemi tamamlanamadı veya iptal edildi. Kartınızdan herhangi bir çekim yapılmamıştır.
        </p>
      </div>

      <div className="pt-4 flex justify-center gap-4">
        <Link
          href="/cart"
          className="px-6 py-3.5 bg-white hover:bg-sand text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-stone-brand"
        >
          Sepetime Dön
        </Link>
        <Link
          href="/checkout"
          className="px-6 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-md"
        >
          Tekrar Dene
        </Link>
      </div>
    </div>
  );
}
