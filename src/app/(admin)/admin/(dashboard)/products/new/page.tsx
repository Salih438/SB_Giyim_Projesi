import { getProductImageUploadLimit } from '@/lib/storage/product-image-limits';
import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { CategoryService } from '@/lib/services/category.service';
import { ProductForm } from '@/components/admin/product-form';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requireAdminUser();

  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
  const categoryService = new CategoryService(categoryRepo);

  const categories = await categoryService.getTree();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors inline-flex items-center gap-1.5 mb-2"
        >
          <span>←</span>
          <span>Ürün Listesine Dön</span>
        </Link>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Yeni Ürün Ekle</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Katalog için yeni bir ürün tanımlayın ve başlangıç varyantlarını/stoklarını girin.
        </p>
      </div>

      <ProductForm maxUploadBytes={getProductImageUploadLimit()} categories={categories} />
    </div>
  );
}
