import { getProductImageUploadLimit } from '@/lib/storage/product-image-limits';
import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { CategoryService } from '@/lib/services/category.service';
import { ProductForm } from '@/components/admin/product-form';
import { ProductImageManager } from '@/components/admin/product-image-manager';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  await requireAdminUser();
  const { id } = await params;

  const productRepo = new PrismaProductRepository(prismaAdmin);
  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);

  const productService = new ProductService(productRepo);
  const categoryService = new CategoryService(categoryRepo);

  let product;
  try {
    product = await productService.getById(id);
  } catch {
    notFound();
  }

  const categories = await categoryService.getTree();

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <Link
          href="/admin/products"
          className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors inline-flex items-center gap-1.5 mb-2"
        >
          <span>←</span>
          <span>Ürün Listesine Dön</span>
        </Link>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">
          Ürün Düzenle: {product.name}
        </h1>
        <p className="text-xs text-zinc-400 mt-1">
          Temel ürün detaylarını, fiyatını ve çoklu görsel galerisini yönetin.
        </p>
      </div>

      {/* Product Image Manager */}
      <ProductImageManager
        productId={product.id}
        initialImages={product.images ?? []}
        variants={product.variants ?? []}
      />

      {/* Main Details Form */}
      <ProductForm maxUploadBytes={getProductImageUploadLimit()} categories={categories} initialProduct={product} />
    </div>
  );
}
