'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaProfileRepository } from '../repositories/prisma/profile.prisma.repository';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaInventoryRepository } from '../repositories/prisma/inventory.prisma.repository';
import { generateCSV } from '../export/csv-exporter';

async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Oturum açmanız gerekmektedir.');
  }

  const profileRepo = new PrismaProfileRepository(prismaAdmin);
  const profile = await profileRepo.getById(user.id);

  if (!profile || profile.role !== 'ADMIN') {
    throw new Error('Bu işlem için admin yetkisi gereklidir.');
  }

  return user;
}

export async function adminExportOrdersCSVAction(): Promise<{
  success: boolean;
  csvContent?: string;
  filename?: string;
  error?: string;
}> {
  try {
    await requireAdmin();

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const orders = await orderRepo.listAll();

    const csvContent = generateCSV(
      [
        { key: 'id', label: 'Sipariş ID' },
        {
          key: 'createdAt',
          label: 'Tarih',
          format: (row) =>
            new Date(row.createdAt as Date).toLocaleDateString('tr-TR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
        },
        { key: 'userId', label: 'Müşteri ID' },
        { key: 'status', label: 'Sipariş Durumu' },
        {
          key: 'totalAmount',
          label: 'Tutar (TL)',
          format: (row) => ((row.totalAmount as number) / 100).toFixed(2),
        },
        { key: 'shippingCarrier', label: 'Kargo Firması', format: (row) => row.shippingCarrier ?? 'Belirtilmedi' },
        { key: 'trackingNumber', label: 'Takip Numarası', format: (row) => row.trackingNumber ?? 'Yok' },
        {
          key: 'itemCount',
          label: 'Ürün Adedi',
          format: (row) => (row.items as unknown[])?.length ?? 0,
        },
      ],
      orders as unknown as Array<Record<string, unknown>>,
    );

    const filename = `sb_giyim_siparisler_${new Date().toISOString().slice(0, 10)}.csv`;
    return { success: true, csvContent, filename };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'CSV dışa aktarma hatası');
    return { success: false, error: message };
  }
}

export async function adminExportInventoryCSVAction(): Promise<{
  success: boolean;
  csvContent?: string;
  filename?: string;
  error?: string;
}> {
  try {
    await requireAdmin();

    const inventoryRepo = new PrismaInventoryRepository(prismaAdmin);
    const items = await inventoryRepo.listAll();

    const csvContent = generateCSV(
      [
        {
          key: 'productName',
          label: 'Ürün Adı',
          format: (row) => (row.variant as { product?: { name?: string } })?.product?.name ?? 'N/A',
        },
        {
          key: 'category',
          label: 'Kategori',
          format: (row) =>
            (row.variant as { product?: { category?: { name?: string } } })?.product?.category?.name ?? 'N/A',
        },
        {
          key: 'sku',
          label: 'SKU',
          format: (row) => (row.variant as { sku?: string })?.sku ?? 'N/A',
        },
        {
          key: 'color',
          label: 'Renk',
          format: (row) => (row.variant as { color?: string })?.color ?? 'N/A',
        },
        {
          key: 'size',
          label: 'Beden',
          format: (row) => (row.variant as { size?: string })?.size ?? 'N/A',
        },
        {
          key: 'price',
          label: 'Fiyat (TL)',
          format: (row) =>
            (((row.variant as { product?: { basePrice?: number } })?.product?.basePrice ?? 0) / 100).toFixed(2),
        },
        { key: 'quantity', label: 'Mevcut Stok' },
        { key: 'lowStockThreshold', label: 'Kritik Stok Eşiği' },
        {
          key: 'status',
          label: 'Stok Durumu',
          format: (row) => {
            const qty = row.quantity as number;
            const threshold = row.lowStockThreshold as number;
            if (qty <= 0) return 'TÜKENDİ';
            if (qty <= threshold) return 'KRİTİK STOK';
            return 'YETERLİ';
          },
        },
      ],
      items as unknown as Array<Record<string, unknown>>,
    );

    const filename = `sb_giyim_stok_raporu_${new Date().toISOString().slice(0, 10)}.csv`;
    return { success: true, csvContent, filename };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Stok CSV dışa aktarma hatası');
    return { success: false, error: message };
  }
}
