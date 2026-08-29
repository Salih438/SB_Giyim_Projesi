import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaReviewRepository } from '@/lib/repositories/prisma/review.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { ReviewService } from '@/lib/services/review.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ProductDetailView } from '@/components/storefront/product-detail-view';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { id } = await params;

  const productRepo = new PrismaProductRepository(prisma);
  const productService = new ProductService(productRepo);
  const reviewRepo = new PrismaReviewRepository(prisma);
  const reviewService = new ReviewService(reviewRepo);

  let product;
  try {
    product = await productService.getById(id);
  } catch {
    try {
      product = await productService.getBySlug(id);
    } catch {
      notFound();
    }
  }

  if (!product) {
    notFound();
  }

  const [reviewSummary, relatedProducts, supabase] = await Promise.all([
    reviewService.getProductReviewsSummary(product.id),
    productService.getRelatedProducts(product.id, 4),
    createSupabaseServerClient(),
  ]);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Schema.org JSON-LD Structured Data for Google Rich Snippets
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || `${product.name} — SB Giyim Luxury Ready-to-Wear`,
    image: product.images?.map((i) => i.url) ?? [],
    offers: {
      '@type': 'Offer',
      priceCurrency: 'TRY',
      price: (product.basePrice / 100).toFixed(2),
      availability: 'https://schema.org/InStock',
      url: `https://sbgiyim.com/products/${product.id}`,
      seller: {
        '@type': 'Organization',
        name: 'SB Giyim',
      },
    },
    ...(reviewSummary.totalReviews > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: reviewSummary.averageRating,
            reviewCount: reviewSummary.totalReviews,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailView
        product={product}
        reviewSummary={reviewSummary}
        userEmail={user?.email}
        relatedProducts={relatedProducts}
      />
    </>
  );

}
