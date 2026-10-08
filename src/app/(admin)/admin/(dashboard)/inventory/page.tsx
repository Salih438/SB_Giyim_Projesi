import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaInventoryRepository } from '@/lib/repositories/prisma/inventory.prisma.repository';
import { PrismaVariantRepository } from '@/lib/repositories/prisma/variant.prisma.repository';
import { InventoryService } from '@/lib/services/inventory.service';
import { InventoryTable } from '@/components/admin/inventory-table';

export const dynamic = 'force-dynamic';

export default async function AdminInventoryPage() {
  await requireAdminUser();

  const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
  const variantRepo = new PrismaVariantRepository(prismaAdmin);
  const inventoryService = new InventoryService(inventoryRepo, variantRepo);

  const inventoryItems = await inventoryService.listAll();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">
          Stok & Envanter Yönetimi
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Tüm varyantların anlık stok adetlerini görüntüleyin, kritik eşikleri takip edin ve hızlı stok güncelleyin.
        </p>
      </div>

      <InventoryTable inventoryItems={inventoryItems} />
    </div>
  );
}
