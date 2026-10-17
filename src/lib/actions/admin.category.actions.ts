'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { prismaAdmin } from '../db';
import { PrismaCategoryRepository } from '../repositories/prisma/category.prisma.repository';
import { CategoryService } from '../services/category.service';
import { revalidatePath } from 'next/cache';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validations';

export async function createCategoryAction(
  data: CreateCategoryInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
    const categoryService = new CategoryService(categoryRepo);

    const created = await categoryService.create(data);

    revalidatePath('/admin/categories');
    revalidatePath('/admin/products');
    revalidatePath('/admin');

    return { success: true, data: created };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to create category');
    return { success: false, error: message };
  }
}

export async function updateCategoryAction(
  id: string,
  data: Omit<UpdateCategoryInput, 'id'>,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    await requireAdminUser();

    const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
    const categoryService = new CategoryService(categoryRepo);

    const updated = await categoryService.update(id, data);

    revalidatePath('/admin/categories');
    revalidatePath('/admin/products');
    revalidatePath('/admin');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to update category');
    return { success: false, error: message };
  }
}

export async function deleteCategoryAction(
  id: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdminUser();

    const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
    const categoryService = new CategoryService(categoryRepo);

    await categoryService.delete(id);

    revalidatePath('/admin/categories');
    revalidatePath('/admin/products');
    revalidatePath('/admin');

    return { success: true };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Failed to delete category');
    return { success: false, error: message };
  }
}
