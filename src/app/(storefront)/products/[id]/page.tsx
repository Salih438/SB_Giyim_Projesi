import type { Metadata } from 'next';
import { cache } from 'react';
import { ProductNotFoundError, ValidationError } from '@/lib/errors';
import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaReviewRepository } from '@/lib/repositories/prisma/review.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { ReviewService } from '@/lib/services/review.service';
import { getStorefrontUser } from '@/lib/supabase/storefront-user';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';
import { ProductDetailView } from '@/components/storefront/product-detail-view';
import { withStorefrontProductPhotos } from '@/lib/catalog/demo-catalog-image';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

const productService = new ProductService(new PrismaProductRepository(prismaAdmin));
const readProduct = cache(async (id: string) => {
  try {
    return withStorefrontProductPhotos(await productService.getById(id));
  } catch (error) {
    if (!(error instanceof ProductNotFoundError)) throw error;
  }
  try {
    return withStorefrontProductPhotos(await productService.getBySlug(id));
  } catch (error) {
    if (error instanceof ProductNotFoundError || error instanceof ValidationError) notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const product = await readProduct((await params).id);
  const primaryImage = product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url;
  const formattedPrice = (product.basePrice / 100).toFixed(2);
  const title = `${product.name} | SB Giyim Luxury Ready-to-Wear`;
  const description = product.description
    ? product.description.slice(0, 160)
    : `${product.name} — SB Giyim özel tasarım ${formattedPrice} TL.`;

  return {
    title,
    description,
    alternates: { canonical: `/products/${encodeURIComponent(product.id)}` },
    openGraph: {
      title,
      description,
      type: 'website',
      url: `/products/${encodeURIComponent(product.id)}`,
      images: primaryImage
        ? [
            {
              url: primaryImage,
              width: 1200,
              height: 1600,
              alt: product.name,
            },
          ]
        : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: primaryImage ? [primaryImage] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { id } = await params;

  const product = await readProduct(id);
  const reviewService = new ReviewService(new PrismaReviewRepository(prismaAdmin));

  const [reviewSummary, relatedProducts, user] = await Promise.all([
    reviewService.getProductReviewsSummary(product.id),
    productService.getRelatedProductsFor(product, 4),
    getStorefrontUser(),
  ]);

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
        isDemo={isDemoPaymentMode()}
        product={product}
        reviewSummary={reviewSummary}
        userEmail={user?.email}
        relatedProducts={relatedProducts}
      />
    </>
  );

}
