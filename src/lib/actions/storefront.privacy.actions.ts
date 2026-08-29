'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prisma } from '../db';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaAddressRepository } from '../repositories/prisma/address.prisma.repository';

export interface UserDataExport {
  exportDate: string;
  user: {
    id: string;
    email?: string;
    createdAt?: string;
  };
  addresses: unknown[];
  orders: unknown[];
  reviews: unknown[];
}

export async function exportUserDataAction(): Promise<{
  success: boolean;
  data?: UserDataExport;
  error?: string;
}> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekmektedir.' };
    }

    const orderRepo = new PrismaOrderRepository(prisma);
    const addressRepo = new PrismaAddressRepository(prisma);

    const [orders, addresses, reviews] = await Promise.all([
      orderRepo.listByUser(user.id),
      addressRepo.listByUser(user.id),
      (prisma as unknown as {
        review?: {
          findMany: (args: unknown) => Promise<Array<{ id: string; rating: number; comment: string; createdAt: Date }>>;
        };
      }).review?.findMany({ where: { userId: user.id } }) ?? Promise.resolve([]),
    ]);

    const exportPayload: UserDataExport = {
      exportDate: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.created_at,
      },
      addresses: addresses.map((a) => ({
        title: a.title,
        fullName: a.fullName,
        phone: a.phone,
        city: a.city,
        district: a.district,
        fullAddress: a.fullAddress,
        postalCode: a.postalCode,
        isDefault: a.isDefault,
      })),
      orders: orders.map((o) => ({
        orderId: o.id,
        status: o.status,
        totalAmountTL: o.totalAmount / 100,
        createdAt: o.createdAt,
        shippingCarrier: o.shippingCarrier,
        trackingNumber: o.trackingNumber,
        items: o.items?.map((i) => ({
          productName: i.variant?.product?.name,
          quantity: i.quantity,
          unitPriceTL: i.unitPrice / 100,
        })),
      })),
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
      })),
    };

    return { success: true, data: exportPayload };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Veri dışa aktarma başarısız';
    return { success: false, error: message };
  }
}

export async function requestAccountDeletionAction(): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekmektedir.' };
    }

    // Delete user addresses & cart items
    const addressTable = (prisma as unknown as { address?: { deleteMany: (args: unknown) => Promise<unknown> } }).address;
    if (addressTable) {
      await addressTable.deleteMany({ where: { userId: user.id } });
    }

    await prisma.cart.deleteMany({ where: { userId: user.id } });

    // Note: Orders are retained for legal accounting (Tüketici Kanunu & Vergi Mevzuatı), but profile can be cleared/anonymized.
    await supabase.auth.signOut();

    return {
      success: true,
      message: 'Hesap silme ve kişisel veri temizleme talebiniz işleme alındı. Oturumunuz kapatıldı.',
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Hesap silme işlemi başarısız';
    return { success: false, error: message };
  }
}
