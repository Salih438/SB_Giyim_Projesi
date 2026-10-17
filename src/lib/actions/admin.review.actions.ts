'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { requireAdminUser } from '../auth/admin-guard';
import { prismaAdmin } from '../db';
import { PrismaReviewRepository } from '../repositories/prisma/review.prisma.repository';
import { ReviewService } from '../services/review.service';
import { revalidatePath } from 'next/cache';

export interface ReviewActionResult {
  success: boolean;
  error?: string;
  message?: string;
}

export async function adminDeleteReviewAction(id: string): Promise<ReviewActionResult> {
  try {
    await requireAdminUser();

    const reviewRepo = new PrismaReviewRepository(prismaAdmin);
    const reviewService = new ReviewService(reviewRepo);

    await reviewService.deleteReview(id);

    revalidatePath('/admin/reviews');
    return {
      success: true,
      message: 'Değerlendirme başarıyla silindi.',
    };
  } catch (err: unknown) {
    const message = safeActionErrorMessage(err, 'Değerlendirme silinirken bir hata oluştu');
    return { success: false, error: message };
  }
}
