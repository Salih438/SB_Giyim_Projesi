'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { prismaAdmin } from '../db';
import {
  PrismaSiteSettingRepository,
  PrismaCustomPageRepository,
} from '../repositories/prisma/cms.prisma.repository';
import { PrismaProductImageRepository } from '../repositories/prisma/product_image.prisma.repository';
import { SiteSettingService } from '../services/site_setting.service';
import { CustomPageService } from '../services/custom_page.service';
import { ProductImageService } from '../services/product_image.service';
import { revalidatePath } from 'next/cache';
import type { CustomPageInput, ProductImageInput } from '../validations';

export interface CmsActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function updateSiteSettingsAction(
  settings: Record<string, string>,
): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaSiteSettingRepository(prismaAdmin);
    const service = new SiteSettingService(repo);

    await service.setMany(settings);

    revalidatePath('/', 'layout');
    revalidatePath('/products');

    return { success: true };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Ayarlar güncellenirken hata oluştu');
    return { success: false, error: message };
  }
}

export async function createCustomPageAction(data: CustomPageInput): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaCustomPageRepository(prismaAdmin);
    const service = new CustomPageService(repo);

    const page = await service.create(data);

    revalidatePath('/', 'layout');
    revalidatePath(`/pages/${data.slug}`);

    return { success: true, data: page };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Sayfa oluşturulurken hata oluştu');
    return { success: false, error: message };
  }
}

export async function updateCustomPageAction(
  id: string,
  data: Partial<CustomPageInput>,
): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaCustomPageRepository(prismaAdmin);
    const service = new CustomPageService(repo);

    const page = await service.update(id, data);

    revalidatePath('/', 'layout');
    if (page.slug) {
      revalidatePath(`/pages/${page.slug}`);
    }

    return { success: true, data: page };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Sayfa güncellenirken hata oluştu');
    return { success: false, error: message };
  }
}

export async function deleteCustomPageAction(id: string): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaCustomPageRepository(prismaAdmin);
    const service = new CustomPageService(repo);

    await service.delete(id);

    revalidatePath('/', 'layout');

    return { success: true };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Sayfa silinirken hata oluştu');
    return { success: false, error: message };
  }
}

export async function addProductImageAction(data: ProductImageInput): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaProductImageRepository(prismaAdmin);
    const service = new ProductImageService(repo);

    const img = await service.add(data);

    revalidatePath(`/products/${data.productId}`);
    revalidatePath(`/admin/products/${data.productId}/edit`);
    revalidatePath('/products');

    return { success: true, data: img };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Görsel eklenirken hata oluştu');
    return { success: false, error: message };
  }
}

export async function deleteProductImageAction(
  id: string,
  productId: string,
): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaProductImageRepository(prismaAdmin);
    const service = new ProductImageService(repo);

    await service.delete(id);

    revalidatePath(`/products/${productId}`);
    revalidatePath(`/admin/products/${productId}/edit`);
    revalidatePath('/products');

    return { success: true };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Görsel silinirken hata oluştu');
    return { success: false, error: message };
  }
}

export async function setPrimaryProductImageAction(
  productId: string,
  imageId: string,
): Promise<CmsActionResult> {
  try {
    await requireAdminUser();

    const repo = new PrismaProductImageRepository(prismaAdmin);
    const service = new ProductImageService(repo);

    await service.setPrimary(productId, imageId);

    revalidatePath(`/products/${productId}`);
    revalidatePath(`/admin/products/${productId}/edit`);
    revalidatePath('/products');

    return { success: true };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Kapak görseli seçilirken hata oluştu');
    return { success: false, error: message };
  }
}
