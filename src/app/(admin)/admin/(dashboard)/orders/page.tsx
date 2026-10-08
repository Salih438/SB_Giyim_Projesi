import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { OrderTable } from '@/components/admin/order-table';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  await requireAdminUser();

  const orderRepo = new PrismaOrderRepository(prismaAdmin);
  const cartRepo = new PrismaCartRepository(prismaAdmin);
  const txManager = new PrismaTransactionManager(prismaAdmin);
  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  const orders = await orderService.listAll();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Sipariş Yönetimi</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Müşteri siparişlerini, snapshot fiyatlarını ve kargo/teslimat durumlarını takip edip güncelleyin.
        </p>
      </div>

      <OrderTable orders={orders} />
    </div>
  );
}
