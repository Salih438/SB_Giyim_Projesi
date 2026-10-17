'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { prismaAdmin } from '../db';
import { PrismaCouponRepository } from '../repositories/prisma/coupon.prisma.repository';
import { CouponService } from '../services/coupon.service';
import { createCouponSchema, type CreateCouponInput } from '../validations/coupon.validation';
import { revalidatePath } from 'next/cache';

export interface CouponActionResult {
  success: boolean;
  error?: string;
  message?: string;
}

export async function adminCreateCouponAction(data: CreateCouponInput): Promise<CouponActionResult> {
  try {
    await requireAdminUser();

    const parsed = createCouponSchema.safeParse(data);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? 'Geçersiz kupon bilgileri',
      };
    }

    const couponRepo = new PrismaCouponRepository(prismaAdmin);
    const couponService = new CouponService(couponRepo);

    // Check if code already exists
    const existing = await couponRepo.findByCode(parsed.data.code);
    if (existing) {
      return {
        success: false,
        error: 'Bu kupon kodu zaten mevcut.',
      };
    }

    await couponService.createCoupon(parsed.data);

    revalidatePath('/admin/coupons');
    return {
      success: true,
      message: 'Kupon başarıyla oluşturuldu.',
    };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Kupon oluşturulurken bir hata oluştu');
    return { success: false, error: message };
  }
}

export async function adminToggleCouponActiveAction(
  id: string,
  isActive: boolean,
): Promise<CouponActionResult> {
  try {
    await requireAdminUser();

    const couponRepo = new PrismaCouponRepository(prismaAdmin);
    const couponService = new CouponService(couponRepo);

    await couponService.toggleCouponActive(id, isActive);

    revalidatePath('/admin/coupons');
    return {
      success: true,
      message: `Kupon durumu ${isActive ? 'aktif' : 'pasif'} olarak güncellendi.`,
    };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Kupon güncellenirken bir hata oluştu');
    return { success: false, error: message };
  }
}

export async function adminDeleteCouponAction(id: string): Promise<CouponActionResult> {
  try {
    await requireAdminUser();

    const couponRepo = new PrismaCouponRepository(prismaAdmin);
    const couponService = new CouponService(couponRepo);

    await couponService.deleteCoupon(id);

    revalidatePath('/admin/coupons');
    return {
      success: true,
      message: 'Kupon başarıyla silindi.',
    };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Kupon silinirken bir hata oluştu');
    return { success: false, error: message };
  }
}
