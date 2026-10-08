import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaReviewRepository } from '@/lib/repositories/prisma/review.prisma.repository';
import { ReviewService } from '@/lib/services/review.service';
import { ReviewModerationTable } from '@/components/admin/review-moderation-table';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  await requireAdminUser();

  const reviewRepo = new PrismaReviewRepository(prismaAdmin);
  const reviewService = new ReviewService(reviewRepo);

  const reviews = await reviewService.listAllReviews();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Müşteri Değerlendirmeleri</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Müşterilerinizin ürünlere yaptığı puanlamaları, yorumları ve fotoğrafları inceleyin ve yönetin.
        </p>
      </div>

      <ReviewModerationTable reviews={reviews} />
    </div>
  );
}
