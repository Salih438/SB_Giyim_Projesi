import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaCategoryRepository } from '@/lib/repositories/prisma/category.prisma.repository';
import { CategoryService } from '@/lib/services/category.service';
import { CategoryTreeTable } from '@/components/admin/category-tree-table';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  await requireAdminUser();

  const categoryRepo = new PrismaCategoryRepository(prismaAdmin);
  const categoryService = new CategoryService(categoryRepo);

  const categories = await categoryService.getTree();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Kategori Yönetimi</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Hiyerarşik kategori ağacını düzenleyin, yeni ana veya alt kategoriler oluşturun.
        </p>
      </div>

      <CategoryTreeTable categories={categories} />
    </div>
  );
}
