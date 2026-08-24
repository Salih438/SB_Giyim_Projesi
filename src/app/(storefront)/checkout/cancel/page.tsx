import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface CheckoutCancelPageProps {
  searchParams: Promise<{
    orderId?: string;
  }>;
}

export default async function CheckoutCancelPage({ searchParams }: CheckoutCancelPageProps) {
  const params = await searchParams;
  const orderId = params.orderId;

  if (orderId) {
    const orderRepo = new PrismaOrderRepository(prisma);
    const cartRepo = new PrismaCartRepository(prisma);
    const txManager = new PrismaTransactionManager(prisma);
    const orderService = new OrderService(orderRepo, cartRepo, txManager);

    try {
      await orderService.handlePaymentFailure(orderId);
    } catch {
      // Non-blocking rollback
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-6">
      <div className="w-20 h-20 mx-auto rounded-full bg-amber-950/60 border border-amber-800/80 text-amber-400 flex items-center justify-center text-3xl shadow-xl">
        ⚠️
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-black text-zinc-100">Ödeme İptal Edildi</h1>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          Ödeme işlemi tamamlanamadı veya iptal edildi. Kartınızdan herhangi bir çekim yapılmamıştır.
        </p>
      </div>

      <div className="pt-4 flex justify-center gap-4">
        <Link
          href="/cart"
          className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl transition-colors border border-zinc-700"
        >
          Sepetime Dön
        </Link>
        <Link
          href="/checkout"
          className="px-6 py-3 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-colors shadow-lg shadow-orange-950/50"
        >
          Tekrar Dene →
        </Link>
      </div>
    </div>
  );
}
