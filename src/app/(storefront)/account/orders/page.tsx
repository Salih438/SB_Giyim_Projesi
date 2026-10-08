import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { CustomerOrdersView } from '@/components/storefront/account/customer-orders-view';

export const dynamic = 'force-dynamic';

export default async function CustomerOrdersPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account/orders');
  }

  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  const orders = await orderService.listByUser(user.id);

  return (
    <div className="space-y-6 text-neutral-900">
      <div>
        <h2 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">
          Sipariş Geçmişim ({orders.length})
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Geçmiş siparişlerinizi inceleyin, faturanızı yazdırın veya kargo durumunu takip edin.
        </p>
      </div>

      <CustomerOrdersView orders={orders} />
    </div>
  );
}
