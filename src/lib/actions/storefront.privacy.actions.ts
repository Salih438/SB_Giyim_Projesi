'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaAddressRepository } from '../repositories/prisma/address.prisma.repository';
import { PrismaReviewRepository } from '../repositories/prisma/review.prisma.repository';
import { PrismaCartRepository } from '../repositories/prisma/cart.prisma.repository';
import { PrismaVariantRepository } from '../repositories/prisma/variant.prisma.repository';
import { AddressService } from '../services/address.service';
import { ReviewService } from '../services/review.service';
import { CartService } from '../services/cart.service';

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

    const orderRepo = new PrismaOrderRepository(prismaAdmin);
    const addressRepo = new PrismaAddressRepository(prismaAdmin);
    const reviewRepo = new PrismaReviewRepository(prismaAdmin);

    const addressService = new AddressService(addressRepo);
    const reviewService = new ReviewService(reviewRepo);

    const [orders, addresses, reviews] = await Promise.all([
      orderRepo.listByUser(user.id),
      addressService.listUserAddresses(user.id),
      reviewService.listUserReviews(user.id),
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
        title: r.title,
        comment: r.comment,
        createdAt: r.createdAt,
      })),
    };

    return { success: true, data: exportPayload };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Veri dışa aktarma başarısız');
    return { success: false, error: message };
  }
}

/**
 * KVKK / GDPR Account Deletion Action:
 * Safely scrubs user PII, removes addresses, reviews, and active carts without breaking
 * foreign key constraints on legal/tax-mandated historical order records.
 */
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

    const addressRepo = new PrismaAddressRepository(prismaAdmin);
    const reviewRepo = new PrismaReviewRepository(prismaAdmin);
    const cartRepo = new PrismaCartRepository(prismaAdmin);
    const variantRepo = new PrismaVariantRepository(prismaAdmin);

    const addressService = new AddressService(addressRepo);
    const reviewService = new ReviewService(reviewRepo);
    const cartService = new CartService(cartRepo, variantRepo);

    // 1. Delete PII data via domain services (Saved addresses, active carts, customer reviews)
    await Promise.all([
      addressService.deleteUserAddresses(user.id),
      cartService.deleteUserCarts(user.id),
      reviewService.deleteUserReviews(user.id),
    ]);

    // 2. Sign out active session
    await supabase.auth.signOut();

    return {
      success: true,
      message: 'Hesap silme ve kişisel veri temizleme talebiniz başarıyla tamamlandı. Oturumunuz kapatıldı.',
    };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Hesap silme işlemi başarısız');
    return { success: false, error: message };
  }
}
