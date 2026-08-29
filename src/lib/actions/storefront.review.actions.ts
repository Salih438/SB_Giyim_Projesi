'use server';

import { createSupabaseServerClient } from '../supabase/server';
import { prisma } from '../db';
import { PrismaReviewRepository } from '../repositories/prisma/review.prisma.repository';
import { ReviewService } from '../services/review.service';
import { revalidatePath } from 'next/cache';
import type { CreateReviewInput } from '../validations/review.validation';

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

    const reviewRepo = new PrismaReviewRepository(prisma);
    const reviewService = new ReviewService(reviewRepo);

    const review = await reviewService.createReview(user.id, data);

    revalidatePath(`/products/${data.productId}`);

    return { success: true, data: review };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Yorum gönderilemedi.';
    return { success: false, error: message };
  }
}
