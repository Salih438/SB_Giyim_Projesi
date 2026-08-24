import { prisma } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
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

  return <ProductDetailView product={product} />;
}
