'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { prismaAdmin } from '../db';
import { PrismaInventoryRepository } from '../repositories/prisma/inventory.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { InventoryService } from '../services/inventory.service';
import { revalidatePath } from 'next/cache';
import type { UpdateStockInput } from '../validations';

export async function updateStockAction(
  data: UpdateStockInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
    const variantRepo = new PrismaVariantRepository(prismaAdmin);
    const inventoryService = new InventoryService(inventoryRepo, variantRepo);

    const updated = await inventoryService.updateStock(data);

    revalidatePath('/admin/inventory');
    revalidatePath('/admin/products');
    revalidatePath('/admin');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to update stock');
    return { success: false, error: message };
  }
}
