import type { Metadata } from 'next';
import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaReviewRepository } from '@/lib/repositories/prisma/review.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { ReviewService } from '@/lib/services/review.service';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isDemoPaymentMode } from '@/lib/services/payment/payment-mode';
import { ProductDetailView } from '@/components/storefront/product-detail-view';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const productRepo = new PrismaProductRepository(prismaAdmin);
  const productService = new ProductService(productRepo);

  let product;
  try {
    product = await productService.getById(id);
  } catch {
    try {
      product = await productService.getBySlug(id);
    } catch {
      return {
        title: 'Ürün Bulunamadı | SB Giyim',
        description: 'Aradığınız ürün bulunamadı.',
      };
    }
  }

  if (!product) {
    return {
      title: 'Ürün Bulunamadı | SB Giyim',
      description: 'Aradığınız ürün bulunamadı.',
    };
  }

  const primaryImage = product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url;
  const formattedPrice = (product.basePrice / 100).toFixed(2);
  const title = `${product.name} | SB Giyim Luxury Ready-to-Wear`;
  const description = product.description
    ? product.description.slice(0, 160)
    : `${product.name} — SB Giyim özel tasarım ${formattedPrice} TL.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      url: `https://sbgiyim.com/products/${product.id}`,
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

  const productRepo = new PrismaProductRepository(prismaAdmin);
  const productService = new ProductService(productRepo);
  const reviewRepo = new PrismaReviewRepository(prismaAdmin);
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
        isDemo={isDemoPaymentMode()}
        product={product}
        reviewSummary={reviewSummary}
        userEmail={user?.email}
        relatedProducts={relatedProducts}
      />
    </>
  );

}
