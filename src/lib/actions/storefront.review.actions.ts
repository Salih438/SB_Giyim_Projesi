'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaReviewRepository } from '../repositories/prisma/review.prisma.repository';
import { ReviewService } from '../services/review.service';
import { revalidatePath } from 'next/cache';
import type { CreateReviewInput } from '../validations/review.validation';
import { checkRateLimitAsync, RATE_LIMIT_UNAVAILABLE } from '../security/rate-limiter';

export async function submitProductReviewAction(
  data: CreateReviewInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Yorum yapabilmek için lütfen giriş yapınız.' };
    }

    // Rate Limiting: max 5 review submissions per minute per user
    const rateCheck = await checkRateLimitAsync(`review_sub:${user.id}`, 5, 60000);
    if (!rateCheck.success) {
      return {
        success: false,
        error: rateCheck.unavailable ? RATE_LIMIT_UNAVAILABLE : `Çok fazla değerlendirme gönderildi. Lütfen ${rateCheck.reset} saniye sonra tekrar deneyin.`,
      };
    }

    const reviewRepo = new PrismaReviewRepository(prismaAdmin);
    const reviewService = new ReviewService(reviewRepo);

    const review = await reviewService.createReview(user.id, data);

    revalidatePath(`/products/${data.productId}`);

    return { success: true, data: review };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Yorum gönderilemedi.');
    return { success: false, error: message };
  }
}
